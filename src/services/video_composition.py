"""Exact script, measured phrase timing, local photo scenes and subtitles.

No external APIs. A caption's timing comes from its own synthesized PCM,
never a character-weighted guess over a different provider's narration.
"""
import hashlib
import io
import json
import math
import subprocess
import textwrap
import wave
from pathlib import Path

from PIL import Image, ImageOps

PIPELINE = 'speechkit-gallery-v1'
VIDEO_CAPABILITIES = {'provider':'localos_gallery','pipeline':PIPELINE,'durations':[15,30,60],
    'aspect_ratios':['9:16'],'narration_provider':'yandex_speechkit','voices':['marina','filipp'],
    'exact_script':True,'own_media':True,'vaideo_compatible':False,'subtitles':'phrase_timed'}
MAX_SCRIPT_CHARS = 800
FPS = 30
RATE = 16000


def script_scenes(value):
    if not isinstance(value,list) or not 1 <= len(value) <= 8:
        raise ValueError('Добавьте от 1 до 8 сцен с текстом и фото из медиатеки.')
    scenes = []
    for scene in value:
        if not isinstance(scene,dict) or set(scene) != {'text','photo_asset_id'}:
            raise ValueError('Для сцены нужны только текст и фото из медиатеки.')
        text = scene.get('text')
        photo = scene.get('photo_asset_id')
        if not isinstance(text,str) or not isinstance(photo,str) or not photo or len(photo)>200:
            raise ValueError('Укажите текст и фото каждой сцены.')
        text = ' '.join(text.split())
        if not text or not any(c.isalnum() for c in text) or any(c in text for c in '{}\\'):
            raise ValueError('Укажите обычный текст без управляющей разметки субтитров.')
        if any(len(word)>20 for word in text.split()):
            raise ValueError('В субтитрах есть слово длиннее 20 символов. Замените его короткой формулировкой.')
        scenes.append({'text':text,'photo_asset_id':photo})
    if sum(len(s['text']) for s in scenes)>MAX_SCRIPT_CHARS:
        raise ValueError('Сократите сценарий до 800 символов; текст не обрезается автоматически.')
    return scenes


def caption_chunks(scenes):
    chunks = []
    for index,scene in enumerate(scenes):
        # Wrap into two readable lines at word boundaries. Each pair is a
        # separately cached TTS phrase; concatenation preserves every word.
        lines = textwrap.wrap(scene['text'],width=20,break_long_words=False,break_on_hyphens=False)
        for offset in range(0,len(lines),2):
            text = ' '.join(lines[offset:offset+2])
            if not any(c.isalnum() for c in text):
                raise ValueError('Фрагмент озвучки не содержит слов.')
            chunks.append({'index':len(chunks),'scene_index':index,'text':text,'lines':lines[offset:offset+2]})
    return chunks


def wav_info(content):
    if not isinstance(content,bytes) or not 44 < len(content) <= RATE*2*120+1024:
        raise ValueError('Некорректная или слишком большая дорожка WAV.')
    reader = wave.open(io.BytesIO(content),'rb')
    try:
        if (reader.getnchannels(),reader.getsampwidth(),reader.getframerate(),reader.getcomptype()) != (1,2,RATE,'NONE'):
            raise ValueError('Ожидается PCM WAV, mono, 16 kHz, 16 bit.')
        frames = reader.getnframes()
        pcm = reader.readframes(frames)
        if frames <= 0 or len(pcm) != frames*2:
            raise ValueError('Дорожка WAV повреждена.')
        return {'duration_sec':frames/RATE,'frames':frames,'content_hash':hashlib.sha256(content).hexdigest(),'pcm':pcm}
    finally:
        reader.close()


def timestamp(seconds,ass=False):
    ticks = round(seconds*(100 if ass else 1000))
    unit = 100 if ass else 1000
    hours,rem = divmod(ticks,3600*unit)
    minutes,rem = divmod(rem,60*unit)
    secs,part = divmod(rem,unit)
    return f'{hours}:{minutes:02d}:{secs:02d}.{part:02d}' if ass else f'{hours:02d}:{minutes:02d}:{secs:02d},{part:03d}'


def build_timeline(chunks,audio_contents,directory):
    if len(chunks) != len(audio_contents) or not chunks:
        raise ValueError('Не все фрагменты озвучки готовы.')
    timeline = []
    combined = bytearray()
    frame_cursor = 0
    for chunk,content in zip(chunks,audio_contents):
        info = wav_info(content)
        slots = math.ceil(max(info['duration_sec'],len(chunk['text'])/17,1)*FPS)
        # 16000/30 isn't integral: derive sample positions from global frame
        # boundaries, not independently rounded phrase durations.
        start_sample = round(frame_cursor*RATE/FPS)
        end_sample = round((frame_cursor+slots)*RATE/FPS)
        slot_samples = end_sample-start_sample
        if info['frames']>slot_samples:
            raise ValueError('Озвучка не помещается в кадры; автоматическое обрезание запрещено.')
        combined.extend(info['pcm']); combined.extend(b'\0\0'*(slot_samples-info['frames']))
        timeline.append({**chunk,'start':frame_cursor/FPS,'end':(frame_cursor+slots)/FPS,
                         'speech_end':frame_cursor/FPS+info['duration_sec'],'audio_hash':info['content_hash']})
        frame_cursor += slots
    if frame_cursor/FPS > 75:
        raise ValueError('Озвученный сценарий длиннее 75 секунд. Сократите текст и получите новый расчёт.')
    wav = wave.open(str(Path(directory)/'narration.wav'),'wb')
    try:
        wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(RATE);wav.writeframes(bytes(combined))
    finally:
        wav.close()
    ass = ['[Script Info]','ScriptType: v4.00+','PlayResX: 720','PlayResY: 1280','',
           '[V4+ Styles]','Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',
           'Style: Default,DejaVu Sans,38,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,3,2,0,2,60,60,250,1','',
           '[Events]','Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
    srt = []
    for index,cue in enumerate(timeline):
        ass.append(f"Dialogue: 0,{timestamp(cue['start'],True)},{timestamp(cue['end'],True)},Default,,0,0,0,,"+'\\N'.join(cue['lines']))
        srt.append(f"{index+1}\n{timestamp(cue['start'])} --> {timestamp(cue['end'])}\n"+'\n'.join(cue['lines']))
    (Path(directory)/'captions.ass').write_text('\n'.join(ass)+'\n',encoding='utf-8')
    (Path(directory)/'captions.srt').write_text('\n\n'.join(srt)+'\n',encoding='utf-8')
    return timeline,frame_cursor/FPS


def render_video(scenes,chunks,audios,photos,directory):
    directory = Path(directory)
    timeline,duration = build_timeline(chunks,audios,directory)
    concat = []
    for index,scene in enumerate(scenes):
        content = photos[index]
        if not content or len(content)>10*1024*1024:
            raise ValueError('Фото сцены недоступно или слишком велико.')
        image = Image.open(io.BytesIO(content))
        try:
            if image.width*image.height > 40_000_000:
                raise ValueError('Слишком большое разрешение фото.')
            normalized = ImageOps.exif_transpose(image).convert('RGB')
            normalized.thumbnail((1920,1920))
            normalized.save(directory/f'photo-{index}.jpg')
            normalized.close()
        finally:
            image.close()
        cues = [c for c in timeline if c['scene_index']==index]
        scene_frames = round((cues[-1]['end']-cues[0]['start'])*FPS)
        subprocess.run(['ffmpeg','-v','error','-protocol_whitelist','file,pipe','-loop','1','-framerate',str(FPS),
            '-i',f'photo-{index}.jpg','-vf','scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1',
            '-frames:v',str(scene_frames),'-an','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p',
            '-y',f'scene-{index}.mp4'],cwd=directory,capture_output=True,check=True,timeout=120)
        concat.append(f"file 'scene-{index}.mp4'")
    (directory/'scenes.txt').write_text('\n'.join(concat)+'\n')
    subprocess.run(['ffmpeg','-v','error','-protocol_whitelist','file,pipe','-f','concat','-safe','1','-i','scenes.txt',
        '-i','narration.wav','-map','0:v:0','-map','1:a:0','-vf','ass=captions.ass','-af','loudnorm=I=-14:TP=-1.5:LRA=11',
        '-t',str(duration),'-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-r',str(FPS),
        '-c:a','aac','-ar','48000','-b:a','128k','-movflags','+faststart','-y','video.mp4'],
        cwd=directory,capture_output=True,check=True,timeout=240)
    (directory/'timeline.json').write_text(json.dumps(timeline,ensure_ascii=False,indent=2)+'\n')
    return {'timeline':timeline,'duration_sec':duration,'path':str(directory/'video.mp4')}
