"""Exclusive Chromium profile for a single Unix service account."""
from contextlib import contextmanager
import fcntl
import os
from pathlib import Path
import stat

from playwright.sync_api import sync_playwright


class ProfileBusy(RuntimeError):
    pass


@contextmanager
def locked_profile(directory: Path):
    if not directory.is_absolute():
        raise ValueError("profile_path_must_be_absolute")
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    fd = os.open(directory, os.O_DIRECTORY | os.O_NOFOLLOW | os.O_RDONLY)
    try:
        info = os.fstat(fd)
        if info.st_uid != os.getuid() or stat.S_IMODE(info.st_mode) != 0o700:
            raise PermissionError("profile_requires_owner_only_access")
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise ProfileBusy("profile_in_use") from None
        yield directory
    finally:
        os.close(fd)


@contextmanager
def open_profile(directory: Path, *, headed=False, executable=None):
    with locked_profile(directory), sync_playwright() as driver:
        context = driver.chromium.launch_persistent_context(
            str(directory), executable_path=executable, headless=not headed,
            chromium_sandbox=True, accept_downloads=False, locale="ru-RU",
            ignore_default_args=["--password-store=basic", "--use-mock-keychain"],
            timeout=30_000,
        )
        try:
            context.set_default_timeout(8_000)
            context.set_default_navigation_timeout(25_000)
            yield context
        finally:
            context.close()
