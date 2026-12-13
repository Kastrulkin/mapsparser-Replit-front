"""Imported grant must never send a production browser to the loopback callback."""
import pytest
from services import pollo_platform


def test_imported_grant_reauthorization_stays_local(monkeypatch):
    monkeypatch.setenv('POLLO_OAUTH_GRANT_ORIGIN','local-pilot')
    monkeypatch.setattr(pollo_platform,'admin',lambda *args:None)
    monkeypatch.setattr(pollo_platform,'configuration',lambda:{'redirect_uri':'http://127.0.0.1:8766/api/videos/pollo/oauth/callback'})
    with pytest.raises(ValueError,match='переход на localhost из production отключён'):
        pollo_platform.begin(None,'admin')
