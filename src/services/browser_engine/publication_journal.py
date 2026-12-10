"""Crash fence for one provider effect, supplementing the LocalOS PG intent."""
import hashlib
import json
import os
from pathlib import Path
import re
import secrets


def canonical_hash(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


class PublicationJournal:
    def __init__(self, directory):
        self.directory = Path(directory)
        self.directory.mkdir(parents=True, mode=0o700, exist_ok=True)
        stat = self.directory.stat()
        if stat.st_uid != os.getuid() or stat.st_mode & 0o777 != 0o700:
            raise PermissionError('publication_journal_requires_private_owner')

    def path(self, attempt_id):
        if not isinstance(attempt_id, str) or not re.fullmatch(r'[a-zA-Z0-9-]{16,80}', attempt_id):
            raise ValueError('invalid_attempt_id')
        return self.directory / (attempt_id + '.json')

    def read(self, attempt_id):
        path = self.path(attempt_id)
        try:
            fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
        except FileNotFoundError:
            return None
        with os.fdopen(fd) as stream:
            return json.load(stream)

    def begin(self, attempt_id, record):
        """A second caller never receives permission to click, including after a crash."""
        path = self.path(attempt_id)
        try:
            fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
        except FileExistsError:
            return False
        with os.fdopen(fd, 'w') as output:
            json.dump(record, output, ensure_ascii=False)
            output.flush(); os.fsync(output.fileno())
        self.sync_directory()
        return True

    def save(self, attempt_id, record):
        path = self.path(attempt_id)
        temporary = self.directory / (attempt_id + '.' + secrets.token_hex(8) + '.tmp')
        fd = os.open(temporary, os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
        try:
            with os.fdopen(fd, 'w') as output:
                json.dump(record, output, ensure_ascii=False)
                output.flush(); os.fsync(output.fileno())
            os.replace(temporary, path)
            self.sync_directory()
        finally:
            temporary.unlink(missing_ok=True)

    def sync_directory(self):
        fd = os.open(self.directory, os.O_DIRECTORY | os.O_RDONLY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)
