"""Server-only paid Pollo adapter, independently gated before any network write."""
import base64
import io
import ipaddress
import json
import os
import socket
import time
from urllib.parse import urlsplit

import requests
from PIL import Image, ImageOps
from services.pollo_mcp import PolloReadClient, PolloError, READ_TOOLS
from services import pollo_platform

WRITE_TOOLS={'upload_image','generate_video','generate_audio'}
STATUS_TOOLS={'get_generation_status'}
MEDIA_HOSTS={'videocdn.pollo.ai','cdn.pollo.ai'}


def paid_enabled():
    return os.getenv('POLLO_PAID_REQUESTS_ENABLED','').lower() in {'1','true'}


class ExecutionClient(PolloReadClient):
    def _tool_allowed(self,name,arguments):
        if name in WRITE_TOOLS:
            return paid_enabled()
        if name in STATUS_TOOLS:
            return set(arguments)=={'taskId'} and isinstance(arguments['taskId'],str) and 0<len(arguments['taskId'])<=200
        return super()._tool_allowed(name,arguments)

    def operation(self,name,arguments):
        if name not in WRITE_TOOLS | STATUS_TOOLS or (name in WRITE_TOOLS and not paid_enabled()):
            raise PolloError('paid_requests_disabled')
        result=self._rpc('tools/call',{'name':name,'arguments':arguments})
        if result.get('isError'):
            raise PolloError('provider_operation_rejected')
        body=result.get('structuredContent')
        if body is None:
            texts=[v.get('text') for v in result.get('content',[]) if isinstance(v,dict) and v.get('type')=='text']
            try:body=json.loads(texts[0]) if texts else None
            except (ValueError,TypeError):raise PolloError('invalid_operation_response') from None
        if not isinstance(body,dict):raise PolloError('invalid_operation_response')
        return body


def image_bytes(content):
    image=Image.open(io.BytesIO(content))
    if image.width*image.height>40_000_000:raise ValueError('scene_photo_too_large')
    image=ImageOps.exif_transpose(image)
    image.thumbnail((2048,2048)); image=image.convert('RGB')
    output=io.BytesIO();image.save(output,format='JPEG',quality=90)
    result=output.getvalue()
    if len(result)>3*1024*1024:raise ValueError('scene_upload_too_large')
    return result


def validate_media_url(url):
    parsed=urlsplit(url or '')
    if (parsed.scheme!='https' or parsed.hostname not in MEDIA_HOSTS or parsed.port not in {None,443}
            or parsed.username or parsed.password or parsed.fragment):
        raise ValueError('untrusted_pollo_media_url')
    addresses=socket.getaddrinfo(parsed.hostname,443,type=socket.SOCK_STREAM)
    if not addresses or any(not ipaddress.ip_address(item[4][0]).is_global for item in addresses):
        raise ValueError('private_pollo_media_address')
    return parsed


class Gateway:
    fixture=False
    def __init__(self,cursor,commit):
        self.transport,_,_=pollo_platform.client(cursor,commit,transport_class=ExecutionClient)

    def upload(self,content,filename):
        result=self.transport.operation('upload_image',{'filename':filename,'type':'image','dataBase64':base64.b64encode(image_bytes(content)).decode()})
        url=result.get('accessURL');validate_media_url(url)
        return {'url':url}

    def submit(self,kind,arguments):
        name='generate_video' if kind=='visual' else 'generate_audio'
        result=self.transport.operation(name,arguments)
        task=result.get('taskId')
        if not isinstance(task,str) or not task or len(task)>200:
            raise PolloError('generation_receipt_missing')
        return {'task_id':task}

    def poll(self,task):
        result=self.transport.operation('get_generation_status',{'taskId':task})
        if result.get('taskId') not in {None,task}:raise PolloError('task_receipt_mismatch')
        outputs=result.get('generations')
        if not isinstance(outputs,list) or len(outputs)>4:raise PolloError('invalid_generation_status')
        if not outputs:return {'status':'processing'}
        if len(outputs)!=1:raise PolloError('unexpected_generation_count')
        output=outputs[0];status=output.get('status')
        if status in {'failed','error'}:return {'status':'failed'}
        if status not in {'succeed','succeeded','success','completed','done'}:return {'status':'processing'}
        validate_media_url(output.get('url'))
        return {'status':'ready','url':output['url']}

    def download(self,url,destination):
        validate_media_url(url)
        session=requests.Session();session.trust_env=False
        response=None
        try:
            response=session.get(url,stream=True,timeout=(5,30),allow_redirects=False)
            if response.status_code!=200:raise ValueError('media_download_failed')
            length=response.headers.get('Content-Length')
            if length and int(length)>250*1024*1024:raise ValueError('media_download_too_large')
            total=0;deadline=time.monotonic()+120
            handle=open(destination,'wb')
            try:
                for chunk in response.iter_content(1024*1024):
                    total+=len(chunk)
                    if total>250*1024*1024 or time.monotonic()>deadline:raise ValueError('media_download_too_large')
                    handle.write(chunk)
            finally:handle.close()
            if not total:raise ValueError('empty_media_download')
        finally:
            if response is not None:response.close()
            session.close()
