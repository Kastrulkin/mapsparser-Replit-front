import pytest
from services.checkout_origin import CheckoutOriginError, checkout_origin


def test_public_checkout_origin_without_overrides(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    for key in ("FRONTEND_BASE_URL", "FRONTEND_URL"):
        monkeypatch.delenv(key, raising=False)
    assert checkout_origin() == "https://localos.pro"


@pytest.mark.parametrize("base", ["http://localhost:8000", "https://127.0.0.1", "https://localos.pro/path",
                                 "https://example.test@localos.pro", "http://localos.pro", "https://[::1]"])
def test_bad_origin_stops_checkout(monkeypatch, base):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("FRONTEND_BASE_URL", base)
    with pytest.raises(CheckoutOriginError):
        checkout_origin()


def test_explicit_local_checkout_origin(monkeypatch):
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("FRONTEND_BASE_URL", "http://localhost:5173/")
    assert checkout_origin() == "http://localhost:5173"


def test_journey_shell_only_for_configured_business(monkeypatch):
    from services.journey_pilot import index_name
    from werkzeug.datastructures import MultiDict

    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT", "1")
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "pilot")
    query = MultiDict({"business_id": "pilot", "tab": "register"})
    for url in ("/login", "/dashboard/today", "/dashboard/operator"):
        assert index_name(url, query) == "journey-pilot.html"
    assert index_name("/about", query) is None
    assert index_name("/checkout/return", query) is None
    query["session_id"] = "checkout"
    assert index_name("/checkout/return", query) == "journey-pilot.html"
    query.add("business_id", "other")
    assert index_name("/dashboard/today", query) is None
    assert index_name("/dashboard/today", MultiDict({"business_id":"other"})) is None
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT", "0")
    assert index_name("/dashboard/today", MultiDict({"business_id":"pilot"})) is None


def test_checkout_preserves_regular_route_and_pins_pilot(monkeypatch):
    from yookassa_integration import _build_checkout_return_url

    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT", "1")
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "pilot")
    monkeypatch.setenv("FRONTEND_BASE_URL", "https://localos.pro")
    session = {"id": "c", "entry_point": "registered_paywall", "business_id": "other"}
    ordinary = "https://localos.pro/dashboard/profile?yookassa_return=1&checkout_session=c"
    assert _build_checkout_return_url(session) == ordinary
    session["business_id"] = "pilot"
    assert _build_checkout_return_url(session) == ordinary + "&business_id=pilot"
    session["entry_point"] = "pricing_page"
    assert _build_checkout_return_url(session) == "https://localos.pro/checkout/return?session_id=c&business_id=pilot"
