from services import initial_business_setup
from services.contact_intelligence_service import extract_contacts_from_html, normalize_phone

WEBSITE = "https://clinic.example/"
PHONE = "+7 (3412)22-28-98"
SERVICE_CODES = ("04.14.001.003", "04.28.002.003", "04.12.005.006", "А04.12.003.001")


def test_clinic_website_excludes_service_codes_from_phone_contacts():
    services = "".join(f"<p>{code} — медицинская услуга</p>" for code in SERVICE_CODES)
    html = f'<p>Телефон: {PHONE}</p>{services}<a href="tel:+1 415.555.2671">Филиал</a>'
    contacts = extract_contacts_from_html(html, WEBSITE)
    assert {item["normalized_value"] for item in contacts if item["contact_type"] == "phone"} == {
        "+73412222898", "+14155552671",
    }


def test_existing_setup_excludes_service_codes_from_profile_choices_and_autofill():
    bad = [{"field": "contact_phone", "text": code, "url": WEBSITE} for code in SERVICE_CODES]
    good = {"field": "contact_phone", "text": PHONE, "url": WEBSITE}
    address = {"field": "address", "text": "Удмуртская улица, 257", "url": WEBSITE}
    row = {"data": {"sources": {"site": {"status": "ready", "profile": [good, address, *bad]}},
                    "lead_contacts": [bad[0]]}}
    choices = initial_business_setup.source_findings(row, "profile")
    assert list(choices.values()) == [good, address]
    assert initial_business_setup._profile_fill_values(row, {}) == {
        "contact_phone": PHONE, "address": address["text"],
    }


def test_normalization_keeps_supported_phone_formats():
    assert normalize_phone("8.3412.22.28.98") == "+73412222898"
    assert normalize_phone("+1 415.555.2671") == "+14155552671"


def test_stale_setup_choice_cannot_write_service_code_to_profile():
    code = SERVICE_CODES[0]
    finding = {"field": "contact_phone", "text": code, "url": WEBSITE}
    row = {"data": {"sources": {"site": {"status": "ready", "profile": [finding]}}}}
    key = initial_business_setup.fingerprint(finding["field"], code, WEBSITE)
    try:
        initial_business_setup.operate(None, row, {"user_id": "employee"}, {}, {"action": "profile", "key": key})
    except initial_business_setup.Conflict:
        return
    raise AssertionError("Saved service code should be rejected before attempting to update the profile")
