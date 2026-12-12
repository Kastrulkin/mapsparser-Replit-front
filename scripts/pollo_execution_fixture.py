"""OFFLINE Pollo substitute for the loopback harness; no HTTP implementation."""
import hashlib
import json
import shutil
import subprocess
import uuid
from pathlib import Path

from services import pollo_execution,pollo_platform,pollo_gateway

ROOT=Path.home()/'.local/share/localos-pollo-pilot/fixture-provider'


class Reader:
    def __init__(self,catalog):self.catalog=catalog
    def account(self):return {'available_credits':10000,'subscription_active':True}
    def read(self,name,args):
        if name=='estimate_generation_cost':return {'credits':2 if args['type']=='video' else 1}
        if name=='list_voices':return {'voices':[{'voiceId':'fixture-ru','voiceName':'Локальный тестовый голос'}]}
        if name=='list_models':
            model=next(v for v in self.catalog['models'] if v['model']==args['model'] and v['type']==args['type'])
            fields=[{'name':'prompt','type':'string','required':True,'minLength':1,'maxLength':10000}]
            if model['type']=='text2speech':fields.append({'name':'voiceId','type':'string','required':True})
            else:
                fields.extend([{'name':'duration','type':'enum','values':[2,3,4,5,6,7,8,9,10,15,20,30]},
                               {'name':'aspectRatio','type':'enum','values':['16:9','9:16','1:1','4:5']},
                               {'name':'resolution','type':'enum','values':['720p','1080p']},
                               {'name':'generateAudio','type':'boolean'}])
                if model['type']=='image2video':fields.append({'name':'image','type':'string','required':True})
            return {'models':[{**model,'fields':fields,'constraints':[]}]}
        raise ValueError('fixture_operation_not_supported')


class Gateway:
    fixture=True
    def __init__(self,cursor=None,commit=None):ROOT.mkdir(parents=True,exist_ok=True)
    def upload(self,content,filename):
        data=pollo_gateway.image_bytes(content);key=hashlib.sha256(data).hexdigest()
        (ROOT/(key+'.jpg')).write_bytes(data)
        return {'url':'fixture://photo/'+key}
    def submit(self,kind,args):
        identifier='fixture-'+uuid.uuid4().hex
        (ROOT/(identifier+'.json')).write_text(json.dumps({'kind':kind,'arguments':args,'polls':0}))
        return {'task_id':identifier}
    def poll(self,task):
        if not task.startswith('fixture-') or not task[len('fixture-'):].isalnum():raise ValueError('invalid_fixture_task')
        path=ROOT/(task+'.json');entry=json.loads(path.read_text())
        if entry['polls']==0:
            entry['polls']=1;path.write_text(json.dumps(entry));return {'status':'processing'}
        output=ROOT/(task+('.mp4' if entry['kind']=='visual' else '.wav'))
        if not output.exists():
            args=entry['arguments']['input']
            if entry['kind']=='visual':
                if args.get('image','').startswith('fixture://photo/'):
                    photo=ROOT/(args['image'].split('/')[-1]+'.jpg')
                    source=['-loop','1','-framerate','30','-i',str(photo),'-vf',"scale=960:-2,zoompan=z='min(pzoom+0.0005,1.08)':d=1:s=640x360:fps=30"]
                else:source=['-f','lavfi','-i','testsrc2=size=640x360:rate=30']
                subprocess.run(['ffmpeg','-v','error','-nostdin',*source,'-t',str(args['duration']),'-an','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-y',str(output)],capture_output=True,check=True,timeout=60)
            else:
                if shutil.which('say'):
                    text=ROOT/(task+'.txt');text.write_text(args['prompt'])
                    aiff=ROOT/(task+'.aiff')
                    subprocess.run(['say','-v','Milena','-f',str(text),'-o',str(aiff)],capture_output=True,check=True,timeout=60)
                    source=['-i',str(aiff)]
                else:source=['-f','lavfi','-i','sine=frequency=440:duration=1']
                subprocess.run(['ffmpeg','-v','error','-nostdin',*source,'-ac','1','-ar','16000','-c:a','pcm_s16le','-y',str(output)],capture_output=True,check=True,timeout=60)
        return {'status':'ready','url':'fixture://result/'+output.name}
    def download(self,url,destination):
        if not url.startswith('fixture://result/'):raise ValueError('invalid_fixture_url')
        name=url[len('fixture://result/'):]
        if '/' in name or '..' in name:raise ValueError('invalid_fixture_path')
        shutil.copyfile(ROOT/name,destination)


def install():
    pollo_execution.fixture_mode=lambda:True
    pollo_execution.provider_factory=Gateway
    def client(cursor,commit):
        return Reader(pollo_platform.row(cursor)['catalog_json'])
    pollo_execution.read_client=client
