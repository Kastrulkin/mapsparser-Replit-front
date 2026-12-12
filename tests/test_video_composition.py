import io
import wave
from pathlib import Path

import pytest

from services.video_composition import script_scenes,caption_chunks,build_timeline,wav_info,timestamp
from services.operator_speechkit import SpeechKit


def audio(seconds):
    output=io.BytesIO();writer=wave.open(output,'wb')
    try:
        writer.setnchannels(1);writer.setsampwidth(2);writer.setframerate(16000)
        writer.writeframes(b'\x01\x00'*round(seconds*16000))
    finally:writer.close()
    return output.getvalue()


def test_every_word_preserved_and_timing_measured_not_guessed(tmp_path):
    text='Новая стрижка.  Сохраните форму дома: используйте мягкое полотенце и расчёску.'
    scenes=script_scenes([{'text':text,'photo_asset_id':'photo'}]);chunks=caption_chunks(scenes)
    assert ' '.join(c['text'] for c in chunks)==' '.join(text.split())
    durations=[0.4+index/3 for index in range(len(chunks))]
    cues,total=build_timeline(chunks,[audio(value) for value in durations],tmp_path)
    for index,cue in enumerate(cues):
        assert cue['speech_end']-cue['start']==pytest.approx(durations[index],abs=1/16000)
        assert cue['speech_end']<=cue['end']
        assert cue['end']-cue['start']>=1
        assert len(cue['text'])/(cue['end']-cue['start'])<=17.001
        assert len(cue['lines'])<=2 and max(map(len,cue['lines']))<=20
        if index:assert cue['start']==cues[index-1]['end']
    assert wav_info((tmp_path/'narration.wav').read_bytes())['duration_sec']==pytest.approx(total,abs=1/16000)
    srt=(tmp_path/'captions.srt').read_text()
    for chunk in chunks:
        for line in chunk['lines']:assert line in srt


@pytest.mark.parametrize('text',['',r'{\pos(1,1)} Взлом',r'Текст\Nкоманда','А'*21])
def test_unsafe_or_unreadable_script_rejected(text):
    with pytest.raises(ValueError):script_scenes([{'text':text,'photo_asset_id':'photo'}])


def test_large_script_is_rejected_instead_of_truncated():
    with pytest.raises(ValueError,match='800'):
        script_scenes([{'text':'Полный текст. '*100,'photo_asset_id':'photo'}])


def test_too_long_audio_is_not_cut_to_duration_preset(tmp_path):
    chunks=caption_chunks(script_scenes([{'text':'Полный текст.','photo_asset_id':'photo'}]))
    with pytest.raises(ValueError,match='75 секунд'):build_timeline(chunks,[audio(76)],tmp_path)


def test_speechkit_preserves_text_beyond_chat_limit_and_uses_pcm(monkeypatch):
    monkeypatch.setenv('OPERATOR_SPEECHKIT_API_KEY','test-only')
    monkeypatch.setenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED','true')
    calls=[]
    class Response:
        status_code=200
        content=b'\x01\x00'*16000
        def close(self):pass
    monkeypatch.setattr('requests.post',lambda *args,**kwargs:calls.append((args,kwargs)) or Response())
    text='Полный текст. '*100
    result=SpeechKit().synthesize_video_chunk(text)
    assert calls[0][1]['data']['text']==text
    assert calls[0][1]['data']['format']=='lpcm'
    assert calls[0][1]['allow_redirects'] is False
    assert wav_info(result)['duration_sec']==1


def test_speechkit_paid_guard_prevents_network(monkeypatch):
    monkeypatch.setenv('OPERATOR_SPEECHKIT_API_KEY','test-only')
    monkeypatch.delenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED',raising=False)
    def forbidden(*args,**kwargs):raise AssertionError('No network allowed')
    monkeypatch.setattr('requests.post',forbidden)
    with pytest.raises(ValueError,match='выключен'):SpeechKit().synthesize_video_chunk('Не отправлять')


def test_bad_wav_and_subtitle_clock():
    with pytest.raises(ValueError):wav_info(b'not wav')
    assert timestamp(59.9996)=='00:01:00,000'
    assert timestamp(60.0,True)=='0:01:00.00'
