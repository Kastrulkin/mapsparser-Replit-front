"""Private, bounded diagnostic captures of identifiable cabinet pages."""
import hashlib
import os
from pathlib import Path
import tempfile

from playwright.sync_api import Error

from .profile import locked_profile, ProfileBusy


def save_cabinet_error(page, branch, directory: Path, post_id, approval_id, status):
    # Skip login, challenges, network errors, unfamiliar branches and redirects.
    if status != "interface_unverified" or page.url != branch.cabinet:
        return None
    if not all(value and page.get_by_text(value, exact=False).first.is_visible()
               for value in (branch.name, branch.address)):
        return None
    key = hashlib.sha256(f"{post_id}/{approval_id}".encode()).hexdigest() + ".png"
    diagnostics = directory / "localos-diagnostics"
    try:
        with locked_profile(diagnostics):
            image = page.screenshot(timeout=3000, mask=[page.locator(
                'input, textarea, iframe, [contenteditable="true"], img'
            )])
            if page.url != branch.cabinet:
                return None
            with tempfile.NamedTemporaryFile(dir=diagnostics, delete=False) as output:
                try:
                    output.write(image)
                    output.flush()
                    os.replace(output.name, diagnostics / key)
                finally:
                    Path(output.name).unlink(missing_ok=True)
            files = sorted(diagnostics.glob("*.png"), key=lambda path: path.stat().st_mtime, reverse=True)
            for expired in files[30:]:
                expired.unlink()
        return key
    except (OSError, Error, ProfileBusy):
        return None
