"""Local montage/export of generated clips and measured speech; no network protocols."""
import hashlib
import json
import math
from pathlib import Path
import subprocess
import wave

from services.media_file_storage import load_media_file, store_media_path
from services.video_composition import timestamp

SIZES={'9:16':(720,1280),'16:9':(1280,720),'1:1':(720,720),'4:5':(720,900)}
FPS=30
RATE=16000


def run(args,directory,timeout=180):
    subprocess.run(['ffmpeg','-v','error','-nostdin','-protocol_whitelist','file,pipe',*args],
                   cwd=directory,capture_output=True,check=True,timeout=timeout)


def probe(path):
    result=subprocess.run(['ffprobe','-v','error','-protocol_whitelist','file,pipe','-format_whitelist','mov,mp3,wav,ogg,flac,aac,matroska','-show_format','-show_streams','-of','json',str(path)],
                          capture_output=True,text=True,check=True,timeout=30)
    return json.loads(result.stdout)


def export(row,steps,directory):
    root=Path(directory); plan=row['provider_json']['execution_plan']; width,height=SIZES[plan['format']]
    scale=1.5 if plan.get('resolution')=='1080p' else 1
    width=round(width*scale);height=round(height*scale)
    timeline=[]; concat=[]; cursor=0.0
    for index,scene in enumerate(plan['scenes']):
        visual=next(v for v in steps if v['kind']=='visual' and v['input_json']['scene']==index)
        content=load_media_file(visual['receipt_json']['storage_path'])
        if not content or hashlib.sha256(content).hexdigest()!=visual['receipt_json']['sha256']:raise ValueError('saved_visual_missing')
        source=root/f'visual-{index}.mp4';source.write_bytes(content)
        facts=probe(source); videos=[v for v in facts['streams'] if v.get('codec_type')=='video']
        if len(videos)!=1 or not 0<float(facts['format'].get('duration',0))<=120:raise ValueError('invalid_generated_video')
        pcm=bytearray(); cues=[]
        for audio_index,audio in enumerate([v for v in steps if v['kind']=='speech' and v['input_json']['scene']==index]):
            receipt=audio['receipt_json']; content=load_media_file(receipt['storage_path'])
            if not content or hashlib.sha256(content).hexdigest()!=receipt['sha256']:raise ValueError('saved_speech_missing')
            raw=root/f'audio-{index}-{audio_index}.bin';raw.write_bytes(content)
            audio_facts=probe(raw)
            if not any(v.get('codec_type')=='audio' for v in audio_facts['streams']):raise ValueError('invalid_speech_container')
            normalized=root/f'audio-{index}-{audio_index}.wav'
            run(['-i',raw.name,'-vn','-ac','1','-ar',str(RATE),'-c:a','pcm_s16le','-y',normalized.name],root)
            reader=wave.open(str(normalized),'rb')
            try:audio_pcm=reader.readframes(reader.getnframes())
            finally:reader.close()
            start=len(pcm)/(RATE*2); duration=len(audio_pcm)/(RATE*2)
            if not 0<duration<=120:raise ValueError('invalid_generated_speech')
            text=audio['input_json']['text']; slot=math.ceil(max(duration,len(text)/17,0.8)*FPS)/FPS
            pcm.extend(audio_pcm);pcm.extend(b'\0'*max(0,(round(slot*RATE)*2-len(audio_pcm))))
            cues.append({'start':cursor+start,'end':cursor+len(pcm)/(RATE*2),'text':text,'scene':index})
        duration=math.ceil(max(scene['duration'],len(pcm)/(RATE*2))*FPS)/FPS
        pcm.extend(b'\0'*max(0,round(duration*RATE)*2-len(pcm)))
        if cursor+duration>600:raise ValueError('spoken_video_exceeds_600_seconds')
        wav=wave.open(str(root/f'speech-{index}.wav'),'wb')
        try:wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(RATE);wav.writeframes(bytes(pcm))
        finally:wav.close()
        # Hold the final picture when measured speech exceeds the planned clip;
        # never truncate or accelerate approved speech.
        run(['-i',source.name,'-i',f'speech-{index}.wav','-map','0:v:0','-map','1:a:0',
             '-vf',f'scale={width}:{height}:force_original_aspect_ratio=decrease,pad={width}:{height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps={FPS},tpad=stop_mode=clone:stop_duration=600',
             '-t',str(duration),'-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p',
             '-c:a','aac','-ar','48000','-b:a','128k','-y',f'scene-{index}.mp4'],root)
        concat.append(f"file 'scene-{index}.mp4'");timeline.extend(cues);cursor+=duration
    (root/'scenes.txt').write_text('\n'.join(concat)+'\n')
    srt=[];ass=['[Script Info]','ScriptType: v4.00+ ',f'PlayResX: {width}',f'PlayResY: {height}','',
        '[V4+ Styles]','Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',
        f'Style: Default,DejaVu Sans,{round((38 if height>width else 28)*scale)},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,3,2,0,2,50,50,{round((180 if height>width else 50)*scale)},1','',
        '[Events]','Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
    import textwrap
    for i,cue in enumerate(timeline):
        lines=textwrap.wrap(cue['text'],width=20,break_long_words=False,break_on_hyphens=False)
        srt.append(f"{i+1}\n{timestamp(cue['start'])} --> {timestamp(cue['end'])}\n"+'\n'.join(lines))
        ass.append(f"Dialogue: 0,{timestamp(cue['start'],True)},{timestamp(cue['end'],True)},Default,,0,0,0,,"+'\\N'.join(lines))
    (root/'captions.srt').write_text('\n\n'.join(srt)+'\n',encoding='utf-8')
    (root/'captions.ass').write_text('\n'.join(ass)+'\n',encoding='utf-8')
    args=['-f','concat','-safe','1','-i','scenes.txt','-map','0:v:0','-map','0:a:0']
    if plan['subtitles'] and timeline:args.extend(['-vf','ass=captions.ass'])
    run([*args,'-af','loudnorm=I=-16:TP=-1.5:LRA=11','-c:v','libx264','-preset','veryfast','-crf','22',
         '-pix_fmt','yuv420p','-r',str(FPS),'-c:a','aac','-b:a','128k','-movflags','+faststart','-y','video.mp4'],root,timeout=600)
    final=root/'video.mp4'; facts=probe(final);video=next(v for v in facts['streams'] if v['codec_type']=='video')
    audio=next(v for v in facts['streams'] if v['codec_type']=='audio')
    if (video['codec_name']!='h264' or audio['codec_name']!='aac' or video['pix_fmt']!='yuv420p'
            or (video['width'],video['height'])!=(width,height) or abs(float(facts['format']['duration'])-cursor)>0.2
            or final.stat().st_size>250*1024*1024):raise ValueError('invalid_final_video')
    run(['-xerror','-i','video.mp4','-f','null','-'],root,timeout=600)
    run(['-i','video.mp4','-frames:v','1','-y','thumb.jpg'],root)
    result={'duration_sec':float(facts['format']['duration']),'width':width,'height':height,'fps':FPS,
            'content_hash':hashlib.sha256(final.read_bytes()).hexdigest(),'timeline':timeline}
    for variant,name,extension,mime in [('original','video.mp4','mp4','video/mp4'),('thumb','thumb.jpg','jpg','image/jpeg')]:
        result[variant]=store_media_path(business_id=row['business_id'],asset_id=row['id'],variant=variant,extension=extension,path=str(root/name),mime_type=mime)
    if plan['subtitles'] and timeline:
        result['subtitles']=store_media_path(business_id=row['business_id'],asset_id=row['id'],variant='subtitles',extension='srt',path=str(root/'captions.srt'),mime_type='application/x-subrip')
    return result
