"""Private, version-bound access to photos in a connected source folder."""
import hashlib
import io
import re
import uuid

from PIL import Image, ImageOps
from psycopg2.extras import Json

from services import disk_import_providers
from services.operator_conversations import _row

SOURCE = 'disk_reference'


def register(cursor, source, file):
    photo_id = str(uuid.uuid4())
    path = f'/api/media-intelligence/photos/{photo_id}/file'
    metadata = {
        'origin': 'disk_import', 'disk_import_available': True,
        'disk_import': {'source_id': source['id'], 'external_id': file['id'], 'revision': file['revision'],
                        'provider': source['provider'], 'source_url': file['url']},
        'upload': {'original_name': file['name'], 'mime_type': file['mime_type'], 'size_bytes': file.get('size', 0)},
    }
    cursor.execute("""
        INSERT INTO photo_assets (id,business_id,source,original_url,metadata_json,created_by)
        VALUES (%s,%s,%s,%s,%s,%s)
    """, (photo_id, source['business_id'], SOURCE, path + '?variant=preview', Json(metadata), source['connected_by']))
    return photo_id


def read(cursor, business_id, photo_id, variant):
    from services.disk_import import enabled, normalize_photo

    if not enabled(business_id) or variant not in {'original', 'preview', 'thumb'}:
        raise LookupError('Ссылка недоступна.')
    cursor.execute("""
        SELECT s.*, f.metadata_json AS file
        FROM disk_import_sources s
        JOIN disk_import_files f ON f.source_id=s.id
        WHERE s.business_id=%s AND f.photo_asset_id=%s AND f.kind='photo'
          AND f.available AND f.imported_revision=f.revision AND s.state IN ('active','paused')
        LIMIT 1
    """, (business_id, photo_id))
    source = _row(cursor, cursor.fetchone())
    if not source:
        raise LookupError('Фото больше недоступно в подключённой папке.')
    file = source.pop('file')
    if disk_import_providers.numeric(file.get('size')) > disk_import_providers.MAX_BYTES:
        raise ValueError('photo_too_large')
    client = disk_import_providers.reader(cursor, source)
    content = client.download(file)
    revision = file['revision'].lower()
    if re.fullmatch('[a-f0-9]{64}', revision):
        unchanged = hashlib.sha256(content).hexdigest() == revision
    elif re.fullmatch('[a-f0-9]{32}', revision):
        unchanged = hashlib.md5(content, usedforsecurity=False).hexdigest() == revision
    else:
        client.validate_file(file)
        unchanged = True
    if not unchanged:
        raise LookupError('Фото изменилось. Обновите папку.')
    original = content
    content, _, mime = normalize_photo(original, file['name'], file['mime_type'])
    if variant == 'original':
        if content is not original:
            return original, 'image/heic' if file['name'].lower().endswith('.heic') else 'image/heif'
        return content, mime
    with Image.open(io.BytesIO(content)) as source_image:
        picture = ImageOps.exif_transpose(source_image).convert('RGB')
        picture.thumbnail((480, 480) if variant == 'preview' else (160, 160))
        output = io.BytesIO()
        picture.save(output, 'JPEG', quality=82)
        return output.getvalue(), 'image/jpeg'
