"""Short, restartable steps in the existing durable operator queue."""
import json
import random
import subprocess

from services.operator_credit_reservation import finalize_reserved_action_credits
from services.video_generation import event
from services.video_provider import VideoProviderError


def probe_video(path, requested, narration):
    result = subprocess.run(['ffprobe','-v','error','-protocol_whitelist','file,pipe','-show_format','-show_streams','-of','json',path],
                            capture_output=True, text=True, timeout=30, check=True)
    body = json.loads(result.stdout)
    if 'mp4' not in body.get('format',{}).get('format_name','').split(','):
        raise VideoProviderError('invalid_video_container')
    streams = body.get('streams', [])
    videos = [v for v in streams if v.get('codec_type') == 'video']
    audio = [v for v in streams if v.get('codec_type') == 'audio']
    duration = float(body.get('format', {}).get('duration', 0))
    if len(videos) != 1 or not 1 <= duration <= 75:
        raise VideoProviderError('invalid_video_duration')
    video = videos[0]
    width, height = video.get('width', 0), video.get('height', 0)
    if (video.get('codec_name') != 'h264' or video.get('pix_fmt') not in {'yuv420p','yuvj420p'} or not 0 < width < height <= 1920
            or abs(width / height - 9 / 16) > 0.03 or len(audio) > 1
            or any(a.get('codec_name') != 'aac' for a in audio) or (narration and not audio)):
        raise VideoProviderError('incompatible_video')
    if audio and abs(float(audio[0].get('duration',duration))-float(video.get('duration',duration)))>0.15:
        raise VideoProviderError('audio_video_duration_mismatch')
    # Decode the entire bounded result; metadata alone does not prove playback.
    subprocess.run(['ffmpeg','-v','error','-xerror','-protocol_whitelist','file,pipe','-i',path,'-f','null','-'],
                   stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=120, check=True)
    return {'duration_sec': duration, 'width': width, 'height': height, 'codec': 'h264',
            'duration_warning': abs(duration - requested) / requested > 0.2}


def finalize(cursor, row, success):
    if not row.get('reservation_id'):
        return 'none'
    result = finalize_reserved_action_credits(cursor,reservation_id=row['reservation_id'],
        business_id=row['business_id'],user_id=row['payer_id'],actual_credits=row['price_json']['credits'] if success else 0,
        finalization_mode='charge' if success else 'release',external_id='video:' + row['id'])
    if result['status'] not in {'charged','released'}:
        # Never advertise ready after a lost/released reservation or late charge.
        raise VideoProviderError('billing_requires_reconciliation')
    return result['status']


def process_job(job):
    if job.get('payload_json',{}).get('pipeline')=='pollo-studio-v1':
        from services.pollo_execution import process_job
        return process_job(job)
    from services.video_speech_jobs import process_job
    return process_job(job)


def fail_order(cursor,row,code):
    billing = finalize(cursor,row,False)
    cursor.execute("UPDATE video_generations SET status='failed',billing_status=%s,error_code=%s,updated_at=NOW() WHERE id=%s",(billing,code,row['id']))
    event(cursor,row['id'],'failed',data={'error_code':code,'billing_status':billing})


def finish_job(cursor,job,done,delay=0,error=None):
    cursor.execute('''UPDATE operator_async_jobs SET status=%s,stage=%s,error_text=%s,
        next_attempt_at=NOW()+(%s * INTERVAL '1 second'),completed_at=CASE WHEN %s THEN NOW() ELSE NULL END,
        attempt_count=0,lease_token=NULL,heartbeat_at=NOW(),updated_at=NOW(),progress=%s
        WHERE id=%s AND lease_token=%s''',('completed' if done else 'queued',
        'Обработка видео завершена' if done else 'Проверяю результат видеогенерации',error,
        delay + (random.randint(0,5) if delay else 0),done,100 if done else 20,job['id'],job['lease_token']))
