"""Restartable SpeechKit phrases and local rendering in the existing queue."""
import hashlib
import json
import os
import tempfile

from database_manager import DatabaseManager
from services.operator_conversations import _row
from services.operator_speechkit import SpeechKit
from services.media_file_storage import load_media_file, store_media_file, store_media_path, planned_media_path
from services.video_generation import authorize, event
from services.video_settings import settings, digest
from services.video_provider import paid_requests_enabled
from services.video_composition import PIPELINE, wav_info, render_video
from services.video_jobs import probe_video, finalize, fail_order, finish_job


def store_finished(row, directory, composition):
    path = composition['path']
    info = probe_video(path,row['payload_json']['duration_sec'],True)
    # The narration and caption timeline, not the duration preset, is exact.
    if abs(info['duration_sec']-composition['duration_sec']) > 0.15:
        raise ValueError('Длительность сборки расходится с таймингом озвучки.')
    if os.path.getsize(path)>250*1024*1024:
        raise ValueError('Готовый MP4 превышает 250 МБ.')
    import subprocess
    thumb = os.path.join(directory,'thumb.jpg')
    subprocess.run(['ffmpeg','-v','error','-protocol_whitelist','file,pipe','-i',path,'-frames:v','1','-y',thumb],
                   capture_output=True,check=True,timeout=30)
    stored = {**info,'timeline':composition['timeline'],'pipeline':PIPELINE}
    for variant,filename,extension,mime in [('original','video.mp4','mp4','video/mp4'),
        ('thumb','thumb.jpg','jpg','image/jpeg'),('subtitles','captions.srt','srt','application/x-subrip'),
        ('narration','narration.wav','wav','audio/wav')]:
        stored[variant] = store_media_path(business_id=row['business_id'],asset_id=row['id'],variant=variant,
            extension=extension,path=os.path.join(directory,filename),mime_type=mime)
    hasher = hashlib.sha256()
    handle = open(path,'rb')
    try:
        for chunk in iter(lambda:handle.read(1024*1024),b''):
            hasher.update(chunk)
    finally:
        handle.close()
    stored['content_hash'] = hasher.hexdigest()
    return stored


def process_job(job):
    db = DatabaseManager()
    c = db.conn.cursor()
    identifier = job['payload_json']['video_id']
    locked = False
    try:
        c.execute('SELECT pg_try_advisory_lock(hashtext(%s)) locked',('video-execute:'+identifier,))
        locked = bool(_row(c,c.fetchone())['locked'])
        if not locked:
            return {'status':'lease_lost'}
        c.execute("SELECT id FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running' FOR UPDATE",(job['id'],job['lease_token']))
        if not c.fetchone():
            return {'status':'lease_lost'}
        c.execute('SELECT * FROM video_generations WHERE id=%s AND business_id=%s FOR UPDATE',(identifier,job['business_id']))
        row = _row(c,c.fetchone())
        if not row:
            raise ValueError('video_order_missing')
        if row['status'] in {'ready','failed'}:
            finish_job(c,job,True);db.conn.commit()
            return {'status':row['status']}
        if row['payload_json'].get('pipeline') != PIPELINE:
            raise ValueError('legacy_video_pipeline_disabled')
        config = settings(c)
        if not row['submitted_at']:
            try:
                authorize(c,row['business_id'],row['user_id'],write=True,subscription=True)
            except PermissionError:
                fail_order(c,row,'access_revoked');finish_job(c,job,True);db.conn.commit()
                return {'status':'failed'}
            if not config['enabled'] or row['business_id'] not in config['business_ids']:
                fail_order(c,row,'admission_disabled');finish_job(c,job,True);db.conn.commit()
                return {'status':'failed'}
        c.execute("SELECT * FROM video_speech_chunks WHERE video_id=%s AND status<>'ready' ORDER BY chunk_index LIMIT 1 FOR UPDATE",(identifier,))
        phrase = _row(c,c.fetchone())
        if phrase:
            target = planned_media_path(business_id=row['business_id'],asset_id=phrase['id'],variant='speech',extension='wav')
            if phrase['status'] == 'submitting':
                # A receipt may have been lost after the WAV was durably written.
                # Missing receipt+file is ambiguous, never an automatic paid retry.
                saved_path = phrase['audio_json'].get('storage_path')
                content = load_media_file(saved_path) if saved_path else None
                if content is None:
                    raise ValueError('speech_result_unknown_no_automatic_retry')
                audio = receipt(content,saved_path)
            else:
                if not paid_requests_enabled():
                    finish_job(c,job,False,delay=60,error='paid_requests_disabled');db.conn.commit()
                    return {'status':'queued'}
                if digest(os.getenv('OPERATOR_SPEECHKIT_API_KEY','')) != row['snapshot_json']['speechkit_key_revision']:
                    raise ValueError('speechkit_credentials_changed')
                provider = SpeechKit()
                c.execute("UPDATE video_speech_chunks SET status='submitting',audio_json=%s::jsonb,started_at=NOW() WHERE id=%s",
                          (json.dumps({'storage_path':target}),phrase['id']))
                c.execute("UPDATE video_generations SET status='processing',submitted_at=COALESCE(submitted_at,NOW()),updated_at=NOW() WHERE id=%s",(identifier,))
                event(c,identifier,'speech_requested',data={'chunk':phrase['chunk_index'],'input_hash':phrase['input_hash'],'characters':len(phrase['text'])})
                db.conn.commit()
                content = provider.synthesize_video_chunk(phrase['text'],voice=row['payload_json']['voice'])
                wav_info(content)
                stored = store_media_file(business_id=row['business_id'],asset_id=phrase['id'],variant='speech',extension='wav',
                    content=content,original_name='speech.wav',mime_type='audio/wav')
                audio = receipt(content,stored['storage_path'])
            c.execute("UPDATE video_speech_chunks SET status='ready',audio_json=%s::jsonb,completed_at=NOW() WHERE id=%s",(json.dumps(audio),phrase['id']))
            event(c,identifier,'speech_ready',data={'chunk':phrase['chunk_index'],'audio_hash':audio['content_hash'],'duration_sec':audio['duration_sec']})
            finish_job(c,job,False);db.conn.commit()
            return {'status':'processing'}
        c.execute('SELECT * FROM video_speech_chunks WHERE video_id=%s ORDER BY chunk_index',(identifier,))
        phrases = [_row(c,v) for v in c.fetchall()]
        if len(phrases) != len(row['payload_json']['chunks']):
            raise ValueError('speech_receipts_incomplete')
        c.execute("UPDATE video_generations SET status='saving',updated_at=NOW() WHERE id=%s",(identifier,))
        db.conn.commit()
        audios = []
        for phrase in phrases:
            content = load_media_file(phrase['audio_json']['storage_path'])
            if content is None or wav_info(content)['content_hash'] != phrase['audio_json']['content_hash']:
                raise ValueError('saved_speech_unavailable_no_resynthesis')
            audios.append(content)
        photos = []
        for photo in row['snapshot_json']['photos']:
            content = load_media_file(photo['storage_path'])
            if content is None or hashlib.sha256(content).hexdigest() != photo['content_hash']:
                raise ValueError('scene_photo_changed_or_missing')
            photos.append(content)
        directory = tempfile.TemporaryDirectory(prefix='localos-speech-video-')
        try:
            composition = render_video(row['payload_json']['scenes'],row['payload_json']['chunks'],audios,photos,directory.name)
            stored = store_finished(row,directory.name,composition)
        finally:
            directory.cleanup()
        c.execute('SELECT * FROM video_generations WHERE id=%s FOR UPDATE',(identifier,))
        current = _row(c,c.fetchone())
        c.execute('SELECT pg_advisory_xact_lock(hashtext(%s))',('credit-reservation:'+current['payer_id'],))
        billing = finalize(c,current,True)
        c.execute("UPDATE video_generations SET status='ready',billing_status=%s,review_status='needs_review',storage_json=%s::jsonb,error_code=NULL,updated_at=NOW() WHERE id=%s",(billing,json.dumps(stored),identifier))
        event(c,identifier,'ready',data={'billing_status':billing,'file_version':stored['content_hash'],'pipeline':PIPELINE})
        finish_job(c,job,True);db.conn.commit()
        return {'status':'ready'}
    except Exception:
        error = __import__('sys').exception()
        # Keep detailed provider text out of client responses/logs. Our own error
        # codes and domain ValueErrors contain no credentials or response bodies.
        code = str(error)[:180] if isinstance(error,ValueError) else 'speech_video_step_failed'
        db.conn.rollback()
        c.execute('SELECT id FROM video_generations WHERE id=%s FOR UPDATE',(identifier,))
        if c.fetchone():
            c.execute("UPDATE video_generations SET status='reconciling',error_code=%s,updated_at=NOW() WHERE id=%s",(code,identifier))
            event(c,identifier,'reconciling',data={'error_code':code})
            finish_job(c,job,False,delay=60,error=code);db.conn.commit()
        return {'status':'reconciling','error_code':code}
    finally:
        db.conn.rollback()
        if locked:
            c.execute('SELECT pg_advisory_unlock(hashtext(%s))',('video-execute:'+identifier,));db.conn.commit()
        db.close()


def receipt(content,path):
    info = wav_info(content)
    return {'storage_path':path,'content_hash':info['content_hash'],'duration_sec':info['duration_sec'],'size_bytes':len(content)}
