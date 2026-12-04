"""Public contact collection and grounded first-message preparation for leads."""

from __future__ import annotations

import hashlib
import ipaddress
import json
import os
import re
import socket
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from html import unescape
from typing import Any
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from psycopg2.extras import Json, RealDictCursor
from urllib3.exceptions import HTTPError as Urllib3HTTPError

from core import outbound_network
from services.outreach_campaign_service import (
    SENDER_MODE_LOCALOS,
    SENDER_MODE_LOCALOS_FOR_PARTNER,
    SENDER_MODE_PARTNER_BUSINESS,
    build_evidence_ledger,
    build_personalization_candidates,
)
from services.outreach_personalization_ai import (
    ai_personalization_enabled,
    generate_personalized_sequence,
)
from services.outreach_sender_profile_service import evaluate_sender_profile_completeness
from services.discovered_telegram_source_service import discovered_telegram_signals
from services.gigachat_client import GigaChatProviderError
from services.lead_partner_type_service import partner_types_for_category

try:
    import dns.resolver
except ImportError:
    dns = None

try:
    import phonenumbers
except ImportError:
    phonenumbers = None


CONTACT_TYPES = {
    "phone", "email", "telegram", "whatsapp", "vk", "instagram",
    "max", "website_form", "website", "other",
}
MANUAL_CONTACT_HOSTS = {
    "telegram": {"t.me", "telegram.me"},
    "whatsapp": {"wa.me", "api.whatsapp.com"},
    "vk": {"vk.com", "vk.ru"},
    "instagram": {"instagram.com"},
    "max": {"max.ru"},
}
VERIFIED_STATUSES = {"confirmed_source", "verified"}
ACTIVE_JOB_STATUSES = {
    "queued", "collecting", "verifying", "researching", "drafting", "retry_wait",
}
SOCIAL_HOST_TYPES = {
    "t.me": "telegram",
    "telegram.me": "telegram",
    "wa.me": "whatsapp",
    "api.whatsapp.com": "whatsapp",
    "vk.com": "vk",
    "instagram.com": "instagram",
    "www.instagram.com": "instagram",
    "max.ru": "max",
}
CONTACT_PAGE_HINTS = (
    "contact", "contacts", "kontakt", "контакт", "about", "о-компании", "about-us", "team", "команда",
)
EMAIL_PATTERN = re.compile(r"(?<![\w.+-])([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})(?![\w.-])", re.I)
PHONE_PATTERN = re.compile(r"(?:\+?\d[\d\s().-]{8,}\d)")
MEDICAL_SERVICE_CODE = re.compile(r"(?<![\d.+])(?:[ABАВ]\s*)?\d{2}\.\d{2}\.\d{3}\.\d{3}(?!\d|\.\d)", re.I)
EXTERNAL_SERVICE_EMAIL_DOMAINS = {"dikidi.net"}
EXTERNAL_SERVICE_TELEGRAM_USERNAMES = {"dikidi_business"}
UNSUPPORTED_PROMISE_PATTERNS = (
    re.compile(r"\+\s*\d+\s*[–—-]\s*\d+\s*%", re.I),
    re.compile(r"недополуча(?:ете|ют) клиент", re.I),
    re.compile(r"внедрим под ключ", re.I),
)

# Public booking/CRM fingerprints are deliberately registry-driven.  A domain
# is added only after the provider's own documentation confirms that customer
# booking links or widgets use it.  Unknown systems require an explicit
# provider attribute; a generic "Записаться" button is not enough evidence.
BOOKING_CRM_PROVIDER_REGISTRY = (
    {
        "key": "yclients",
        "name": "YCLIENTS",
        "domains": ("yclients.com", "yclients.ru"),
        "text_markers": ("yclients",),
    },
    {
        "key": "dikidi",
        "name": "DIKIDI",
        "domains": ("dikidi.net",),
        "text_markers": ("dikidi",),
    },
    {
        "key": "altegio",
        "name": "Altegio",
        "domains": ("alteg.io",),
        "text_markers": ("altegio",),
    },
)
BOOKING_CONTEXT_MARKERS = (
    "appointment", "book", "booking", "crm", "online", "reserve", "schedule",
    "виджет", "запис", "онлайн-запис", "прием", "приём",
)
EXPLICIT_PROVIDER_KEYS = {
    "bookingprovider", "booking_provider", "crmprovider", "crm_provider",
    "crmsystem", "crm_system", "appointmentprovider", "appointment_provider",
    "bookingpartner", "booking_partner",
}
BOOKING_PARTNER_VALUE_KEYS = {"partner", "provider"}


class PersonalizationGenerationError(RuntimeError):
    """Retryable failure while LocalOS prepares an evidence-bound AI draft."""

    retryable = True

    def __init__(self, code: str, message: str, *, retryable: bool = True):
        super().__init__(message)
        self.code = code
        self.retryable = retryable


class MessageQualityError(RuntimeError):
    """Non-retryable draft failure that needs a human-visible correction."""

    retryable = False

    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


def json_safe(value: Any) -> Any:
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, uuid.UUID):
        return str(value)
    if isinstance(value, dict):
        return {str(key): json_safe(item) for key, item in value.items()}
    if isinstance(value, (list, tuple, set)):
        return [json_safe(item) for item in value]
    return value


def is_medical_service_code(value: Any) -> bool:
    return bool(MEDICAL_SERVICE_CODE.fullmatch(str(value or "").strip()))


def normalize_phone(value: Any) -> str:
    raw = str(value or "").strip()
    if is_medical_service_code(raw):
        return ""
    digits = re.sub(r"\D", "", raw)
    if not raw.startswith("+") and len(digits) not in {10, 11}:
        return ""
    if phonenumbers is not None:
        try:
            parsed = phonenumbers.parse(raw, "RU")
            if phonenumbers.is_valid_number(parsed):
                return phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.E164)
        except phonenumbers.NumberParseException:
            pass
    if len(digits) == 11 and digits.startswith("8"):
        digits = "7" + digits[1:]
    if len(digits) == 10:
        digits = "7" + digits
    if len(digits) not in {10, 11} and not (raw.startswith("+") and 10 <= len(digits) <= 15):
        return ""
    return "+" + digits


def _looks_like_non_phone_identifier(text: str, start: int, end: int) -> bool:
    """Reject tax and licence identifiers found in unstructured page text."""
    prefix = text[max(0, start - 32) : start]
    suffix = text[end : min(len(text), end + 16)]
    if re.search(r"(?:инн|огрн|кпп|снилс)\s*[:№#-]?\s*$", prefix, re.I):
        return True
    if re.search(r"(?:лицензи(?:я|и|ю)|№)\s*[лl]?\s*$", prefix, re.I):
        return True
    return bool(re.match(r"\s*/\s*\d", suffix))


def normalize_contact_value(contact_type: str, value: Any) -> str:
    normalized_type = str(contact_type or "").strip().lower()
    raw = unescape(str(value or "")).strip()
    if not raw:
        return ""
    if normalized_type == "phone":
        return normalize_phone(raw)
    if normalized_type == "email":
        return raw.lower()
    if normalized_type in {"telegram", "whatsapp", "vk", "instagram", "max", "website_form", "website"}:
        if raw.startswith("//"):
            raw = "https:" + raw
        if not re.match(r"^https?://", raw, re.I):
            raw = "https://" + raw.lstrip("/")
        try:
            parsed = urlparse(raw)
        except ValueError:
            return ""
        host = parsed.netloc.lower().removeprefix("www.")
        path = re.sub(r"/+", "/", parsed.path or "/").rstrip("/")
        keep_query = normalized_type in {"website_form", "website"}
        query = f"?{parsed.query}" if keep_query and parsed.query else ""
        return f"https://{host}{path}{query}"
    return raw.lower()


def normalize_manual_contact_value(contact_type: Any, value: Any) -> str:
    """Normalize a user-entered professional contact and reject channel mismatches."""
    normalized_type = str(contact_type or "").strip().lower()
    raw = unescape(str(value or "")).strip()
    if normalized_type not in CONTACT_TYPES or normalized_type == "website":
        raise ValueError("Выберите поддерживаемый канал контакта")
    if not raw:
        raise ValueError("Укажите контакт или ссылку")

    if normalized_type == "telegram":
        username = raw.lstrip("@").strip()
        if re.fullmatch(r"[A-Za-z0-9_]{4,32}", username):
            raw = f"https://t.me/{username}"
    elif normalized_type == "whatsapp" and re.fullmatch(r"\+?[\d\s().-]{10,}", raw):
        digits = re.sub(r"\D", "", raw)
        if len(digits) == 11 and digits.startswith("8"):
            digits = "7" + digits[1:]
        raw = f"https://wa.me/{digits}"
    elif normalized_type in {"vk", "instagram", "max"} and raw.startswith("@"):
        host = {"vk": "vk.com", "instagram": "instagram.com", "max": "max.ru"}[normalized_type]
        raw = f"https://{host}/{raw.lstrip('@')}"

    normalized = normalize_contact_value(normalized_type, raw)
    if not normalized:
        raise ValueError("Не удалось распознать контакт")
    if normalized_type == "email" and not EMAIL_PATTERN.fullmatch(normalized):
        raise ValueError("Проверьте формат email")
    if normalized_type == "phone" and not normalize_phone(normalized):
        raise ValueError("Проверьте формат телефона")
    if normalized_type in MANUAL_CONTACT_HOSTS:
        host = urlparse(normalized).netloc.lower().removeprefix("www.")
        if host not in MANUAL_CONTACT_HOSTS[normalized_type]:
            raise ValueError("Ссылка не соответствует выбранному каналу")
    if normalized_type == "website_form":
        parsed = urlparse(normalized)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("Укажите полную ссылку на форму")
    return normalized


def contact_type_from_url(value: Any) -> str | None:
    raw = str(value or "").strip()
    if not raw:
        return None
    if raw.lower().startswith("mailto:"):
        return "email"
    if raw.lower().startswith("tel:"):
        return "phone"
    candidate = raw if re.match(r"^https?://", raw, re.I) else "https://" + raw.lstrip("/")
    try:
        host = urlparse(candidate).netloc.lower().removeprefix("www.")
    except ValueError:
        return None
    return SOCIAL_HOST_TYPES.get(host)


def _public_http_url(value: Any) -> str | None:
    raw = str(value or "").strip()
    if not raw:
        return None
    candidate = raw if re.match(r"^https?://", raw, re.I) else "https://" + raw.lstrip("/")
    try:
        parsed = urlparse(candidate)
    except ValueError:
        return None
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        return None
    try:
        addresses = socket.getaddrinfo(parsed.hostname, parsed.port or 443, type=socket.SOCK_STREAM)
    except OSError:
        return None
    for address in addresses:
        ip = ipaddress.ip_address(address[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            return None
    return candidate


def _normalized_host(value: Any) -> str:
    try:
        return (urlparse(str(value or "")).hostname or "").lower().removeprefix("www.")
    except ValueError:
        return ""


def _host_matches_domain(host: str, domain: str) -> bool:
    normalized_host = str(host or "").lower().removeprefix("www.")
    normalized_domain = str(domain or "").lower().removeprefix("www.")
    return bool(
        normalized_host
        and normalized_domain
        and (
            normalized_host == normalized_domain
            or normalized_host.endswith(f".{normalized_domain}")
        )
    )


def _provider_for_host(host: str) -> dict[str, Any] | None:
    for provider in BOOKING_CRM_PROVIDER_REGISTRY:
        if any(_host_matches_domain(host, domain) for domain in provider["domains"]):
            return provider
    return None


def _provider_for_text(value: Any) -> dict[str, Any] | None:
    normalized = re.sub(r"\s+", " ", str(value or "")).strip().lower()
    if not normalized:
        return None
    for provider in BOOKING_CRM_PROVIDER_REGISTRY:
        if any(marker in normalized for marker in provider["text_markers"]):
            return provider
    return None


def _booking_context(value: Any) -> bool:
    normalized = re.sub(r"\s+", " ", str(value or "")).strip().lower()
    return any(marker in normalized for marker in BOOKING_CONTEXT_MARKERS)


def _public_urls_in_text(value: Any) -> list[str]:
    urls = []
    for match in re.findall(r"https?://[^\s\"'<>]+", str(value or ""), flags=re.IGNORECASE):
        candidate = match.rstrip(".,);]}")
        if _normalized_host(candidate):
            urls.append(candidate)
    return urls


def _crm_observation(
    *,
    provider: dict[str, Any] | None,
    provider_name: str,
    provider_domain: str,
    source_url: str,
    source_type: str,
    booking_url: str = "",
    observed_at: Any = None,
    confidence: float,
) -> dict[str, Any]:
    effective_name = str(provider.get("name") if provider else provider_name).strip()
    return {
        "provider_key": str(provider.get("key") if provider else "other_booking_crm"),
        "provider_name": effective_name or "Другая система онлайн-записи",
        "provider_domain": str(provider_domain or "").lower(),
        "source_url": str(source_url or "").strip(),
        "source_type": str(source_type or "public"),
        "observed_at": str(observed_at or datetime.now(timezone.utc).isoformat()),
        "confidence": max(0.0, min(float(confidence), 1.0)),
        "evidence_kind": "public_booking_crm",
        "booking_url": str(booking_url or "").strip() or None,
    }


def extract_booking_crm_observations_from_html(
    html: str,
    page_url: str,
    *,
    observed_at: Any = None,
) -> list[dict[str, Any]]:
    """Extract explicit booking-system evidence from one official page."""
    soup = BeautifulSoup(html or "", "html.parser")
    observations: list[dict[str, Any]] = []
    explicit_attributes = ("data-booking-provider", "data-crm-provider")
    for element in soup.select("a[href], script[src], iframe[src], form[action], [data-booking-provider], [data-crm-provider]"):
        raw_target = str(
            element.get("href")
            or element.get("src")
            or element.get("action")
            or ""
        ).strip()
        target_url = urljoin(page_url, raw_target) if raw_target else ""
        target_host = _normalized_host(target_url)
        provider = _provider_for_host(target_host)
        element_text = " ".join(
            str(value or "")
            for value in (
                element.get_text(" ", strip=True),
                element.get("class"),
                element.get("id"),
                element.get("aria-label"),
                element.get("title"),
            )
        )
        if provider:
            observations.append(_crm_observation(
                provider=provider,
                provider_name="",
                provider_domain=target_host,
                source_url=page_url,
                source_type="official_website",
                booking_url=target_url,
                observed_at=observed_at,
                confidence=0.96,
            ))
            continue

        named_provider = _provider_for_text(element_text)
        if named_provider and _booking_context(element_text):
            observations.append(_crm_observation(
                provider=named_provider,
                provider_name="",
                provider_domain=target_host,
                source_url=page_url,
                source_type="official_website",
                booking_url=target_url,
                observed_at=observed_at,
                confidence=0.9,
            ))
            continue

        explicit_name = next(
            (
                str(element.get(attribute) or "").strip()
                for attribute in explicit_attributes
                if str(element.get(attribute) or "").strip()
            ),
            "",
        )
        if (
            explicit_name
            and target_host
            and not _host_matches_domain(target_host, _normalized_host(page_url))
        ):
            observations.append(_crm_observation(
                provider=None,
                provider_name=explicit_name,
                provider_domain=target_host,
                source_url=page_url,
                source_type="official_website",
                booking_url=target_url,
                observed_at=observed_at,
                confidence=0.78,
            ))

    unique: dict[tuple[str, str, str], dict[str, Any]] = {}
    for observation in observations:
        key = (
            str(observation.get("provider_key")),
            str(observation.get("provider_domain")),
            str(observation.get("source_url")),
        )
        unique[key] = observation
    return list(unique.values())


def _map_payload_crm_observations(lead: dict[str, Any]) -> list[dict[str, Any]]:
    source_url = str(lead.get("source_url") or "").strip()
    if not _normalized_host(source_url):
        return []
    observations: list[dict[str, Any]] = []

    def add_known(value: Any, key_path: str) -> None:
        raw = str(value or "").strip()
        urls = _public_urls_in_text(raw)
        known_url_provider_found = False
        for booking_url in urls:
            host = _normalized_host(booking_url)
            provider = _provider_for_host(host)
            if provider:
                known_url_provider_found = True
                observations.append(_crm_observation(
                    provider=provider,
                    provider_name="",
                    provider_domain=host,
                    source_url=source_url,
                    source_type="map_payload",
                    booking_url=booking_url,
                    confidence=0.96,
                ))
        provider = _provider_for_text(raw)
        if provider and _booking_context(key_path) and not known_url_provider_found:
            observations.append(_crm_observation(
                provider=provider,
                provider_name="",
                provider_domain="",
                source_url=source_url,
                source_type="map_payload",
                confidence=0.88,
            ))

    def walk(value: Any, key_path: str = "", depth: int = 0) -> None:
        if depth > 7:
            return
        if isinstance(value, dict):
            normalized_items = {
                str(key or "").strip().lower().replace("-", "_"): item
                for key, item in value.items()
            }
            explicit_provider_field = any(
                key.replace("_", "") in {
                    provider_key.replace("_", "")
                    for provider_key in EXPLICIT_PROVIDER_KEYS
                }
                and not isinstance(item, (dict, list))
                and str(item or "").strip()
                for key, item in normalized_items.items()
            )
            explicit_name = next(
                (
                    str(item or "").strip()
                    for key, item in normalized_items.items()
                    if key.replace("_", "") in {item.replace("_", "") for item in EXPLICIT_PROVIDER_KEYS}
                    and not isinstance(item, (dict, list))
                    and str(item or "").strip()
                ),
                "",
            )
            if not explicit_name and _booking_context(key_path):
                explicit_name = next(
                    (
                        str(item or "").strip()
                        for key, item in normalized_items.items()
                        if key in BOOKING_PARTNER_VALUE_KEYS
                        and not isinstance(item, (dict, list))
                        and str(item or "").strip()
                    ),
                    "",
                )
            if explicit_name:
                booking_url = next(
                    (
                        url
                        for key, item in normalized_items.items()
                        if _booking_context(key)
                        for url in _public_urls_in_text(item)
                    ),
                    "",
                )
                booking_host = _normalized_host(booking_url)
                if booking_host or explicit_provider_field or _booking_context(key_path):
                    provider = _provider_for_host(booking_host) or _provider_for_text(explicit_name)
                    observations.append(_crm_observation(
                        provider=provider,
                        provider_name=explicit_name,
                        provider_domain=booking_host,
                        source_url=source_url,
                        source_type="map_payload",
                        booking_url=booking_url,
                        confidence=0.94 if provider else 0.75,
                    ))
            for key, item in value.items():
                child_path = f"{key_path}.{key}" if key_path else str(key)
                walk(item, child_path, depth + 1)
            return
        if isinstance(value, list):
            for item in value:
                walk(item, key_path, depth + 1)
            return
        add_known(value, key_path)

    for field in ("raw_payload_json", "enrich_payload_json", "messenger_links_json"):
        walk(lead.get(field), field)
    return observations


def _same_official_website(source_url: Any, website: Any) -> bool:
    return bool(
        _normalized_host(source_url)
        and _normalized_host(source_url) == _normalized_host(website)
    )


def detect_public_booking_crm_observations(
    lead: dict[str, Any],
    artifact: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """Return source-bound CRM observations for beauty/medical leads only."""
    verticals = set(partner_types_for_category(lead.get("category")))
    if not verticals.intersection({"beauty", "medicine", "dentistry"}):
        return []
    context = artifact if isinstance(artifact, dict) else {}
    observations = _map_payload_crm_observations(lead)
    website = None if _lead_website_identity_mismatched(lead) else lead.get("website")
    for item in lead.get("public_crm_observations") or []:
        if not isinstance(item, dict):
            continue
        if item.get("source_type") != "official_website":
            continue
        if not _same_official_website(item.get("source_url"), website):
            continue
        observations.append(dict(item))
    for radar_signal in context.get("radar_signals") or []:
        if not isinstance(radar_signal, dict) or not radar_signal.get("auto_discovered"):
            continue
        source_url = str(radar_signal.get("message_link") or "").strip()
        if not _normalized_host(source_url):
            continue
        message_text = str(radar_signal.get("message_text") or "")
        for booking_url in _public_urls_in_text(message_text):
            provider_domain = _normalized_host(booking_url)
            provider = _provider_for_host(provider_domain)
            if not provider:
                continue
            observations.append(_crm_observation(
                provider=provider,
                provider_name="",
                provider_domain=provider_domain,
                source_url=source_url,
                source_type="official_social",
                booking_url=booking_url,
                observed_at=radar_signal.get("message_date"),
                confidence=0.92,
            ))
    unique: dict[tuple[str, str, str, str], dict[str, Any]] = {}
    for observation in observations:
        key = (
            str(observation.get("provider_key")),
            str(observation.get("provider_name")),
            str(observation.get("provider_domain")),
            str(observation.get("source_url")),
        )
        current = unique.get(key)
        if not current or float(observation.get("confidence") or 0) > float(current.get("confidence") or 0):
            unique[key] = observation
    return list(unique.values())


def extract_contacts_from_html(html: str, page_url: str) -> list[dict[str, Any]]:
    soup = BeautifulSoup(html or "", "html.parser")
    found: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()

    def belongs_to_external_service(contact_type: str, normalized: str) -> bool:
        if contact_type == "email" and "@" in normalized:
            domain = normalized.rsplit("@", 1)[1].lower()
            return any(
                domain == service_domain or domain.endswith(f".{service_domain}")
                for service_domain in EXTERNAL_SERVICE_EMAIL_DOMAINS
            )
        if contact_type == "telegram":
            try:
                username = urlparse(normalized).path.strip("/").split("/", 1)[0].lower()
            except ValueError:
                return False
            return username in EXTERNAL_SERVICE_TELEGRAM_USERNAMES
        return False

    def add(
        contact_type: str,
        value: Any,
        source_type: str = "official_website",
        owner_type: str = "company",
        person_name: str = "",
        role_title: str = "",
    ) -> None:
        normalized = normalize_contact_value(contact_type, value)
        key = (contact_type, normalized)
        if (
            contact_type not in CONTACT_TYPES
            or not normalized
            or key in seen
            or belongs_to_external_service(contact_type, normalized)
        ):
            return
        seen.add(key)
        found.append(
            {
                "contact_type": contact_type,
                "value": str(value or "").strip(),
                "normalized_value": normalized,
                "source_url": page_url,
                "source_type": source_type,
                "owner_type": owner_type,
                "person_name": person_name,
                "role_title": role_title,
                "confidence": 0.86 if contact_type in {"phone", "email"} else 0.8,
                "verification_status": "confirmed_source",
            }
        )

    text = soup.get_text(" ", strip=True)
    for email in EMAIL_PATTERN.findall(text):
        add("email", email)
    # HTML text can place a catalogue code directly after a valid phone.
    phone_text = MEDICAL_SERVICE_CODE.sub(";", text)
    for match in PHONE_PATTERN.finditer(phone_text):
        if _looks_like_non_phone_identifier(phone_text, match.start(), match.end()):
            continue
        add("phone", match.group(0))
    for anchor in soup.select("a[href]"):
        href = str(anchor.get("href") or "").strip()
        if href.lower().startswith("mailto:"):
            add("email", href.split(":", 1)[1].split("?", 1)[0])
        elif href.lower().startswith("tel:"):
            add("phone", href.split(":", 1)[1])
        else:
            absolute = urljoin(page_url, href)
            contact_type = contact_type_from_url(absolute)
            if contact_type:
                add(contact_type, absolute)
    for form in soup.select("form"):
        action = urljoin(page_url, str(form.get("action") or page_url))
        add("website_form", action)

    def walk_structured_data(node: Any) -> None:
        if isinstance(node, list):
            for item in node:
                walk_structured_data(item)
            return
        if not isinstance(node, dict):
            return
        node_type = str(node.get("@type") or "").lower()
        person_name = str(node.get("name") or "").strip() if node_type == "person" else ""
        role_title = str(node.get("jobTitle") or node.get("contactType") or "").strip()
        owner_type = "person" if node_type == "person" and person_name else "company"
        for field, contact_type in (("email", "email"), ("telephone", "phone")):
            if node.get(field):
                add(contact_type, node.get(field), owner_type=owner_type, person_name=person_name, role_title=role_title)
        same_as = node.get("sameAs")
        values = same_as if isinstance(same_as, list) else [same_as]
        for value in values:
            contact_type = contact_type_from_url(value)
            if contact_type:
                add(contact_type, value, owner_type=owner_type, person_name=person_name, role_title=role_title)
        for value in node.values():
            if isinstance(value, (dict, list)):
                walk_structured_data(value)

    for script in soup.select('script[type="application/ld+json"]'):
        try:
            walk_structured_data(json.loads(script.string or script.get_text() or "{}"))
        except (TypeError, ValueError):
            continue
    return found


def _contact_pages(html: str, website_url: str, limit: int = 5, extra_hints=()) -> list[str]:
    soup = BeautifulSoup(html or "", "html.parser")
    base_host = urlparse(website_url).netloc.lower().removeprefix("www.")
    pages: list[str] = []
    for anchor in soup.select("a[href]"):
        href = str(anchor.get("href") or "").strip()
        text = str(anchor.get_text(" ", strip=True) or "").lower()
        absolute = urljoin(website_url, href)
        parsed = urlparse(absolute)
        host = parsed.netloc.lower().removeprefix("www.")
        haystack = f"{text} {parsed.path.lower()}"
        if host == base_host and any(hint in haystack for hint in (*CONTACT_PAGE_HINTS, *extra_hints)):
            clean = absolute.split("#", 1)[0]
            if clean not in pages:
                pages.append(clean)
        if len(pages) >= limit:
            break
    return pages


def _decode_website_html(body: bytes, content_type: str) -> str:
    match = re.search(r"charset\s*=\s*[\"']?([A-Za-z0-9._-]+)", content_type or "", re.I)
    encoding = match.group(1) if match else "utf-8"
    try:
        return body.decode(encoding, errors="replace")
    except LookupError:
        return body.decode("utf-8", errors="replace")


def collect_public_website_intelligence(
    website: Any,
    *,
    observe_page=None,
    page_hints=(),
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[str]]:
    safe_url = _public_http_url(website)
    if not safe_url:
        return [], [], ["Официальный сайт не указан или недоступен для безопасной проверки"]
    headers = {"User-Agent": "LocalOS Contact Intelligence/1.0 (+https://localos.pro)"}
    contacts: list[dict[str, Any]] = []
    crm_observations: list[dict[str, Any]] = []
    warnings: list[str] = []
    queue = [safe_url]
    visited: set[str] = set()
    while queue and len(visited) < 6:
        page_url = queue.pop(0)
        if page_url in visited:
            continue
        visited.add(page_url)
        try:
            response = outbound_network.public_pinned_get(page_url, headers=headers, timeout=8)
            if 300 <= response.status_code < 400:
                redirect_url = _public_http_url(urljoin(page_url, str(response.headers.get("location") or "")))
                if redirect_url and redirect_url not in visited:
                    queue.insert(0, redirect_url)
                continue
            if response.status_code >= 400:
                warnings.append(f"Не удалось проверить {page_url}")
                continue
            if "text/html" not in str(response.headers.get("content-type") or "").lower():
                continue
            body = response.body
            if len(body) > 1_000_000:
                warnings.append(f"Страница {page_url} слишком большая и пропущена")
                continue
            html = _decode_website_html(body, str(response.headers.get("content-type") or ""))
            if observe_page is not None:
                observe_page(page_url, html)
            contacts.extend(extract_contacts_from_html(html, page_url))
            crm_observations.extend(extract_booking_crm_observations_from_html(html, page_url))
            if len(visited) == 1:
                queue.extend(_contact_pages(html, page_url, extra_hints=page_hints))
        except (ValueError, requests.RequestException, Urllib3HTTPError):
            warnings.append(f"Не удалось проверить {page_url}")
    unique: dict[tuple[str, str], dict[str, Any]] = {}
    for contact in contacts:
        key = (str(contact.get("contact_type")), str(contact.get("normalized_value")))
        unique[key] = contact
    unique_crm: dict[tuple[str, str, str], dict[str, Any]] = {}
    for observation in crm_observations:
        key = (
            str(observation.get("provider_key")),
            str(observation.get("provider_domain")),
            str(observation.get("source_url")),
        )
        unique_crm[key] = observation
    return list(unique.values()), list(unique_crm.values()), warnings


def collect_public_website_contacts(website: Any) -> tuple[list[dict[str, Any]], list[str]]:
    contacts, _crm_observations, warnings = collect_public_website_intelligence(website)
    return contacts, warnings


def _lead_website_identity_mismatched(lead: dict[str, Any]) -> bool:
    enrich_payload = lead.get("enrich_payload_json")
    if not isinstance(enrich_payload, dict):
        enrich_payload = {}
    website_identity = enrich_payload.get("website_identity")
    if not isinstance(website_identity, dict):
        website_identity = {}
    status = str(
        lead.get("website_identity_status")
        or enrich_payload.get("website_identity_status")
        or website_identity.get("status")
        or ""
    ).strip().lower()
    return status == "mismatch"


def legacy_contact_candidates(lead: dict[str, Any]) -> list[dict[str, Any]]:
    candidates: list[dict[str, Any]] = []

    def add(
        contact_type: str,
        value: Any,
        confidence: float = 0.62,
        source_type: str = "map_card",
    ) -> None:
        normalized = normalize_contact_value(contact_type, value)
        if normalized:
            candidates.append(
                {
                    "contact_type": contact_type,
                    "value": str(value or "").strip(),
                    "normalized_value": normalized,
                    "source_url": lead.get("source_url"),
                    "source_type": source_type,
                    "confidence": confidence,
                    "verification_status": "found",
                }
            )

    add("phone", lead.get("phone"))
    add("email", lead.get("email"))
    add("telegram", lead.get("telegram_url"))
    add("whatsapp", lead.get("whatsapp_url"))
    if not _lead_website_identity_mismatched(lead):
        add("website", lead.get("website"), 0.74)
    links = lead.get("messenger_links_json")
    if isinstance(links, list):
        for item in links:
            value = item.get("url") if isinstance(item, dict) else item
            contact_type = contact_type_from_url(value)
            if contact_type:
                add(contact_type, value)

    key_types = {
        "email": "email", "emails": "email", "mail": "email",
        "phone": "phone", "phones": "phone", "telephone": "phone", "tel": "phone",
        "telegram": "telegram", "telegram_url": "telegram", "tg": "telegram",
        "whatsapp": "whatsapp", "whatsapp_url": "whatsapp", "wa": "whatsapp",
        "vk": "vk", "vkontakte": "vk", "instagram": "instagram", "max": "max",
    }
    visited = 0

    def walk(value: Any, key_hint: str = "", depth: int = 0) -> None:
        nonlocal visited
        if depth > 5 or visited >= 500:
            return
        visited += 1
        if isinstance(value, dict):
            for key, item in value.items():
                clean_key = str(key or "").strip().lower().replace("-", "_")
                walk(item, clean_key, depth + 1)
            return
        if isinstance(value, list):
            for item in value:
                walk(item, key_hint, depth + 1)
            return
        raw = str(value or "").strip()
        if not raw:
            return
        contact_type = key_types.get(key_hint)
        if contact_type:
            add(contact_type, raw, 0.58, "map_payload")
            return
        detected_type = contact_type_from_url(raw)
        if detected_type:
            add(detected_type, raw, 0.58, "map_payload")

    for payload_key in ("raw_payload_json", "enrich_payload_json"):
        walk(lead.get(payload_key))
    return candidates


def exclude_public_channel_contacts(
    cursor: Any,
    lead_id: str,
    contacts: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """A verified public channel is evidence, not a direct-message recipient."""
    cursor.execute(
        """
        SELECT DISTINCT source.canonical_url
        FROM lead_workstreams workstream
        JOIN lead_signal_links link
          ON link.workstream_id = workstream.id
         AND link.source_type = 'telegram_knowledge_source'
         AND link.status = 'selected'
        JOIN knowledge_sources source
          ON source.id::text = link.source_id
        WHERE workstream.lead_id = %s
          AND source.status = 'active'
          AND (
                source.metadata_json->>'telegram_reference_type' IN ('public_channel', 'public_group', 'bot')
                OR source.metadata_json->>'recipient_eligible' = 'false'
              )
        """,
        (lead_id,),
    )
    channel_urls = {
        normalize_contact_value("telegram", row.get("canonical_url") if isinstance(row, dict) else row[0])
        for row in cursor.fetchall() or []
    }
    if not channel_urls:
        return contacts
    return [
        contact
        for contact in contacts
        if not (
            str(contact.get("contact_type") or "") == "telegram"
            and normalize_contact_value("telegram", contact.get("normalized_value") or contact.get("value")) in channel_urls
        )
    ]


def upsert_contact_points(cursor, lead_id: str, contacts: list[dict[str, Any]]) -> int:
    saved = 0
    for contact in contacts:
        contact_type = str(contact.get("contact_type") or "").strip().lower()
        normalized = normalize_contact_value(contact_type, contact.get("normalized_value") or contact.get("value"))
        if contact_type not in CONTACT_TYPES or not normalized:
            continue
        display_value = (
            normalized
            if contact_type in {"telegram", "whatsapp", "vk", "instagram", "max"}
            else str(contact.get("value") or normalized)
        )
        cursor.execute(
            """
            INSERT INTO lead_contact_points (
                id, lead_id, contact_type, value, normalized_value, owner_type,
                person_name, role_title, source_url, source_type, provider,
                confidence, verification_status, observed_at, verified_at,
                stale_after, metadata_json, created_at, updated_at
            ) VALUES (
                %s, %s, %s, %s, %s, %s, NULLIF(%s, ''), NULLIF(%s, ''), NULLIF(%s, ''),
                %s, %s, %s, %s, NOW(),
                CASE WHEN %s IN ('confirmed_source', 'verified') THEN NOW() ELSE NULL END,
                NOW() + INTERVAL '180 days', %s, NOW(), NOW()
            )
            ON CONFLICT (lead_id, contact_type, normalized_value) DO UPDATE SET
                value = EXCLUDED.value,
                owner_type = CASE
                    WHEN lead_contact_points.owner_type = 'person' THEN lead_contact_points.owner_type
                    ELSE EXCLUDED.owner_type
                END,
                person_name = COALESCE(lead_contact_points.person_name, EXCLUDED.person_name),
                role_title = COALESCE(lead_contact_points.role_title, EXCLUDED.role_title),
                source_url = CASE
                    WHEN EXCLUDED.confidence >= lead_contact_points.confidence THEN EXCLUDED.source_url
                    ELSE lead_contact_points.source_url
                END,
                source_type = CASE
                    WHEN EXCLUDED.confidence >= lead_contact_points.confidence THEN EXCLUDED.source_type
                    ELSE lead_contact_points.source_type
                END,
                provider = CASE
                    WHEN EXCLUDED.confidence >= lead_contact_points.confidence THEN EXCLUDED.provider
                    ELSE lead_contact_points.provider
                END,
                confidence = GREATEST(lead_contact_points.confidence, EXCLUDED.confidence),
                verification_status = CASE
                    WHEN EXCLUDED.confidence >= lead_contact_points.confidence THEN EXCLUDED.verification_status
                    ELSE lead_contact_points.verification_status
                END,
                observed_at = NOW(),
                verified_at = COALESCE(EXCLUDED.verified_at, lead_contact_points.verified_at),
                stale_after = GREATEST(lead_contact_points.stale_after, EXCLUDED.stale_after),
                metadata_json = lead_contact_points.metadata_json || EXCLUDED.metadata_json,
                updated_at = NOW()
            """,
            (
                str(uuid.uuid4()), lead_id, contact_type, display_value, normalized,
                str(contact.get("owner_type") or "company"), str(contact.get("person_name") or ""),
                str(contact.get("role_title") or ""), str(contact.get("source_url") or ""),
                str(contact.get("source_type") or "public"), str(contact.get("provider") or "public"),
                max(0.0, min(float(contact.get("confidence") or 0), 1.0)),
                str(contact.get("verification_status") or "found"),
                str(contact.get("verification_status") or "found"), Json(contact.get("metadata") or {}),
            ),
        )
        saved += 1
    return saved


def verify_contact_points(cursor, lead_id: str, website: Any) -> None:
    official_host = urlparse(normalize_contact_value("website", website)).netloc.lower().removeprefix("www.") if website else ""
    cursor.execute("SELECT * FROM lead_contact_points WHERE lead_id = %s", (lead_id,))
    for row in cursor.fetchall() or []:
        contact = dict(row)
        status = str(contact.get("verification_status") or "found")
        normalized = str(contact.get("normalized_value") or "")
        if status in VERIFIED_STATUSES or status == "invalid":
            continue
        if contact.get("contact_type") == "email":
            match = EMAIL_PATTERN.fullmatch(normalized)
            domain = normalized.rsplit("@", 1)[-1] if match else ""
            if not match:
                status = "invalid"
            elif official_host and (domain == official_host or official_host.endswith("." + domain)):
                status = "confirmed_source"
            else:
                if dns is not None:
                    try:
                        dns.resolver.resolve(domain, "MX", lifetime=4)
                        status = "valid_format"
                    except Exception:
                        status = "unknown"
                else:
                    try:
                        socket.getaddrinfo(domain, 25, type=socket.SOCK_STREAM)
                        status = "valid_format"
                    except OSError:
                        status = "unknown"
        elif contact.get("contact_type") == "phone":
            status = "valid_format" if normalize_phone(normalized) else "invalid"
        elif contact.get("contact_type") in {"telegram", "whatsapp", "vk", "instagram", "max", "website_form"}:
            status = "confirmed_source" if contact.get("source_type") == "official_website" else "found"
        cursor.execute(
            """
            UPDATE lead_contact_points
            SET verification_status = %s,
                verified_at = CASE WHEN %s IN ('confirmed_source', 'verified') THEN NOW() ELSE verified_at END,
                updated_at = NOW()
            WHERE id = %s
            """,
            (status, status, contact.get("id")),
        )


def _load_sender_profile(cursor, workstream: dict[str, Any]) -> dict[str, Any] | None:
    cursor.execute(
        """
        SELECT * FROM outreach_sender_profiles
        WHERE workstream_type = %s
          AND COALESCE(client_business_id, '') = COALESCE(%s, '')
          AND is_active = TRUE
        ORDER BY confirmed_at DESC NULLS LAST, updated_at DESC
        LIMIT 1
        """,
        (workstream.get("workstream_type"), workstream.get("client_business_id")),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def _load_platform_sender_profile(cursor) -> dict[str, Any] | None:
    cursor.execute(
        """
        SELECT * FROM outreach_sender_profiles
        WHERE workstream_type = 'localos_sales'
          AND client_business_id IS NULL
          AND is_active = TRUE
        ORDER BY confirmed_at DESC NULLS LAST, updated_at DESC
        LIMIT 1
        """
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def _resolve_sender_mode(cursor, workstream: dict[str, Any]) -> str:
    if workstream.get("workstream_type") == "localos_sales":
        return SENDER_MODE_LOCALOS
    cursor.execute(
        """
        SELECT COALESCE(NULLIF(sender_mode, ''), policy_json ->> 'sender_mode') AS sender_mode
        FROM outreach_campaigns
        WHERE workstream_id = %s
        ORDER BY version DESC, created_at DESC
        LIMIT 1
        """,
        (workstream.get("id"),),
    )
    campaign_row = cursor.fetchone()
    saved_mode = str(
        campaign_row.get("sender_mode")
        if isinstance(campaign_row, dict)
        else campaign_row[0] if campaign_row else ""
    ).strip()
    if saved_mode in {SENDER_MODE_PARTNER_BUSINESS, SENDER_MODE_LOCALOS_FOR_PARTNER}:
        return saved_mode
    business_profile = _load_sender_profile(cursor, workstream)
    if business_profile and business_profile.get("confirmed_at"):
        return SENDER_MODE_PARTNER_BUSINESS
    return SENDER_MODE_LOCALOS_FOR_PARTNER


def _select_best_contact(cursor, workstream: dict[str, Any]) -> dict[str, Any] | None:
    selected_id = workstream.get("selected_contact_point_id")
    cursor.execute(
        """
        SELECT * FROM lead_contact_points
        WHERE lead_id = %s
          AND contact_type <> 'website'
          AND (contact_type <> 'email' OR LOWER(SPLIT_PART(value,'@',1)) !~ '(^|[._+-])(jur|yur|legal|privacy|dpo|abuse|noreply|no-reply|unsubscribe)([._+-]|$)')
          AND verification_status <> 'invalid'
          AND (stale_after IS NULL OR stale_after > NOW())
        ORDER BY
          CASE WHEN id = %s THEN 0 ELSE 1 END,
          CASE WHEN owner_type = 'person' THEN 0 ELSE 1 END,
          CASE verification_status
            WHEN 'verified' THEN 0 WHEN 'confirmed_source' THEN 1
            WHEN 'valid_format' THEN 2 WHEN 'accept_all' THEN 3 ELSE 4 END,
          confidence DESC,
          CASE contact_type WHEN 'email' THEN 0 WHEN 'telegram' THEN 1 WHEN 'phone' THEN 2 ELSE 3 END,
          updated_at DESC
        LIMIT 1
        """,
        (workstream.get("lead_id"), selected_id),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def public_audit_artifact_from_row(row: dict[str, Any] | None) -> dict[str, Any]:
    """Normalize one LocalOS public-audit row into native research evidence."""
    source = dict(row or {})
    if not source or not bool(source.get("is_active", True)):
        return {}
    page_json: dict[str, Any] = {}
    # ``page_json`` is the effective public snapshot. Regeneration can refresh
    # it while retaining an older ``published_json`` for editor history.
    for key in ("page_json", "published_json", "generated_json"):
        candidate = source.get(key)
        if isinstance(candidate, dict) and candidate:
            page_json = candidate
            break
    audit = page_json.get("audit") if isinstance(page_json.get("audit"), dict) else {}
    slug = str(source.get("slug") or page_json.get("slug") or "").strip().strip("/")
    if not audit or not slug:
        return {}
    frontend_base = str(os.getenv("FRONTEND_BASE_URL") or "https://localos.pro").strip().rstrip("/")
    return {
        "audit_json": audit,
        "audit_source_url": f"{frontend_base}/{slug}",
        "audit_source_type": str(source.get("source_type") or "admin_prospecting_public_audit"),
        "audit_source_date": source.get("published_at") or source.get("updated_at"),
        "audit_edit_status": str(source.get("edit_status") or "generated"),
    }


def load_localos_sales_audit_artifact(cursor, lead_id: str) -> dict[str, Any]:
    """Load the current public audit for a LocalOS sales lead, if one exists."""
    cursor.execute(
        """
        SELECT slug, is_active, source_type, edit_status,
               page_json, generated_json, published_json,
               published_at, updated_at
        FROM adminprospectingleadpublicoffers
        WHERE lead_id = %s AND is_active = TRUE
        LIMIT 1
        """,
        (lead_id,),
    )
    row = cursor.fetchone()
    return public_audit_artifact_from_row(dict(row) if row else None)


def merge_research_briefs(
    existing_brief: dict[str, Any] | None,
    native_brief: dict[str, Any] | None,
    *,
    existing_score: int,
    native_score: int,
) -> tuple[dict[str, Any], bool]:
    """Keep the stronger sourced angle while preserving non-conflicting context."""
    existing = dict(existing_brief or {})
    native = dict(native_brief or {})
    native_has_signal = bool(str(native.get("signal") or "").strip())
    existing_has_signal = bool(str(existing.get("signal") or "").strip())
    native_wins = native_has_signal and (not existing_has_signal or native_score > existing_score)
    primary = native if native_wins else existing
    secondary = existing if native_wins else native
    merged = {
        key: value
        for key, value in secondary.items()
        if value is not None and value != "" and value != [] and value != {}
    }
    merged.update({
        key: value
        for key, value in primary.items()
        if value is not None and value != "" and value != [] and value != {}
    })
    return merged, native_wins


def build_native_research_payload(
    lead: dict[str, Any],
    workstream: dict[str, Any],
    partnership_artifact: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Build conservative evidence from LocalOS-owned public snapshots."""
    artifact = partnership_artifact if isinstance(partnership_artifact, dict) else {}
    match = artifact.get("match_json") if isinstance(artifact.get("match_json"), dict) else {}
    audit = artifact.get("audit_json") if isinstance(artifact.get("audit_json"), dict) else {}
    source_url = str(lead.get("source_url") or lead.get("website") or "").strip()
    audit_source_url = str(artifact.get("audit_source_url") or source_url).strip()
    audit_source_date = artifact.get("audit_source_date")
    audit_source_type = str(artifact.get("audit_source_type") or "admin_prospecting_public_audit").strip()
    researched_at = datetime.now(timezone.utc).isoformat()
    signals: list[dict[str, Any]] = []
    sources: list[dict[str, Any]] = []
    limitations: list[str] = []

    def add_signal(
        kind: str,
        fact: str,
        relevance: str,
        *,
        url: str | None = None,
        confidence: float = 0.8,
        published_at: Any = None,
        source_type: str | None = None,
        hypothesis: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> None:
        clean_fact = re.sub(r"\s+", " ", str(fact or "")).strip()
        clean_url = str(url or source_url or "").strip()
        if not clean_fact or not clean_url:
            return
        freshness = "current_snapshot"
        freshness_ok = True
        if published_at:
            freshness = "dated_source"
            try:
                published_text = str(published_at).strip().replace("Z", "+00:00")
                published_date = datetime.fromisoformat(published_text)
                if published_date.tzinfo is None:
                    published_date = published_date.replace(tzinfo=timezone.utc)
                age_days = (datetime.now(timezone.utc) - published_date.astimezone(timezone.utc)).days
                freshness = "fresh" if age_days <= 180 else "stale"
                freshness_ok = age_days <= 180
            except (TypeError, ValueError):
                freshness = "unknown_dated_source"
                freshness_ok = False
        source_ok = bool(re.match(r"^https?://", clean_url, re.I))
        specificity_ok = len(clean_fact) >= 20
        relevance_ok = bool(re.sub(r"\s+", " ", str(relevance or "")).strip())
        usable_for_outreach = source_ok and specificity_ok and relevance_ok and freshness_ok
        rejected_reasons = []
        if not source_ok:
            rejected_reasons.append("source_url_invalid")
        if not specificity_ok:
            rejected_reasons.append("signal_not_specific")
        if not relevance_ok:
            rejected_reasons.append("offer_relevance_missing")
        if not freshness_ok:
            rejected_reasons.append("signal_stale_or_undated")
        evidence_id = "evidence:" + hashlib.sha256(
            f"{kind}|{clean_fact}|{clean_url}|{published_at or ''}".encode("utf-8")
        ).hexdigest()[:20]
        signal = {
            "evidence_id": evidence_id,
            "kind": kind,
            "observed_fact": clean_fact,
            "fact": clean_fact,
            "hypothesis": re.sub(r"\s+", " ", str(hypothesis or "")).strip() or None,
            "relevance": relevance,
            "source_url": clean_url,
            "source_type": source_type or (
                "official_website" if clean_url == str(lead.get("website") or "").strip() else "map_or_audit"
            ),
            "published_at": published_at,
            "researched_at": researched_at,
            "freshness": freshness,
            "confidence": max(0.0, min(float(confidence), 1.0)),
            "author_or_organization": str(lead.get("name") or "").strip() or None,
            "usable_for_outreach": usable_for_outreach,
            "rejected_reason": ",".join(rejected_reasons) or None,
        }
        if isinstance(metadata, dict):
            signal.update(metadata)
        signals.append(signal)
        if not any(item.get("url") == clean_url for item in sources):
            sources.append({
                "title": str(lead.get("name") or "Публичный источник"),
                "url": clean_url,
                "source_type": signal["source_type"],
                "observed_at": researched_at,
            })

    def add_hypothesis(
        kind: str,
        hypothesis: str,
        relevance: str,
        *,
        url: str | None = None,
        published_at: Any = None,
        source_type: str | None = None,
    ) -> None:
        clean_hypothesis = re.sub(r"\s+", " ", str(hypothesis or "")).strip()
        clean_url = str(url or audit_source_url or source_url).strip()
        if not clean_hypothesis:
            return
        evidence_id = "evidence:" + hashlib.sha256(
            f"{kind}|hypothesis|{clean_hypothesis}|{clean_url}".encode("utf-8")
        ).hexdigest()[:20]
        signals.append({
            "evidence_id": evidence_id,
            "kind": kind,
            "observed_fact": "",
            "fact": "",
            "hypothesis": clean_hypothesis,
            "relevance": relevance,
            "source_url": clean_url or None,
            "source_type": source_type or audit_source_type,
            "published_at": published_at,
            "researched_at": researched_at,
            "freshness": "not_applicable",
            "confidence": 0.5,
            "author_or_organization": "LocalOS",
            "usable_for_outreach": False,
            "rejected_reason": "observation_missing_hypothesis_only",
        })

    crm_observations = detect_public_booking_crm_observations(lead, artifact)
    if workstream.get("workstream_type") == "localos_sales":
        for observation in crm_observations:
            provider_name = str(observation.get("provider_name") or "систему онлайн-записи").strip()
            source_type = str(observation.get("source_type") or "public").strip()
            source_label = {
                "map_payload": "публичных данных карточки на картах",
                "official_website": "официального сайта",
                "official_social": "официальной соцсети",
            }.get(source_type, "публичного источника")
            add_signal(
                "crm_presence",
                f"В {source_label} найдена запись через {provider_name}.",
                (
                    "Это признак структурированного учёта записей, а не подтверждение боли. "
                    "Он открывает только условные сценарии на основе безопасно переданных данных."
                ),
                url=str(observation.get("source_url") or ""),
                confidence=float(observation.get("confidence") or 0.75),
                published_at=(
                    observation.get("observed_at")
                    if source_type == "official_social" else None
                ),
                source_type=source_type,
                metadata={
                    "provider_key": observation.get("provider_key"),
                    "provider_name": provider_name,
                    "provider_domain": observation.get("provider_domain"),
                    "booking_url": observation.get("booking_url"),
                    "evidence_kind": observation.get("evidence_kind") or "public_booking_crm",
                    "observed_at": observation.get("observed_at") or researched_at,
                    "not_a_pain": True,
                    "integration_mode": "manual_or_capability_check_required",
                    "safe_angles": [
                        "conditional_cross_sell_and_repeat_offer",
                        "conditional_average_ticket_analysis",
                        "manual_completed_service_content_draft",
                    ],
                },
            )

    rating = lead.get("rating")
    try:
        rating_value = float(rating) if rating not in {None, ""} else None
    except (TypeError, ValueError):
        rating_value = None
    reviews_count = int(lead.get("reviews_count") or 0)
    def observation_requires_manual_check(value: Any) -> bool:
        normalized = re.sub(r"\s+", " ", str(value or "")).strip().lower()
        return any(
            phrase in normalized
            for phrase in (
                "требует ручной проверки",
                "нужно проверить",
                "важно проверить",
                "важно убедиться",
                "стоит проверить",
                "необходимо проверить",
            )
        )

    if workstream.get("workstream_type") == "localos_sales":
        if rating_value is not None and 0 < rating_value < 4.5:
            add_signal(
                "map_issue",
                f"В публичной карточке указан рейтинг {rating_value:.1f} при {reviews_count} отзывах.",
                "Есть конкретная точка для проверки карточки и работы с отзывами.",
                confidence=0.95,
            )
        elif reviews_count > 0 and reviews_count <= 5:
            add_signal(
                "map_issue",
                f"В публичной карточке сейчас {reviews_count} отзывов.",
                "Можно проверить, достаточно ли карточка раскрывает доверие и опыт клиентов.",
                confidence=0.9,
            )
        if not str(lead.get("website") or "").strip() and source_url:
            add_signal(
                "map_issue",
                "В сохранённом публичном снимке карточки официальный сайт не указан.",
                "Это конкретный элемент присутствия компании, который можно проверить в коротком аудите.",
                confidence=0.8,
            )
        reviews = lead.get("reviews_json") if isinstance(lead.get("reviews_json"), list) else []
        for review in reviews[:20]:
            if not isinstance(review, dict):
                continue
            try:
                review_rating = float(review.get("rating") or review.get("stars") or 0)
            except (TypeError, ValueError):
                review_rating = 0
            review_text = re.sub(r"\s+", " ", str(review.get("text") or review.get("review_text") or "")).strip()
            if review_rating and review_rating <= 3 and review_text:
                excerpt = review_text[:180].rstrip(" ,;:")
                add_signal(
                    "review",
                    f"В публичном отзыве с оценкой {review_rating:.0f} отмечено: «{excerpt}».",
                    "Отзыв даёт проверяемую тему для полезного разбора без приписывания бизнесу скрытой проблемы.",
                    url=str(review.get("source_url") or source_url),
                    confidence=0.9,
                    published_at=review.get("published_at") or review.get("date"),
                )
                break
        current_state = audit.get("current_state") if isinstance(audit.get("current_state"), dict) else {}
        services_count = current_state.get("services_count")
        priced_services_count = current_state.get("services_with_price_count")
        if services_count not in {None, ""} and priced_services_count not in {None, ""}:
            try:
                services_value = max(0, int(services_count))
                priced_value = max(0, int(priced_services_count))
            except (TypeError, ValueError):
                services_value = 0
                priced_value = 0
            price_coverage = priced_value / services_value if services_value > 0 else 1.0
            if services_value > 0 and priced_value < services_value and price_coverage <= 0.8:
                add_signal(
                    "map_issue",
                    f"По данным аудита карточки на Яндекс Картах: всего услуг - {services_value}; с ценой - {priced_value}.",
                    "Можно предметно проверить, для каких услуг клиент видит цену прямо в карточке.",
                    url=audit_source_url,
                    confidence=0.95,
                    published_at=audit_source_date,
                    source_type=audit_source_type,
                )
            elif services_value > 0 and priced_value < services_value:
                add_hypothesis(
                    "map_issue",
                    "В карточке есть отдельные услуги без цены, но покрытие ценами выше 80%; "
                    "этого недостаточно как самостоятельного повода для холодного обращения.",
                    "Нужен более сильный публичный сигнал.",
                    url=audit_source_url,
                    published_at=audit_source_date,
                    source_type=audit_source_type,
                )
        parse_context = audit.get("parse_context") if isinstance(audit.get("parse_context"), dict) else {}
        if (
            parse_context.get("description_present") is False
            and current_state.get("description_applicable") is not False
            and "yandex." not in str(source_url or "").lower()
        ):
            add_signal(
                "map_issue",
                "В аудите публичной карточки описание бизнеса не найдено.",
                "Можно проверить, понятно ли карточка объясняет услуги до перехода на сайт.",
                url=audit_source_url,
                confidence=0.9,
                published_at=audit_source_date,
                source_type=audit_source_type,
            )
        top_issues = audit.get("top_3_issues") if isinstance(audit.get("top_3_issues"), list) else (
            audit.get("top_issues") if isinstance(audit.get("top_issues"), list) else []
        )
        for issue in top_issues[:2]:
            if isinstance(issue, dict):
                fact = issue.get("observed_fact") or issue.get("evidence") or issue.get("fact")
                hypothesis = issue.get("problem") or issue.get("impact") or issue.get("title")
                issue_url = issue.get("source_url") or audit_source_url
            else:
                fact = ""
                hypothesis = issue
                issue_url = audit_source_url
            if fact and not observation_requires_manual_check(fact):
                add_signal(
                    "map_issue",
                    str(fact),
                    "Аудит публичной карточки выделяет конкретный элемент для проверки.",
                    url=str(issue_url or ""),
                    confidence=0.85,
                    published_at=audit_source_date,
                    source_type=audit_source_type,
                    hypothesis=str(hypothesis or ""),
                )
            elif fact or hypothesis:
                add_hypothesis(
                    "map_issue",
                    str(hypothesis or fact),
                    "Вывод аудита нельзя использовать в сообщении без отдельного наблюдаемого факта.",
                    url=str(issue_url or ""),
                    published_at=audit_source_date,
                    source_type=audit_source_type,
                )
    else:
        match_fact = str(
            match.get("recipient_observation")
            or ""
        ).strip()
        if match_fact and float(match.get("match_score") or 0) >= 40:
            add_signal(
                "service_compatibility",
                match_fact,
                str(match.get("relevance_bridge") or "").strip()
                or "Есть фактическое основание проверить один безопасный партнёрский тест.",
                confidence=min(1.0, float(match.get("match_score") or 70) / 100),
                hypothesis=str(match.get("compatibility_hypothesis") or "").strip(),
            )

    radar_signals = artifact.get("radar_signals") if isinstance(artifact.get("radar_signals"), list) else []
    for radar_signal in radar_signals[:3]:
        if not isinstance(radar_signal, dict):
            continue
        message_text = re.sub(r"\s+", " ", str(radar_signal.get("message_text") or "")).strip()
        chat_title = re.sub(r"\s+", " ", str(radar_signal.get("chat_title") or "Telegram")).strip()
        if not message_text or not radar_signal.get("message_link"):
            continue
        excerpt = message_text[:180].rstrip(" ,;:")
        auto_discovered = bool(radar_signal.get("auto_discovered"))
        add_signal(
            "telegram_post",
            f"В публичном Telegram-источнике «{chat_title}» опубликовано: «{excerpt}».",
            (
                "Telegram-канал найден в публичной карточке этого лида; публикация прошла проверки публичности, свежести и специфичности."
                if auto_discovered
                else "Сигнал вручную связан с этим лидом и прошёл проверку публичности и свежести."
            ),
            url=str(radar_signal.get("message_link")),
            confidence=min(0.95, max(0.6, float(radar_signal.get("relevance_score") or 60) / 100)),
            published_at=radar_signal.get("message_date"),
            source_type="telegram_public",
        )

    # Preserve sourced facts supplied with a manually prepared letter. These are
    # evidence, not approval or automatic confirmation of audience requirements.
    imported_facts = artifact.get("public_research_facts") or []
    for fact in imported_facts[:20]:
        if not isinstance(fact, dict):
            continue
        add_signal("website_excerpt", str(fact.get("fact") or ""),
                   "Публичный факт из сохранённого исследования для проверки соответствия партнёрского предложения.",
                   url=str(fact.get("source_url") or ""), published_at=fact.get("observed_at"),
                   source_type="saved_public_research", confidence=0.8,
                   metadata={"imported_by": artifact.get("imported_by"), "basis": fact.get("basis")})

    website_research = lead.get("openclaw_website_research") or (lead.get("enrich_payload_json") or {}).get("openclaw_website_research") or {}
    from services.openclaw_website_research import publication_facts
    for fact in publication_facts(website_research):
        if not isinstance(fact, dict):
            continue
        add_signal("website_excerpt", str(fact.get("fact") or ""),
                   "Публичный фрагмент сайта для проверки соответствия и персонализации; не является автоматическим подтверждением требований.",
                   url=str(fact.get("source_url") or ""), published_at=fact.get("observed_at"),
                   source_type="official_website", confidence=0.8,
                   metadata={"untrusted": True, "provider": "openclaw.web_fetch"})
    limitations.extend(str(gap.get("reason") or "read_failed") for gap in website_research.get("gaps", []))

    usable_signals = [item for item in signals if item.get("usable_for_outreach")]

    def signal_priority(item: dict[str, Any]) -> int:
        fact = str(item.get("observed_fact") or "").lower()
        if (
            "услуг, цена указана" in fact
            or "по данным аудита, услуг в карточке" in fact
            or "по данным аудита карточки: всего услуг" in fact
            or "по данным аудита карточки на яндекс картах: всего услуг" in fact
            or "описание бизнеса не найдено" in fact
        ):
            return 0
        if "указан рейтинг" in fact:
            return 1
        if item.get("kind") == "crm_presence":
            return 1
        if "официальный сайт не указан" in fact:
            return 2
        if "сейчас" in fact and "отзыв" in fact:
            return 3
        if item.get("kind") == "review":
            return 5
        return 4

    usable_signals.sort(key=signal_priority)
    if not usable_signals:
        limitations.append("Не найден публичный специфичный сигнал, пригодный для персонализации")
    category = str(lead.get("category") or "").strip()
    signal_text = str(usable_signals[0].get("observed_fact") if usable_signals else "").strip()
    crm_signal = next(
        (item for item in usable_signals if item.get("kind") == "crm_presence"),
        None,
    )
    crm_context = None
    if crm_signal:
        crm_context = {
            "provider_key": crm_signal.get("provider_key"),
            "provider_name": crm_signal.get("provider_name"),
            "provider_domain": crm_signal.get("provider_domain"),
            "source_url": crm_signal.get("source_url"),
            "observed_at": crm_signal.get("observed_at") or researched_at,
            "confidence": crm_signal.get("confidence"),
            "evidence_kind": crm_signal.get("evidence_kind") or "public_booking_crm",
            "not_a_pain": True,
            "integration_mode": "manual_or_capability_check_required",
            "safe_angles": list(crm_signal.get("safe_angles") or []),
        }
    if workstream.get("workstream_type") == "client_partnership":
        client_name = str(workstream.get("client_business_name") or "бизнеса").strip()
        brief = {
            "segment": category,
            "buyer_persona": "владелец или менеджер партнёрств",
            "kpi": "полезное предложение для общей локальной аудитории",
            "pain": "",
            "pain_strength": "not_required",
            "awareness": "fit_aware" if signal_text else "unknown",
            "signal": signal_text,
            "result": f"проверить совместную механику с {client_name} на одном безопасном тесте",
            "angle": "совместимость аудитории и услуг",
            "cta": "Обсудить один безопасный тест?",
        }
    else:
        primary_is_crm = bool(
            usable_signals and usable_signals[0].get("kind") == "crm_presence"
        )
        brief = {
            "segment": category,
            "buyer_persona": "",
            "kpi": (
                "повторные обращения, средний чек и регулярный контент"
                if primary_is_crm else "качество локального присутствия и обращений"
            ),
            "pain": "" if primary_is_crm else signal_text,
            "pain_strength": (
                "not_observed" if primary_is_crm
                else "observed" if signal_text else "unknown"
            ),
            "awareness": "system_aware" if primary_is_crm else "unknown",
            "signal": signal_text,
            "result": (
                "проверки одного условного сценария на обезличенных или вручную переданных данных"
                if primary_is_crm
                else "короткого аудита карточки с одной проверяемой рекомендацией"
            ),
            "angle": (
                "структурированный учёт записей без предположения о внутренней боли"
                if primary_is_crm else "публичный сигнал и практический следующий шаг"
            ),
            "cta": "Показать один сценарий?" if primary_is_crm else "Прислать короткий разбор?",
        }
        if crm_context:
            brief["crm_context"] = crm_context
    contact_summary = artifact.get("contact_summary") if isinstance(artifact.get("contact_summary"), dict) else {}
    match_score = max(0, min(int(match.get("match_score") or 0), 100))
    raw_payload = lead.get("raw_payload_json") if isinstance(lead.get("raw_payload_json"), dict) else {}
    enrich_payload = lead.get("enrich_payload_json") if isinstance(lead.get("enrich_payload_json"), dict) else {}
    payload_text = json.dumps({"raw": raw_payload, "enrich": enrich_payload}, ensure_ascii=False).lower()
    disqualifiers = []
    if any(token in payload_text for token in ('"permanently_closed": true', '"isclosed": true', '"business_status": "closed"')):
        disqualifiers.append("business_closed")
    if workstream.get("workstream_type") == "client_partnership" and (
        bool(match.get("direct_competitor"))
        or str(match.get("competition_level") or "").lower() == "direct"
    ):
        disqualifiers.append("direct_competitor")
    average_confidence = (
        sum(float(item.get("confidence") or 0) for item in usable_signals) / len(usable_signals)
        if usable_signals else 0.0
    )
    evidence_quality = min(20, int(round(average_confidence * 15)) + min(5, len(sources) * 2))
    reachability = 15 if int(contact_summary.get("verified") or 0) > 0 else (
        8 if int(contact_summary.get("found") or 0) > 0 else 0
    )
    icp_fit = 15 if category else 5
    timing = min(15, sum(8 for item in usable_signals if item.get("freshness") == "fresh"))
    if workstream.get("workstream_type") == "client_partnership":
        service_compatibility = min(25, int(round(match_score * 0.25))) if match_fact else 0
        problem_strength = 0
        score = icp_fit + service_compatibility + timing + evidence_quality + reachability
    else:
        service_compatibility = 0
        problem_strength = min(
            35,
            sum(
                0 if item.get("kind") == "crm_presence"
                else 18 if item.get("kind") in {"map_issue", "review"}
                else 8
                for item in usable_signals
            ),
        )
        score = icp_fit + problem_strength + timing + evidence_quality + reachability
    if disqualifiers:
        score = 0
        # Qualification stage describes the strongest supported evidence tier.
        # Readiness and lifecycle decisions (for example needs_evidence or
        # not_relevant) are stored separately and are not valid research stages.
        qualification_stage = "potential_fit"
    elif usable_signals and score >= 60:
        qualification_stage = "trigger_present"
    elif score >= 35:
        qualification_stage = "potential_fit"
    else:
        qualification_stage = "potential_fit"
    signal_label = "reason_to_check" if usable_signals else "fit_only"
    score_breakdown = {
        "icp_fit": icp_fit,
        "problem_strength": problem_strength,
        "timing": timing,
        "evidence_quality": evidence_quality,
        "public_reachability": reachability,
        "service_compatibility": service_compatibility,
        "disqualifiers": disqualifiers,
    }
    evidence = [
        {
            "id": signal.get("evidence_id") or f"native-{index + 1}",
            "kind": signal["kind"],
            "fact": signal["observed_fact"],
            "status": "observed",
            "source_url": signal["source_url"],
            "observed_at": signal.get("published_at") or signal.get("observed_at") or researched_at,
            "freshness": signal["freshness"],
            "confidence": signal["confidence"],
            "hypothesis": signal.get("hypothesis"),
            "relevance": signal["relevance"],
            "source_type": signal.get("source_type"),
            "researched_at": signal.get("researched_at") or researched_at,
            "provider_key": signal.get("provider_key"),
            "provider_name": signal.get("provider_name"),
            "provider_domain": signal.get("provider_domain"),
            "evidence_kind": signal.get("evidence_kind"),
            "not_a_pain": bool(signal.get("not_a_pain")),
            "integration_mode": signal.get("integration_mode"),
            "safe_angles": list(signal.get("safe_angles") or []),
        }
        for index, signal in enumerate(usable_signals)
    ]
    report_hash = hashlib.sha256(
        json.dumps(
            {
                "workstream_id": str(workstream.get("id") or ""),
                "signals": [
                    {
                        "kind": item.get("kind"),
                        "observed_fact": item.get("observed_fact"),
                        "source_url": item.get("source_url"),
                        "published_at": item.get("published_at"),
                    }
                    for item in signals
                ],
                "brief": brief,
            },
            ensure_ascii=False,
            sort_keys=True,
            default=str,
        ).encode("utf-8")
    ).hexdigest()
    return json_safe({
        "score": score,
        "qualification_stage": qualification_stage,
        "signal_label": signal_label,
        "score_breakdown": score_breakdown,
        "why_now": signal_text,
        "signals_json": signals,
        "sources_json": sources,
        "contact_evidence_json": (
            artifact.get("contact_evidence")
            if isinstance(artifact.get("contact_evidence"), list)
            else []
        ),
        "limitations_json": limitations,
        "message_brief_json": brief,
        "message_readiness_json": {},
        "evidence_json": evidence,
        "personalization_candidates_json": [],
        "report_hash": report_hash,
        "researched_at": researched_at,
    })


def upsert_native_research(
    cursor,
    lead: dict[str, Any],
    workstream: dict[str, Any],
) -> dict[str, Any]:
    artifact: dict[str, Any] = {}
    cursor.execute(
        """
        SELECT
            COUNT(*) FILTER (WHERE contact_type <> 'website' AND verification_status <> 'invalid') AS found,
            COUNT(*) FILTER (
                WHERE contact_type <> 'website'
                  AND verification_status IN ('verified', 'confirmed_source')
            ) AS verified
        FROM lead_contact_points
        WHERE lead_id = %s
        """,
        (lead.get("id"),),
    )
    contact_summary_row = cursor.fetchone()
    artifact["contact_summary"] = dict(contact_summary_row) if contact_summary_row else {}
    cursor.execute(
        """
        SELECT id, contact_type, owner_type, person_name, role_title,
               source_url, source_type, provider, confidence,
               verification_status, observed_at, verified_at, stale_after
        FROM lead_contact_points
        WHERE lead_id = %s AND contact_type <> 'website'
        ORDER BY confidence DESC, updated_at DESC
        """,
        (lead.get("id"),),
    )
    artifact["contact_evidence"] = [
        json_safe({**dict(row), "id": str(dict(row).get("id"))})
        for row in cursor.fetchall() or []
    ]
    artifact["radar_signals"] = discovered_telegram_signals(cursor, lead, workstream, limit=3)
    if workstream.get("workstream_type") == "localos_sales":
        artifact.update(load_localos_sales_audit_artifact(cursor, str(lead.get("id") or "")))
    elif workstream.get("workstream_type") == "client_partnership":
        cursor.execute(
            "SELECT audit_json, match_json FROM partnershipleadartifacts WHERE lead_id = %s",
            (lead.get("id"),),
        )
        artifact_row = cursor.fetchone()
        if artifact_row:
            artifact = {**artifact, **dict(artifact_row)}
        cursor.execute(
            """
            SELECT opportunity.message_text, opportunity.message_link,
                   opportunity.message_date, opportunity.chat_title,
                   opportunity.relevance_score
            FROM lead_signal_links link
            JOIN telegram_opportunities opportunity
              ON opportunity.id = link.source_id
             AND link.source_type = 'telegram_opportunity'
            JOIN telegram_opportunity_sources radar_source ON radar_source.id = opportunity.source_id
            JOIN knowledge_sources knowledge_source ON knowledge_source.id = radar_source.knowledge_source_id
            JOIN telegram_account_permissions permission ON permission.account_id = opportunity.account_id
            WHERE link.workstream_id = %s
              AND link.status = 'selected'
              AND opportunity.business_id = %s
              AND knowledge_source.visibility = 'public'
              AND knowledge_source.status = 'active'
              AND permission.radar_enabled = TRUE
              AND opportunity.message_link IS NOT NULL
              AND opportunity.message_date >= NOW() - INTERVAL '180 days'
              AND COALESCE(opportunity.relevance_score, opportunity.score, 0) >= 40
            ORDER BY opportunity.message_date DESC
            LIMIT 3
            """,
            (workstream.get("id"), workstream.get("client_business_id")),
        )
        manual_radar_signals = [dict(row) for row in cursor.fetchall() or []]
        artifact["radar_signals"] = (artifact.get("radar_signals") or []) + manual_radar_signals
    # Keep sourced, checksum-validated imported observations during contact refresh.
    # Invalid or modified rows contribute no facts and retain the normal evidence gate.
    imported = (lead.get("search_payload_json") or {}).get("ready_email_import")
    if workstream.get("workstream_type") == "localos_sales" and isinstance(imported, dict):
        from services.ready_email_import_service import validate_ready_emails
        try:
            imported_row = validate_ready_emails([imported])[0]
        except (ValueError, TypeError):
            imported_row = None
        if imported_row and imported_row.get("observation") and imported_row.get("observation_source_url"):
            fact_date = re.search(r"(20\d{6})", imported_row.get("observation_basis") or "")
            observed_at = (fact_date.group(1)[:4] + "-" + fact_date.group(1)[4:6] + "-" + fact_date.group(1)[6:8] + "T00:00:00+00:00") if fact_date else None
            artifact["public_research_facts"] = list(artifact.get("public_research_facts") or []) + [{
                "fact": imported_row["observation"],
                "source_url": imported_row["observation_source_url"],
                "observed_at": observed_at,
                "basis": imported_row.get("observation_basis"),
            }]
    payload = build_native_research_payload(lead, workstream, artifact)
    cursor.execute(
        """
        SELECT * FROM lead_workstream_research
        WHERE workstream_id = %s
        ORDER BY researched_at DESC, created_at DESC
        LIMIT 1
        """,
        (workstream.get("id"),),
    )
    existing_row = cursor.fetchone()
    existing = dict(existing_row) if existing_row else {}
    if existing:
        def merged_list(existing_items: Any, native_items: Any, identity_keys: tuple[str, ...]) -> list[Any]:
            result: list[Any] = []
            seen: set[str] = set()
            for item in list(existing_items or []) + list(native_items or []):
                if isinstance(item, dict):
                    identity = "|".join(str(item.get(key) or "") for key in identity_keys)
                else:
                    identity = str(item)
                if identity in seen:
                    continue
                seen.add(identity)
                result.append(item)
            return result

        existing_brief = existing.get("message_brief_json") if isinstance(existing.get("message_brief_json"), dict) else {}
        merged_brief = {
            **existing_brief,
            **payload["message_brief_json"],
        }
        if existing_brief.get("proof") and not payload["message_brief_json"].get("proof"):
            merged_brief["proof"] = existing_brief["proof"]
        merged_sources = merged_list(existing.get("sources_json"), payload["sources_json"], ("url", "source_url"))
        merged_limitations = list(payload["limitations_json"] or [])
        if payload["why_now"]:
            merged_limitations = [
                item for item in merged_limitations
                if "не найден публичный специфичный сигнал" not in str(item).lower()
            ]
        cursor.execute(
            """
            UPDATE lead_workstream_research
            SET score = %s,
                qualification_stage = CASE WHEN %s IS NOT NULL THEN %s ELSE qualification_stage END,
                signal_label = CASE WHEN %s IS NOT NULL THEN %s ELSE signal_label END,
                why_now = CASE WHEN %s THEN NULLIF(%s, '') ELSE COALESCE(NULLIF(why_now, ''), NULLIF(%s, '')) END,
                score_breakdown = CASE WHEN %s THEN %s ELSE score_breakdown END,
                signals_json = %s, sources_json = %s,
                contact_evidence_json = %s,
                limitations_json = %s, message_brief_json = %s,
                evidence_json = %s,
                message_readiness_json = CASE
                    WHEN report_hash IS DISTINCT FROM %s THEN %s
                    ELSE message_readiness_json
                END,
                personalization_candidates_json = CASE
                    WHEN report_hash IS DISTINCT FROM %s THEN %s
                    ELSE personalization_candidates_json
                END,
                selected_personalization_id = CASE
                    WHEN report_hash IS DISTINCT FROM %s THEN NULL
                    ELSE selected_personalization_id
                END,
                outreach_decision_json = CASE
                    WHEN report_hash IS DISTINCT FROM %s THEN '{}'::jsonb
                    ELSE outreach_decision_json
                END,
                report_hash = %s, researched_at = NOW()
            WHERE id = %s
            RETURNING *
            """,
            (
                payload["score"], payload["score"], payload["qualification_stage"],
                payload["score"], payload["signal_label"], True, payload["why_now"], payload["why_now"],
                True, Json(payload["score_breakdown"]), Json(payload["signals_json"]), Json(merged_sources),
                Json(payload["contact_evidence_json"]), Json(merged_limitations),
                Json(merged_brief), Json(payload["evidence_json"]),
                payload["report_hash"], Json(payload["message_readiness_json"]),
                payload["report_hash"], Json(payload["personalization_candidates_json"]),
                payload["report_hash"], payload["report_hash"],
                payload["report_hash"], existing.get("id"),
            ),
        )
        return dict(cursor.fetchone())
    research_id = str(uuid.uuid4())
    cursor.execute(
        """
        INSERT INTO lead_workstream_research (
            id, workstream_id, score, qualification_stage, signal_label,
            score_breakdown, why_now, signals_json, sources_json,
            contact_evidence_json, limitations_json, message_brief_json,
            message_readiness_json, evidence_json, personalization_candidates_json,
            report_hash, researched_at, created_at
        ) VALUES (
            %s, %s, %s, %s, %s, %s, NULLIF(%s, ''), %s, %s,
            %s, %s, %s, %s, %s, %s, %s, NOW(), NOW()
        )
        ON CONFLICT (workstream_id, report_hash) DO UPDATE SET
            score = EXCLUDED.score,
            qualification_stage = EXCLUDED.qualification_stage,
            signal_label = EXCLUDED.signal_label,
            score_breakdown = EXCLUDED.score_breakdown,
            why_now = EXCLUDED.why_now,
            signals_json = EXCLUDED.signals_json,
            sources_json = EXCLUDED.sources_json,
            contact_evidence_json = EXCLUDED.contact_evidence_json,
            limitations_json = EXCLUDED.limitations_json,
            message_brief_json = EXCLUDED.message_brief_json,
            evidence_json = EXCLUDED.evidence_json,
            researched_at = NOW()
        RETURNING *
        """,
        (
            research_id, workstream.get("id"), payload["score"], payload["qualification_stage"],
            payload["signal_label"], Json(payload["score_breakdown"]), payload["why_now"],
            Json(payload["signals_json"]), Json(payload["sources_json"]),
            Json(payload["contact_evidence_json"]), Json(payload["limitations_json"]),
            Json(payload["message_brief_json"]), Json(payload["message_readiness_json"]),
            Json(payload["evidence_json"]), Json(payload["personalization_candidates_json"]),
            payload["report_hash"],
        ),
    )
    return dict(cursor.fetchone())


def build_message_brief(
    lead: dict[str, Any],
    workstream: dict[str, Any],
    research: dict[str, Any] | None,
    contact: dict[str, Any] | None,
    sender: dict[str, Any] | None,
    suppressed: bool = False,
) -> tuple[dict[str, Any], dict[str, Any]]:
    workstream_type = str(workstream.get("workstream_type") or "")
    category = str(lead.get("category") or "").strip()
    stored_brief = (research or {}).get("message_brief_json") or {}
    if not isinstance(stored_brief, dict):
        stored_brief = {}
    signal = str(stored_brief.get("signal") or (research or {}).get("why_now") or "").strip()
    sources = (research or {}).get("sources_json") or []
    proof_points = (sender or {}).get("proof_points_json") or []
    verified_cases = (sender or {}).get("verified_cases_json") or []
    sender_context = (
        (sender or {}).get("outreach_context_json")
        if isinstance((sender or {}).get("outreach_context_json"), dict)
        else {}
    )
    competence_status = str(sender_context.get("competence_story_status") or "approved").strip().lower()
    founder_story = (
        str((sender or {}).get("competence_story") or "").strip()
        if competence_status in {"approved", "observed"}
        else ""
    )

    def approved_fact(item: Any) -> str:
        if not isinstance(item, dict):
            return str(item or "").strip()
        status = str(item.get("status") or "approved").strip().lower()
        if status not in {"approved", "observed"}:
            return ""
        return str(
            item.get("fact") or item.get("text") or item.get("summary")
            or item.get("result") or item.get("title") or ""
        ).strip()

    proof = str(stored_brief.get("proof") or "").strip()
    approved_cases = [approved_fact(item) for item in verified_cases]
    approved_points = [approved_fact(item) for item in proof_points]
    approved_cases = [item for item in approved_cases if item]
    approved_points = [item for item in approved_points if item]
    if approved_cases:
        proof = proof or approved_cases[0]
    elif approved_points and not proof:
        proof = approved_points[0]
    elif founder_story and not proof:
        proof = founder_story
    numeric_proof_verified = any(
        bool(item.get("numeric_verified"))
        for item in verified_cases
        if isinstance(item, dict)
    )

    context_segments = sender_context.get("segments") if isinstance(sender_context.get("segments"), list) else []
    context_roles = sender_context.get("recipient_roles") if isinstance(sender_context.get("recipient_roles"), list) else []
    context_ctas = sender_context.get("allowed_ctas") if isinstance(sender_context.get("allowed_ctas"), list) else []
    context_result = str(sender_context.get("product_outcome") or "").strip()
    brief: dict[str, Any] = {
        "segment": str(stored_brief.get("segment") or category or (context_segments[0] if context_segments else "")).strip(),
        "lead_name": str(lead.get("name") or "").strip(),
        "buyer_persona": str(stored_brief.get("buyer_persona") or (contact or {}).get("role_title") or (context_roles[0] if context_roles else "")).strip(),
        "recipient_name": str((contact or {}).get("person_name") or "").strip(),
        "contact_type": (contact or {}).get("contact_type"),
        "kpi": str(stored_brief.get("kpi") or "").strip(),
        "pain": str(stored_brief.get("pain") or "").strip(),
        "pain_strength": str(stored_brief.get("pain_strength") or ("confirmed" if signal else "unknown")),
        "awareness": str(stored_brief.get("awareness") or ("problem_aware" if signal else "unknown")),
        "signal": signal,
        "result": str(stored_brief.get("result") or context_result).strip(),
        "proof": proof,
        "founder_story": founder_story,
        "proof_verified_numeric": numeric_proof_verified,
        "angle": str(stored_brief.get("angle") or "").strip(),
        "cta": str(stored_brief.get("cta") or (context_ctas[0] if context_ctas else "Обсудить короткий безопасный тест?")).strip(),
        "strategy_context": {
            "services": sender_context.get("services") or [],
            "audience": sender_context.get("audience") or "",
            "segments": context_segments,
            "geography": sender_context.get("geography") or "",
            "recipient_roles": context_roles,
            "desired_partner_types": sender_context.get("desired_partner_types") or [],
            "disqualifiers": sender_context.get("disqualifiers") or [],
        },
        "limitations": (research or {}).get("limitations_json") or [],
        "source_urls": [item.get("url") for item in sources if isinstance(item, dict) and item.get("url")],
        "evidence_ids": [
            str(item.get("id"))
            for item in ((research or {}).get("evidence_json") or [])
            if isinstance(item, dict) and item.get("id")
        ],
        "evidence_fresh": all(
            str(item.get("freshness") or "") not in {"stale", "unknown_dated_source"}
            for item in ((research or {}).get("evidence_json") or [])
            if isinstance(item, dict)
        ),
        "suppression_safe": not suppressed,
    }
    crm_context = (
        stored_brief.get("crm_context")
        if isinstance(stored_brief.get("crm_context"), dict)
        else {}
    )
    if crm_context:
        brief["crm_context"] = dict(crm_context)
    missing: list[str] = []
    missing_items: list[dict[str, str]] = []

    def add_missing(code: str, label: str) -> None:
        missing.append(label)
        missing_items.append({"code": code, "label": label})

    # Contact enrichment is sender-mode agnostic.  A business founder profile
    # is mandatory for ``partner_business`` at campaign preview time, but it
    # must not erase valid partnership matching for ``localos_for_partner``.
    # LocalOS sales always uses the platform founder profile, so its gate stays
    # here as an upstream readiness requirement.
    if workstream_type == "localos_sales":
        profile_completeness = evaluate_sender_profile_completeness(
            sender,
            workstream_type=workstream_type,
            business_service_count=workstream.get("business_service_count"),
        )
        if not sender:
            add_missing("sender_profile", "Добавьте факты об отправителе")
        else:
            for item in profile_completeness["missing_items"]:
                add_missing(str(item["code"]), str(item["label"]))
            if not sender.get("confirmed_at") and profile_completeness["ready"]:
                add_missing("sender_confirmation", "Подтвердите заполненный профиль отправителя")
    if not contact:
        add_missing("recipient_contact", "Выберите подходящий контакт")
    if workstream_type == "localos_sales":
        if not brief["segment"]:
            add_missing("lead_segment", "Укажите узкий сегмент компании")
        if not brief["buyer_persona"]:
            add_missing("recipient_role", "Найдите роль получателя")
        if not signal:
            add_missing("timing_signal", "Добавьте публичный сигнал «почему сейчас»")
        if not brief["pain"] and not crm_context.get("not_a_pain"):
            add_missing("confirmed_problem", "Добавьте подтверждённую проблему")
        if not brief["result"]:
            add_missing("first_step_result", "Укажите один конкретный результат первого шага")
        if not proof:
            add_missing("sender_proof", "Добавьте проверенное доказательство или кейс")
    else:
        client_name = str(workstream.get("client_business_name") or "клиент").strip()
        brief.update(
            {
                "buyer_persona": brief["buyer_persona"] or "владелец или менеджер партнёрств",
                "kpi": brief["kpi"] or "полезное предложение для общей локальной аудитории",
                "pain": "",
                "pain_strength": "not_required",
                "result": brief["result"] or f"проверить совместную механику с {client_name} на одном безопасном тесте",
                "angle": brief["angle"] or "совместимость аудитории и услуг",
                "client_business_name": client_name,
            }
        )
        if not category:
            add_missing("partner_category", "Подтвердите категорию потенциального партнёра")
        if workstream.get("service_compatibility_score") is None and not signal:
            add_missing(
                "partner_compatibility",
                "Подтвердите, чем бизнес отправителя и потенциальный партнёр полезны друг другу",
            )
    if suppressed:
        add_missing("suppression", "Получатель находится в stop-list")
    readiness_code = (
        "suppressed" if suppressed else (
            "ready" if not missing else ("needs_contact" if not contact else "needs_evidence")
        )
    )
    readiness = {
        "code": readiness_code,
        "label": (
            "Получатель в stop-list" if suppressed else (
                "Готово к проверке" if not missing else (
                    "Нужен контакт" if not contact else "Нужны факты"
                )
            )
        ),
        "missing": missing,
        "missing_items": missing_items,
    }
    return brief, readiness


def _draft_provider_unavailable_state(
    readiness: dict[str, Any],
    error: Exception,
) -> tuple[dict[str, Any], dict[str, Any]]:
    error_message = str(error)[:1000]
    budget_limited = str(getattr(error, "code", "")) in {"gigachat_budget_exceeded", "deepseek_budget_exceeded"}
    next_step = ("Достигнут лимит AI. Повторите подготовку после обновления лимита; данные партнёра сохранены."
                 if budget_limited else "Повторить подготовку черновика после восстановления провайдера")
    quality = {
        "passed": False,
        "failures": ["Генератор черновика временно недоступен"],
        "provider_error": error_message,
    }
    updated_readiness = {
        **readiness,
        "code": "needs_evidence",
        "label": "Контакт и источник сохранены; черновик не подготовлен",
        "missing": [next_step],
        "missing_items": [{
            "code": "ai_budget_exhausted" if budget_limited else "draft_provider_unavailable",
            "label": next_step,
        }],
    }
    return quality, updated_readiness


def _is_terminal_draft_provider_error(error: Exception) -> bool:
    return bool(
        isinstance(error, PersonalizationGenerationError)
        and not bool(getattr(error, "retryable", True))
        and str(getattr(error, "code", "") or "") in {
            "gigachat_payment_required",
            "gigachat_budget_exceeded",
            "deepseek_budget_exceeded",
            "gigachat_auth_rejected",
            "gigachat_request_rejected",
            "gigachat_invalid_response",
        }
    )


def _clean_sentence(value: Any, limit: int = 220) -> str:
    text = re.sub(r"\s+", " ", str(value or "")).strip(" .")
    if len(text) <= limit:
        return text.rstrip(" ,;:")
    clipped = text[:limit + 1]
    if not clipped[-1].isspace():
        clipped = clipped.rsplit(" ", 1)[0]
    return clipped.rstrip(" ,;:")


def _normalized_message_fragment(value: Any) -> str:
    return " ".join(re.findall(r"[a-zа-яё0-9]+", str(value or "").lower()))


def _substantially_same_fragment(left: Any, right: Any) -> bool:
    left_normalized = _normalized_message_fragment(left)
    right_normalized = _normalized_message_fragment(right)
    if not left_normalized or not right_normalized:
        return False
    if left_normalized in right_normalized or right_normalized in left_normalized:
        return True
    left_tokens = set(left_normalized.split())
    right_tokens = set(right_normalized.split())
    if min(len(left_tokens), len(right_tokens)) < 4:
        return False
    overlap = len(left_tokens.intersection(right_tokens))
    return overlap / min(len(left_tokens), len(right_tokens)) >= 0.8


def _sentence(value: Any) -> str:
    text = str(value or "").strip()
    if not text:
        return ""
    return text if text.endswith((".", "!", "?", "…")) else text + "."


def _compact_approved_excerpt(value: Any, max_words: int) -> str:
    """Shorten a sourced fact without inventing a replacement claim."""

    text = str(value or "").strip()
    words = text.split()
    if not text or len(words) <= max_words:
        return text
    first_sentence = re.split(r"(?<=[.!?…])\s+", text, maxsplit=1)[0].strip()
    if 4 <= len(first_sentence.split()) <= max_words:
        return first_sentence
    first_clause = re.split(r"[:;]", first_sentence, maxsplit=1)[0].strip(" ,;:.")
    if 4 <= len(first_clause.split()) <= max_words:
        return _sentence(first_clause)
    return _sentence(" ".join(words[:max_words]).rstrip(" ,;:."))


def _lowercase_sentence_start(value: str) -> str:
    if value and re.match(r"[А-ЯЁ]", value[0]):
        return value[0].lower() + value[1:]
    return value


def _message_has_duplicate_claims(text: str) -> bool:
    fragments = [
        _normalized_message_fragment(item)
        for item in re.split(r"[.!?…]+", str(text or ""))
    ]
    meaningful = [item for item in fragments if len(item.split()) >= 5]
    return any(
        _substantially_same_fragment(left, right)
        for index, left in enumerate(meaningful)
        for right in meaningful[index + 1:]
    )


def build_first_message(
    lead: dict[str, Any],
    workstream: dict[str, Any],
    brief: dict[str, Any],
    sender: dict[str, Any],
    contact: dict[str, Any],
) -> str:
    recipient_name = _clean_sentence(contact.get("person_name"), 60)
    hello = f"{recipient_name}, здравствуйте!" if recipient_name else "Здравствуйте!"
    sender_name = _clean_sentence(sender.get("display_name"), 80)
    sender_role = _clean_sentence(sender.get("role_title"), 100)
    sender_company = _clean_sentence(sender.get("company_name"), 100)
    sender_identity = sender_role
    if sender_company and sender_company.lower() not in sender_role.lower():
        sender_identity = f"{sender_role} {sender_company}" if sender_role else sender_company
    sender_intro = _sentence(
        f"Я {sender_name}, {sender_identity}" if sender_identity else f"Я {sender_name}"
    )
    company_name = _clean_sentence(lead.get("name"), 120)
    signal = _clean_sentence(brief.get("signal"), 200).replace("?", "")
    result = _clean_sentence(brief.get("result"), 220).replace("?", "")
    founder_story = _clean_sentence(brief.get("founder_story"), 220).replace("?", "")
    if workstream.get("workstream_type") == "client_partnership":
        client_name = _clean_sentence(brief.get("client_business_name"), 120)
        context = signal or f"У {company_name} и {client_name} пересекается локальная аудитория"
        context_line = _sentence(f"Пишу от {client_name}: {context}")
        pain_line = ""
    else:
        context_line = _sentence(
            f"Обратил внимание на {company_name}: {_lowercase_sentence_start(signal)}"
        )
        pain = _clean_sentence(brief.get("pain"), 180).replace("?", "")
        pain_line = (
            _sentence(f"Отдельно стоит проверить: {pain}")
            if pain and not _substantially_same_fragment(pain, signal)
            else ""
        )
    offer = _sentence(f"В качестве первого шага могу подготовить {result}")
    founder_line = _sentence(founder_story) if founder_story else ""
    cta = _clean_sentence(brief.get("cta"), 140).replace("?", "").rstrip(" .") + "?"
    required_parts = [hello, sender_intro, context_line, founder_line, offer]
    # Proof is deliberately saved for the next angle in a multichannel chain.
    # The first touch stays focused on one signal, one founder story and one step.
    optional_parts = [pain_line]
    parts = [part for part in required_parts if part]
    cta_word_count = len(cta.split())
    for part in optional_parts:
        if part and len(" ".join(parts + [part]).split()) + cta_word_count <= 90:
            parts.append(part)
    while len(" ".join(parts).split()) + cta_word_count > 90 and len(parts) > 4:
        parts.pop()
    message = f"{' '.join(parts)} {cta}".strip()
    if len(message.split()) > 90:
        # This is a final safety net for unusually long approved facts. It keeps
        # whole words and makes the truncation explicit instead of cutting a word.
        allowed = max(1, 89 - cta_word_count)
        body_words = " ".join(parts).split()
        message = f"{' '.join(body_words[:allowed]).rstrip(' ,;:.')}… {cta}".strip()
    return message


def evaluate_first_message(text: str, brief: dict[str, Any]) -> dict[str, Any]:
    failures: list[str] = []
    word_count = len(str(text or "").split())
    if word_count > 90:
        failures.append("Письмо длиннее 90 слов")
    if str(text or "").count("?") != 1:
        failures.append("В письме должен быть один простой вопрос")
    if any(pattern.search(str(text or "")) for pattern in UNSUPPORTED_PROMISE_PATTERNS):
        failures.append("Найдено неподтверждённое обещание")
    numeric_claim_text = str(text or "")
    for approved_field in ("lead_name", "signal", "founder_story", "proof", "result"):
        approved_value = str(brief.get(approved_field) or "").strip(" .!?…")
        if approved_value:
            numeric_claim_text = re.sub(
                re.escape(approved_value),
                "",
                numeric_claim_text,
                flags=re.I,
            )
    if (
        re.search(r"\d+(?:[.,]\d+)?\s*%", numeric_claim_text)
        and not bool(brief.get("proof_verified_numeric"))
    ):
        failures.append("Процент не подтверждён доказательством")
    if not str(brief.get("result") or "").strip():
        failures.append("Не указан один конкретный результат")
    message = str(text or "")
    if re.search(r'page title:|public contact/company|main page content:|публичный фрагмент сайта|не является автоматическим подтверждением',message,re.I):
        failures.append("В письмо попало служебное описание источника")
    signal = str(brief.get("signal") or "").strip(" .")
    pain = str(brief.get("pain") or "").strip(" .")
    lead_name = str(brief.get("lead_name") or "").strip()
    founder_story = str(brief.get("founder_story") or "").strip(" .")
    normalized_message = _normalized_message_fragment(message)
    normalized_signal = _normalized_message_fragment(signal)
    normalized_lead = _normalized_message_fragment(lead_name)
    normalized_story = _normalized_message_fragment(founder_story)
    signal_present = bool(normalized_signal and normalized_signal in normalized_message)
    lead_present = bool(normalized_lead and normalized_lead in normalized_message)
    story_present = bool(normalized_story and normalized_story in normalized_message)
    if pain and signal and _substantially_same_fragment(pain, signal):
        normalized_signal = _normalized_message_fragment(signal)
        normalized_message = _normalized_message_fragment(message)
        if normalized_signal and normalized_message.count(normalized_signal) > 1:
            failures.append("Один и тот же факт нельзя повторять как сигнал и проблему")
    if _message_has_duplicate_claims(message):
        failures.append("В письме повторяется один и тот же тезис")
    if len(re.findall(r"(?:Пишу не случайно|Вижу задачу|Из практики):", message, re.I)) >= 2:
        failures.append("Письмо звучит как набор служебных шаблонов")
    checks = {
        "removal": signal_present and lead_present,
        "bridge": signal_present and story_present,
        "fact": bool(brief.get("source_urls") and brief.get("evidence_ids")),
        "freshness": bool(brief.get("evidence_fresh")),
        "specificity": lead_present,
        "proof_integrity": bool(founder_story or brief.get("proof")),
        "channel_fit": word_count <= 90,
        "single_cta": message.count("?") == 1,
        "suppression_safety": bool(brief.get("suppression_safe")),
    }
    score = sum(2 for passed in checks.values() if passed)
    blocking_reasons = []
    if not checks["fact"]:
        blocking_reasons.append("unverified_or_unsourced_fact")
    if not checks["removal"]:
        blocking_reasons.append("decorative_personalization")
    if not checks["suppression_safety"]:
        blocking_reasons.append("recipient_suppressed")
    verdict = "approve" if score >= 15 and not failures and not blocking_reasons else (
        "reject" if blocking_reasons else "revise"
    )
    return {
        "passed": verdict == "approve",
        "verdict": verdict,
        "score": score,
        "max_score": 18,
        "checks": checks,
        "blocking_reasons": blocking_reasons,
        "failures": failures,
        "word_count": word_count,
    }


def _approved_profile_texts(value: Any) -> list[str]:
    items = value if isinstance(value, list) else []
    approved: list[str] = []
    for item in items:
        if isinstance(item, dict):
            if str(item.get("status") or "approved").strip().lower() not in {"approved", "observed"}:
                continue
            text = str(
                item.get("text") or item.get("message") or item.get("example")
                or item.get("fact") or item.get("claim") or ""
            ).strip()
        else:
            text = str(item or "").strip()
        if text:
            approved.append(text)
    return approved


def prepare_first_message(
    lead: dict[str, Any],
    workstream: dict[str, Any],
    brief: dict[str, Any],
    sender: dict[str, Any],
    contact: dict[str, Any],
    personalization_candidate: dict[str, Any] | None,
    *,
    use_ai: bool | None = None,
    generator: Any = None,
    reviewer: Any = None,
) -> tuple[str, dict[str, Any], dict[str, Any]]:
    """Prepare one reviewed draft using the same native AI contract as campaigns."""

    deterministic_message = build_first_message(lead, workstream, brief, sender, contact)
    draft_brief = dict(brief)
    ai_enabled = ai_personalization_enabled() if use_ai is None else bool(use_ai)
    generation: dict[str, Any] = {
        "schema_version": "1.0",
        "status": "disabled",
        "source": "deterministic",
        "prompt_version": None,
        "review_prompt_version": None,
    }
    message = deterministic_message
    semantic_review: dict[str, Any] | None = None
    if ai_enabled:
        candidate = dict(personalization_candidate or {})
        candidate["language"] = str(lead.get("preferred_language") or "ru")
        observed_fact = str(candidate.get("observed_fact") or "").strip()
        if re.search(r"page\s+title\s*:|public\s+contact/company|main\s+page\s+content\s*:", observed_fact, re.I) or re.fullmatch(r"(?:https?://|://|www\.)\S+", observed_fact, re.I):
            raise MessageQualityError(
                "missing_personalization_evidence",
                "В исследовании сохранена служебная строка вместо факта о партнёре. Нужен содержательный факт с сайта; обновите исследование перед подготовкой письма.",
            )
        if not candidate.get("observed_fact") or not (
            candidate.get("source_url") or (brief.get("source_urls") or [None])[0]
        ):
            raise MessageQualityError(
                "missing_personalization_evidence",
                "Нельзя подготовить AI-письмо без выбранного факта и ссылки на источник",
            )
        candidate["source_url"] = candidate.get("source_url") or (brief.get("source_urls") or [None])[0]
        candidate["evidence_ids"] = list(
            candidate.get("evidence_ids")
            or ([candidate.get("evidence_id")] if candidate.get("evidence_id") else brief.get("evidence_ids") or [])
        )
        candidate["evidence_id"] = candidate.get("evidence_id") or (
            candidate["evidence_ids"][0] if candidate["evidence_ids"] else ""
        )
        candidate["founder_story"] = candidate.get("founder_story") or brief.get("founder_story")
        candidate["founder_proof"] = candidate.get("founder_proof") or brief.get("proof")
        candidate["sender"] = candidate.get("sender") or sender.get("display_name")
        candidate["sender_role"] = candidate.get("sender_role") or sender.get("role_title")
        candidate["sender_company"] = candidate.get("sender_company") or sender.get("company_name")
        candidate["next_step"] = candidate.get("next_step") or brief.get("result")
        # The evidence ledger keeps the full source text. The actual first touch
        # uses sentence-safe excerpts so long approved facts cannot turn a valid
        # enrichment job into a terminal quality failure solely on word count.
        candidate["observed_fact"] = _compact_approved_excerpt(
            candidate.get("observed_fact"), 28
        )
        candidate["founder_story"] = _compact_approved_excerpt(
            candidate.get("founder_story"), 22
        )
        candidate["founder_proof"] = _compact_approved_excerpt(
            candidate.get("founder_proof"), 18
        )
        compact_bridge = _compact_approved_excerpt(
            (brief.get("result") if workstream.get("workstream_type") == "client_partnership"
             else candidate.get("relevance_to_offer") or candidate.get("bridge")), 18
        )
        candidate["bridge"] = compact_bridge
        candidate["relevance_to_offer"] = compact_bridge
        candidate["next_step"] = _compact_approved_excerpt(candidate.get("next_step"), 16)

        draft_brief.update({
            "signal": candidate.get("observed_fact"),
            "founder_story": candidate.get("founder_story"),
            "proof": candidate.get("founder_proof") or brief.get("proof"),
            "source_urls": [candidate.get("source_url")],
            "evidence_ids": candidate["evidence_ids"],
            "evidence_fresh": str(candidate.get("freshness") or "") not in {
                "stale", "unknown_dated_source",
            },
            "selected_personalization_id": candidate.get("id"),
        })
        channel = str(contact.get("contact_type") or "manual").strip().lower()
        if channel not in {"telegram", "email", "whatsapp", "max", "vk", "sms", "manual"}:
            channel = "manual"
        generation_angle = (
            "matching_authority"
            if workstream.get("sender_mode") == SENDER_MODE_LOCALOS_FOR_PARTNER
            else "founder_story"
        )
        generation = generate_personalized_sequence(
            motion=str(workstream.get("workstream_type") or ""),
            identity={
                "company_name": str(lead.get("name") or ""),
                "contact_name": str(contact.get("person_name") or ""),
                "contact_role": str(contact.get("role_title") or ""),
            },
            candidate=candidate,
            founder_story={
                "story": candidate.get("founder_story"),
                "proof": candidate.get("founder_proof"),
                "offer": candidate.get("next_step"),
                "forbidden_claims": _approved_profile_texts(sender.get("forbidden_claims_json")),
            },
            sequence=[{
                "sequence_index": 0,
                "channel": channel,
                "angle": generation_angle,
                "day_offset": 0,
                "text": deterministic_message,
                "subject": None,
            }],
            voice_examples=_approved_profile_texts(sender.get("voice_examples_json")),
            business_id=str(workstream.get("client_business_id") or ""),
            user_id=str(sender.get("created_by") or workstream.get("created_by") or ""),
            generator=generator,
            reviewer=reviewer,
        )
        if generation.get("status") != "ready":
            raise PersonalizationGenerationError(
                str(generation.get("error_code") or "ai_generation_failed"),
                str(generation.get("error") or "AI не вернул проверяемый персонализированный текст"),
                retryable=bool(generation.get("retryable", True)),
            )
        touches = generation.get("touches") or []
        reviews = generation.get("semantic_reviews") or []
        if not touches or not reviews:
            raise PersonalizationGenerationError(
                "ai_generation_incomplete",
                "AI не вернул текст и независимую семантическую проверку",
            )
        semantic_review = dict(reviews[0])
        if not semantic_review.get("passed"):
            reason_codes = ", ".join(semantic_review.get("reason_codes") or [])
            raise PersonalizationGenerationError(
                "semantic_review_failed",
                reason_codes or "AI-текст не прошёл независимую семантическую проверку",
            )
        message = str(touches[0].get("text") or "").strip()

    quality = evaluate_first_message(message, draft_brief)
    quality["generation"] = {
        "schema_version": generation.get("schema_version"),
        "status": generation.get("status"),
        "source": generation.get("source"),
        "prompt_version": generation.get("prompt_version"),
        "review_prompt_version": generation.get("review_prompt_version"),
    }
    if semantic_review is not None:
        quality["semantic_review"] = semantic_review
    if not quality.get("passed"):
        raise MessageQualityError(
            "message_quality_failed",
            "; ".join(quality.get("failures") or quality.get("blocking_reasons") or [
                "Текст не прошёл quality gate",
            ]),
        )
    return message, quality, draft_brief


def enqueue_enrichment_job(
    cursor,
    workstream_id: str,
    force: bool = False,
    allow_paid_enrichment: bool = False,
    requested_by_user_id: str = "",
    prepare_draft: bool = True,
    automation_context: dict[str, Any] | None = None,
) -> dict[str, Any]:
    cursor.execute(
        "SELECT pg_advisory_xact_lock(hashtext(%s))",
        (f"lead-enrichment:{workstream_id}",),
    )
    cursor.execute(
        """
        SELECT * FROM lead_enrichment_jobs
        WHERE workstream_id = %s
        ORDER BY created_at DESC
        LIMIT 1
        """,
        (workstream_id,),
    )
    latest = cursor.fetchone()
    actor = str(requested_by_user_id or "").strip()
    if actor and automation_context:
        raise PermissionError("enrichment_request_source_ambiguous")
    if automation_context:
        generation_request = _approved_automation_generation_request(
            cursor,
            workstream_id=workstream_id,
            automation_context=automation_context,
            allow_paid_enrichment=allow_paid_enrichment,
            prepare_draft=prepare_draft,
        )
    elif actor:
        generation_request = {
            "source": "user_request",
            "actor_user_id": actor,
            "prepare_draft": prepare_draft,
            "requested_at": datetime.now(timezone.utc).isoformat(),
            "workstream_id": workstream_id,
        }
    else:
        return {**dict(latest or {}), "reused": True, "skipped": True,
                "reason": "manual_request_required", "workstream_id": workstream_id}
    if latest and str(latest.get("status") if isinstance(latest, dict) else latest[2]) in ACTIVE_JOB_STATUSES:
        payload = dict(latest)
        if allow_paid_enrichment and not bool(payload.get("allow_paid_enrichment")):
            cursor.execute(
                """
                UPDATE lead_enrichment_jobs
                SET allow_paid_enrichment = TRUE, updated_at = NOW()
                WHERE id = %s
                RETURNING *
                """,
                (payload.get("id"),),
            )
            payload = dict(cursor.fetchone())
        payload["reused"] = True
        return payload
    if latest and not force:
        payload = dict(latest)
        payload["reused"] = True
        return payload
    job_id = str(uuid.uuid4())
    cursor.execute(
        """
        INSERT INTO lead_enrichment_jobs (
            id, workstream_id, status, current_phase, attempt_count,
            max_attempts, next_attempt_at, allow_paid_enrichment, result_json, created_at, updated_at
        ) VALUES (%s, %s, 'queued', 'collecting', 0, 2, NOW(), %s, %s, NOW(), NOW())
        RETURNING *
        """,
        (job_id, workstream_id, allow_paid_enrichment,
         Json({"generation_request": generation_request})),
    )
    payload = dict(cursor.fetchone())
    payload["reused"] = False
    return payload


def _approved_automation_generation_request(
    cursor,
    *,
    workstream_id: str,
    automation_context: dict[str, Any],
    allow_paid_enrichment: bool,
    prepare_draft: bool,
) -> dict[str, Any]:
    """Bind contact research to one active, reviewed automation execution.

    An active run alone is not authority. The workstream must already belong to
    the exact continuation job created by the active blueprint version, and the
    reviewed continuation configuration must still have the same hash. Automated
    contact research is public-source-only and cannot prepare a draft or spend on
    a paid enrichment provider.
    """
    required = (
        "business_id",
        "actor_user_id",
        "automation_blueprint_id",
        "automation_blueprint_version_id",
        "automation_run_id",
        "automation_step_id",
        "continuation_job_id",
        "config_hash",
    )
    context = {
        key: str(automation_context.get(key) or "").strip()
        for key in required
    }
    if any(not context[key] for key in required):
        raise PermissionError("approved_automation_context_incomplete")
    if allow_paid_enrichment:
        raise PermissionError("approved_automation_paid_enrichment_forbidden")
    if prepare_draft:
        raise PermissionError("approved_automation_draft_forbidden")

    cursor.execute(
        """
        SELECT ws.id AS workstream_id, ws.lead_id,
               continuation.id AS continuation_job_id,
               continuation.business_id, continuation.user_id,
               continuation.kind AS continuation_kind,
               continuation.status AS continuation_status,
               continuation.payload_json AS continuation_config,
               continuation.result_json AS continuation_state,
               run.id AS automation_run_id,
               run.status AS automation_run_status,
               run.blueprint_id AS automation_blueprint_id,
               run.blueprint_version_id AS automation_blueprint_version_id,
               run.created_by_user_id AS automation_actor_user_id,
               blueprint.status AS automation_blueprint_status,
               blueprint.metadata_json AS automation_blueprint_metadata,
               version.runtime_config_json AS automation_runtime_config,
               version.capability_allowlist_json AS automation_capabilities,
               version.execution_mode AS automation_execution_mode,
               version.trigger AS automation_trigger,
               step.id AS automation_step_id,
               step.status AS automation_step_status,
               step.output_json AS automation_step_output,
               trigger_event.id AS automation_trigger_event_id
        FROM lead_workstreams ws
        JOIN operator_async_jobs continuation
          ON continuation.id = %s
         AND continuation.business_id = ws.client_business_id
        JOIN agent_runs run
          ON run.id = %s
         AND run.business_id = ws.client_business_id
        JOIN agent_blueprints blueprint
          ON blueprint.id = run.blueprint_id
         AND blueprint.business_id = run.business_id
        JOIN agent_blueprint_versions version
          ON version.id = run.blueprint_version_id
         AND version.blueprint_id = blueprint.id
        JOIN agent_run_steps step
          ON step.id = %s
         AND step.run_id = run.id
        JOIN agent_trigger_run_links trigger_link
          ON trigger_link.run_id = run.id
         AND trigger_link.blueprint_id = blueprint.id
         AND trigger_link.blueprint_version_id = version.id
         AND trigger_link.status = 'run_started'
        JOIN agent_trigger_events trigger_event
          ON trigger_event.id = trigger_link.trigger_event_id
         AND trigger_event.business_id = run.business_id
         AND trigger_event.blueprint_id = blueprint.id
         AND trigger_event.blueprint_version_id = version.id
         AND trigger_event.run_id = run.id
         AND trigger_event.source = 'scheduler'
         AND trigger_event.status = 'run_started'
         AND trigger_event.event_type = version.trigger
        WHERE ws.id = %s
        LIMIT 1
        """,
        (
            context["continuation_job_id"],
            context["automation_run_id"],
            context["automation_step_id"],
            workstream_id,
        ),
    )
    binding = dict(cursor.fetchone() or {})
    if not binding:
        raise PermissionError("approved_automation_binding_missing")
    exact_fields = {
        "business_id": "business_id",
        "actor_user_id": "user_id",
        "automation_blueprint_id": "automation_blueprint_id",
        "automation_blueprint_version_id": "automation_blueprint_version_id",
        "automation_run_id": "automation_run_id",
        "automation_step_id": "automation_step_id",
        "continuation_job_id": "continuation_job_id",
    }
    if any(context[source] != str(binding.get(target) or "")
           for source, target in exact_fields.items()):
        raise PermissionError("approved_automation_binding_changed")
    if str(binding.get("automation_actor_user_id") or "") != context["actor_user_id"]:
        raise PermissionError("approved_automation_actor_changed")
    metadata = binding.get("automation_blueprint_metadata") or {}
    capabilities = binding.get("automation_capabilities") or []
    runtime_config = binding.get("automation_runtime_config") or {}
    acquisition = runtime_config.get("riderra_acquisition") or {}
    step_output = binding.get("automation_step_output") or {}
    continuation_state = binding.get("continuation_state") or {}
    if (
        binding.get("continuation_kind") != "outreach_continue"
        or binding.get("continuation_status") not in {"queued", "running"}
        or binding.get("automation_run_status") != "waiting_provider"
        or binding.get("automation_blueprint_status") != "active"
        or str(metadata.get("active_version_id") or "")
            != context["automation_blueprint_version_id"]
        or "outreach.continue" not in capabilities
        or binding.get("automation_execution_mode") != "scheduled"
        or binding.get("automation_trigger") not in {"schedule.daily", "schedule.weekly"}
        or acquisition.get("schema") != "riderra_acquisition_v1"
        or acquisition.get("scenario") not in {
            "supplier_by_city", "buyer_by_criteria",
        }
        or acquisition.get("relationship_role") not in {"supplier", "buyer"}
        or acquisition.get("notification_policy") != "attention_only"
        or acquisition.get("public_sources_only") is not True
        or context["config_hash"] != str(acquisition.get("config_hash") or "")
        or binding.get("automation_step_status") != "waiting_provider"
        or str(step_output.get("job_id") or "") != context["continuation_job_id"]
        or str(continuation_state.get("agent_run_id") or "")
            != context["automation_run_id"]
        or str(continuation_state.get("agent_step_id") or "")
            != context["automation_step_id"]
        or workstream_id not in {
            str(value) for value in continuation_state.get("workstream_ids") or []
        }
        or str(binding.get("lead_id") or "") not in {
            str(value) for value in continuation_state.get("lead_ids") or []
        }
    ):
        raise PermissionError("approved_automation_not_current")

    from services.outreach_continuation import (
        _require_current_actor,
        normalize_config,
    )
    from services.riderra_acquisition_automation import validate_persisted
    reviewed_config = runtime_config.get("outreach_config")
    normalized_config = normalize_config(reviewed_config)
    if normalized_config != reviewed_config:
        raise PermissionError("approved_automation_config_not_reviewed")
    if normalized_config != (binding.get("continuation_config") or {}):
        raise PermissionError("approved_automation_config_changed")
    validated_acquisition = validate_persisted(
        acquisition,
        normalized_config,
        business_id=context["business_id"],
    )
    if validated_acquisition["config_hash"] != context["config_hash"]:
        raise PermissionError("approved_automation_config_hash_changed")
    _require_current_actor(
        cursor,
        {
            "id": context["continuation_job_id"],
            "business_id": context["business_id"],
            "user_id": context["actor_user_id"],
            "result_json": continuation_state,
        },
    )
    return {
        "source": "approved_automation",
        "actor_user_id": context["actor_user_id"],
        "prepare_draft": False,
        "requested_at": datetime.now(timezone.utc).isoformat(),
        "workstream_id": workstream_id,
        "acquisition_type": validated_acquisition["scenario"],
        "relationship_role": acquisition["relationship_role"],
        **context,
    }



def sync_parsed_lead_contacts(cursor, lead: dict[str, Any]) -> dict[str, int]:
    lead_id = str(lead.get("id") or "").strip()
    if not lead_id:
        return {"contacts_saved": 0, "jobs_queued": 0}
    contacts = exclude_public_channel_contacts(cursor, lead_id, legacy_contact_candidates(lead))
    contacts_saved = upsert_contact_points(cursor, lead_id, contacts)
    return {"contacts_saved": contacts_saved, "jobs_queued": 0}


def claim_next_enrichment_job(cursor, *, reviewed_sources_only: bool = False) -> dict[str, Any] | None:
    cursor.execute(
        """
        SELECT job.id
        FROM lead_enrichment_jobs job
        WHERE job.status IN ('queued', 'retry_wait')
          AND job.next_attempt_at <= NOW()
          AND (
            (
              job.result_json->'generation_request'->>'source' = 'user_request'
              AND COALESCE(job.result_json->'generation_request'->>'actor_user_id','') <> ''
            )
            OR (
              job.result_json->'generation_request'->>'source' = 'approved_automation'
              AND COALESCE(job.result_json->'generation_request'->>'actor_user_id','') <> ''
              AND COALESCE(job.result_json->'generation_request'->>'prepare_draft','') = 'false'
              AND EXISTS (
                SELECT 1
                FROM lead_workstreams ws
                JOIN operator_async_jobs continuation
                  ON continuation.id = job.result_json->'generation_request'->>'continuation_job_id'
                 AND continuation.business_id = ws.client_business_id
                 AND continuation.kind = 'outreach_continue'
                 AND continuation.status IN ('queued', 'running')
                JOIN agent_runs run
                  ON run.id = job.result_json->'generation_request'->>'automation_run_id'
                 AND run.business_id = ws.client_business_id
                 AND run.status = 'waiting_provider'
                 AND run.created_by_user_id = job.result_json->'generation_request'->>'actor_user_id'
                JOIN agent_blueprints blueprint
                  ON blueprint.id = run.blueprint_id
                 AND blueprint.business_id = run.business_id
                 AND blueprint.id = job.result_json->'generation_request'->>'automation_blueprint_id'
                 AND blueprint.status = 'active'
                 AND blueprint.metadata_json->>'active_version_id' = run.blueprint_version_id
                JOIN agent_blueprint_versions version
                  ON version.id = run.blueprint_version_id
                 AND version.blueprint_id = blueprint.id
                 AND version.id = job.result_json->'generation_request'->>'automation_blueprint_version_id'
                 AND version.execution_mode = 'scheduled'
                 AND version.trigger IN ('schedule.daily', 'schedule.weekly')
                 AND jsonb_exists(version.capability_allowlist_json, 'outreach.continue')
                 AND version.runtime_config_json->'riderra_acquisition'->>'schema' = 'riderra_acquisition_v1'
                 AND version.runtime_config_json->'riderra_acquisition'->>'scenario'
                       IN ('supplier_by_city', 'buyer_by_criteria')
                 AND version.runtime_config_json->'riderra_acquisition'->>'relationship_role'
                       = CASE version.runtime_config_json->'riderra_acquisition'->>'scenario'
                           WHEN 'supplier_by_city' THEN 'supplier'
                           WHEN 'buyer_by_criteria' THEN 'buyer'
                         END
                 AND version.runtime_config_json->'riderra_acquisition'->>'notification_policy'
                       = 'attention_only'
                 AND version.runtime_config_json->'riderra_acquisition'->>'public_sources_only'
                       = 'true'
                 AND version.runtime_config_json->'riderra_acquisition'->'exclude_companies'
                       @> '["Scandi Travel"]'::jsonb
                 AND version.runtime_config_json->'riderra_acquisition'->>'config_hash'
                       = job.result_json->'generation_request'->>'config_hash'
                JOIN agent_run_steps step
                  ON step.id = job.result_json->'generation_request'->>'automation_step_id'
                 AND step.run_id = run.id
                 AND step.status = 'waiting_provider'
                 AND step.output_json->>'job_id' = continuation.id
                JOIN agent_trigger_run_links trigger_link
                  ON trigger_link.run_id = run.id
                 AND trigger_link.blueprint_id = blueprint.id
                 AND trigger_link.blueprint_version_id = version.id
                 AND trigger_link.status = 'run_started'
                JOIN agent_trigger_events trigger_event
                  ON trigger_event.id = trigger_link.trigger_event_id
                 AND trigger_event.business_id = run.business_id
                 AND trigger_event.blueprint_id = blueprint.id
                 AND trigger_event.blueprint_version_id = version.id
                 AND trigger_event.run_id = run.id
                 AND trigger_event.source = 'scheduler'
                 AND trigger_event.status = 'run_started'
                 AND trigger_event.event_type = version.trigger
                WHERE ws.id = job.workstream_id
                  AND ws.client_business_id = job.result_json->'generation_request'->>'business_id'
                  AND continuation.user_id = job.result_json->'generation_request'->>'actor_user_id'
                  AND continuation.result_json->>'agent_run_id' = run.id
                  AND continuation.result_json->>'agent_step_id' = step.id
                  AND jsonb_exists(
                        continuation.result_json->'workstream_ids',
                        ws.id::text
                      )
                  AND jsonb_exists(
                        continuation.result_json->'lead_ids',
                        ws.lead_id::text
                      )
              )
            )
          )
          AND (NOT %s OR EXISTS (
              SELECT 1 FROM operator_async_jobs parent
              WHERE parent.kind='outreach_continue' AND parent.status IN ('queued','running')
                AND (parent.result_json->'source_research_job_ids' @> jsonb_build_array(job.id::text)
                     OR (parent.payload_json->'source_urls' IS NULL
                         AND parent.result_json->'workstream_ids' @> jsonb_build_array(job.workstream_id::text)
                         AND job.created_at>=parent.created_at))))
          AND NOT EXISTS (
              SELECT 1 FROM operator_async_jobs parent
              WHERE parent.kind='outreach_continue'
                AND parent.result_json->'source_research_job_ids' @> jsonb_build_array(job.id::text)
                AND parent.status NOT IN ('queued','running'))
        ORDER BY CASE WHEN EXISTS (
              SELECT 1 FROM operator_async_jobs parent
              WHERE parent.kind='outreach_continue' AND parent.status IN ('queued','running')
                AND parent.result_json->'source_research_job_ids' @> jsonb_build_array(job.id::text))
              THEN 0 ELSE 1 END,
                 CASE WHEN job.status = 'retry_wait' THEN 0 ELSE 1 END,
                 job.next_attempt_at ASC, job.created_at ASC
        FOR UPDATE SKIP LOCKED
        LIMIT 1
        """, (reviewed_sources_only,)
    )
    row = cursor.fetchone()
    if not row:
        return None
    job_id = row.get("id") if isinstance(row, dict) else row[0]
    cursor.execute(
        """
        UPDATE lead_enrichment_jobs
        SET status = 'collecting', current_phase = 'collecting',
            started_at = COALESCE(started_at, NOW()), attempt_count = attempt_count + 1,
            error_code = NULL, error_message = NULL, updated_at = NOW()
        WHERE id = %s
        RETURNING *
        """,
        (job_id,),
    )
    return dict(cursor.fetchone())


def recover_interrupted_enrichment_jobs(cursor, *, minimum_age_seconds: int = 30) -> list[str]:
    """Return jobs abandoned by a stopped worker to the retry queue."""
    minimum_age = max(1, int(minimum_age_seconds))
    cursor.execute(
        """
        UPDATE lead_enrichment_jobs
        SET status = 'retry_wait',
            current_phase = 'collecting',
            next_attempt_at = NOW(),
            error_code = 'worker_interrupted',
            error_message = 'Worker stopped before enrichment completed',
            updated_at = NOW()
        WHERE status IN ('collecting', 'verifying', 'researching', 'drafting')
          AND updated_at <= NOW() - (%s * INTERVAL '1 second')
        RETURNING id
        """,
        (minimum_age,),
    )
    return [
        str(row.get("id") if isinstance(row, dict) else row[0])
        for row in cursor.fetchall() or []
    ]


def _hunter_contacts(
    cursor,
    lead: dict[str, Any],
    workstream: dict[str, Any],
    allow_paid_enrichment: bool,
) -> tuple[list[dict[str, Any]], int]:
    enabled = str(os.getenv("PROSPECTING_HUNTER_ENABLED") or "").strip().lower() in {"1", "true", "yes", "on"}
    api_key = str(os.getenv("HUNTER_API_KEY") or "").strip()
    qualification_states = {
        str(workstream.get("status") or ""),
        str(workstream.get("pipeline_status") or ""),
        str(workstream.get("legacy_lead_status") or ""),
    }
    if not allow_paid_enrichment or not enabled or not api_key or not qualification_states.intersection({"qualified", "selected_for_outreach", "converted"}):
        return [], 0
    website = normalize_contact_value(
        "website",
        None if _lead_website_identity_mismatched(lead) else lead.get("website"),
    )
    domain = urlparse(website).netloc.lower().removeprefix("www.") if website else ""
    if not domain:
        return [], 0
    limit = max(1, min(int(os.getenv("PROSPECTING_HUNTER_CANDIDATE_LIMIT", "3")), 10))
    daily_budget = max(0, int(os.getenv("PROSPECTING_HUNTER_DAILY_REQUEST_LIMIT", "20")))
    cursor.execute("SELECT pg_advisory_xact_lock(hashtext('prospecting-hunter-daily-budget'))")
    cursor.execute(
        """
        SELECT COALESCE(SUM(hunter_requests_used), 0)::INT AS used
        FROM lead_enrichment_jobs
        WHERE created_at >= CURRENT_DATE
        """
    )
    budget_row = cursor.fetchone()
    used_today = int((budget_row.get("used") if isinstance(budget_row, dict) else budget_row[0]) or 0)
    remaining = max(0, daily_budget - used_today)
    if remaining < 1:
        return [], 0
    if remaining > 1:
        limit = min(limit, remaining - 1)
    response = requests.get(
        "https://api.hunter.io/v2/domain-search",
        params={"domain": domain, "limit": limit, "api_key": api_key},
        timeout=12,
    )
    response.raise_for_status()
    requests_used = 1
    contacts: list[dict[str, Any]] = []
    for item in ((response.json().get("data") or {}).get("emails") or [])[:limit]:
        email = str(item.get("value") or "").strip()
        normalized = normalize_contact_value("email", email)
        if not normalized:
            continue
        person_name = " ".join(part for part in (item.get("first_name"), item.get("last_name")) if part).strip()
        verifier_status = "unknown"
        if requests_used < remaining:
            verify_response = requests.get(
                "https://api.hunter.io/v2/email-verifier",
                params={"email": email, "api_key": api_key},
                timeout=12,
            )
            verify_response.raise_for_status()
            requests_used += 1
            verifier_payload = verify_response.json().get("data") or {}
            raw_status = str(verifier_payload.get("status") or "unknown").lower()
            verifier_status = {
                "valid": "verified",
                "accept_all": "accept_all",
                "invalid": "invalid",
            }.get(raw_status, "unknown")
        contacts.append(
            {
                "contact_type": "email",
                "value": email,
                "normalized_value": normalized,
                "owner_type": "person" if person_name else "company",
                "person_name": person_name,
                "role_title": str(item.get("position") or "").strip(),
                "source_url": str(item.get("sources", [{}])[0].get("uri") if item.get("sources") else "") or None,
                "source_type": "hunter_public_sources",
                "provider": "hunter",
                "confidence": max(0.0, min(float(item.get("confidence") or 0) / 100.0, 1.0)),
                "verification_status": verifier_status,
                "metadata": {
                    "hunter_sources": item.get("sources") or [],
                    "hunter_confidence": item.get("confidence"),
                },
            }
        )
    return contacts, requests_used


def _sync_legacy_best_contact(cursor, lead_id: str) -> None:
    mapping = {
        "phone": "phone",
        "email": "email",
        "telegram": "telegram_url",
        "whatsapp": "whatsapp_url",
    }
    updates: dict[str, str] = {}
    for contact_type, column in mapping.items():
        cursor.execute(
            """
            SELECT value FROM lead_contact_points
            WHERE lead_id = %s AND contact_type = %s AND verification_status <> 'invalid'
              AND (contact_type <> 'email' OR LOWER(SPLIT_PART(value,'@',1)) !~ '(^|[._+-])(jur|yur|legal|privacy|dpo|abuse|noreply|no-reply|unsubscribe)([._+-]|$)')
            ORDER BY
              CASE verification_status WHEN 'verified' THEN 0 WHEN 'confirmed_source' THEN 1 ELSE 2 END,
              confidence DESC, updated_at DESC
            LIMIT 1
            """,
            (lead_id, contact_type),
        )
        row = cursor.fetchone()
        if row:
            updates[column] = str(row.get("value") if isinstance(row, dict) else row[0])
    if not updates:
        return
    assignments = ", ".join(f"{column} = %s" for column in updates)
    cursor.execute(
        f"UPDATE prospectingleads SET {assignments}, updated_at = NOW() WHERE id = %s",
        tuple(updates.values()) + (lead_id,),
    )


def _manual_preparation(function):
    from functools import wraps
    from services.ai_spend_budget import request_scope

    @wraps(function)
    def execute(cursor, job):
        authorization = (job.get('result_json') or {}).get('generation_request') or {}
        actor = str(authorization.get('actor_user_id') or '').strip()
        workstream_id = str(job.get('workstream_id') or '')
        source = authorization.get('source')
        if (not actor or authorization.get('workstream_id') != workstream_id):
            raise PersonalizationGenerationError('manual_request_required',
                'Переподготовка обращений разрешена только по вашей команде.', retryable=False)
        if source == 'approved_automation':
            try:
                _approved_automation_generation_request(
                    cursor,
                    workstream_id=workstream_id,
                    automation_context=authorization,
                    allow_paid_enrichment=bool(job.get('allow_paid_enrichment')),
                    prepare_draft=authorization.get('prepare_draft') is not False,
                )
            except (PermissionError, ValueError) as error:
                raise PersonalizationGenerationError(
                    'approved_automation_changed',
                    str(error),
                    retryable=False,
                ) from error
        elif source != 'user_request':
            raise PersonalizationGenerationError('manual_request_required',
                'Переподготовка обращений разрешена только по вашей команде.', retryable=False)
        with request_scope(operation_id=str(job['id']), user_id=actor,
                           task_key='outreach_personalization'):
            return function(cursor, job)
    return execute


@_manual_preparation
def process_enrichment_job(cursor, job: dict[str, Any]) -> dict[str, Any]:
    cursor.execute(
        """
        SELECT ws.*, client.name AS client_business_name,
               lead.name, lead.category, lead.city, lead.address, lead.phone, lead.email,
               lead.telegram_url, lead.whatsapp_url, lead.website, lead.source_url,
               lead.messenger_links_json, lead.pipeline_status, lead.rating,
               lead.reviews_count, lead.reviews_json, lead.services_json,
               lead.description, lead.raw_payload_json, lead.enrich_payload_json, lead.search_payload_json, lead.preferred_language,
               EXISTS(SELECT 1 FROM operator_async_jobs continuation_job
                      WHERE continuation_job.kind='outreach_continue'
                        AND continuation_job.business_id=ws.client_business_id
                        AND continuation_job.result_json->'lead_ids' @> jsonb_build_array(lead.id)) AS continuation_managed,
               lead.status AS legacy_lead_status
        FROM lead_workstreams ws
        JOIN prospectingleads lead ON lead.id = ws.lead_id
        LEFT JOIN businesses client ON client.id = ws.client_business_id
        WHERE ws.id = %s
        """,
        (job.get("workstream_id"),),
    )
    row = cursor.fetchone()
    if not row:
        raise LookupError("Lead workstream not found")
    combined = dict(row)
    lead = {
        key: combined.get(key)
        for key in (
            "lead_id", "name", "category", "city", "address", "phone", "email",
            "telegram_url", "whatsapp_url", "website", "source_url", "messenger_links_json",
            "rating", "reviews_count", "reviews_json", "services_json", "description",
            "raw_payload_json", "enrich_payload_json", "search_payload_json", "preferred_language",
        )
    }
    lead["id"] = combined.get("lead_id")
    workstream = dict(combined)
    workstream["sender_mode"] = _resolve_sender_mode(cursor, workstream)
    if workstream.get("workstream_type") == "client_partnership":
        cursor.execute(
            """
            SELECT COUNT(*) AS service_count
            FROM userservices
            WHERE business_id = %s AND COALESCE(is_active, TRUE) = TRUE
            """,
            (workstream.get("client_business_id"),),
        )
        service_row = cursor.fetchone()
        workstream["business_service_count"] = int(
            (service_row.get("service_count") if isinstance(service_row, dict) else service_row[0]) or 0
        )
        workstream["represented_business_name"] = workstream.get("client_business_name")

    cursor.execute("UPDATE lead_enrichment_jobs SET status = 'collecting', current_phase = 'collecting', updated_at = NOW() WHERE id = %s", (job.get("id"),))
    contacts = legacy_contact_candidates(lead)
    eligible_website = None if _lead_website_identity_mismatched(lead) else lead.get("website")
    from services import openclaw_website_research
    if workstream.get("workstream_type") == "client_partnership" and eligible_website and openclaw_website_research.enabled():
        cursor.execute("""SELECT payload_json FROM operator_async_jobs WHERE kind='outreach_continue' AND business_id=%s
            AND ((payload_json->'source_urls' IS NOT NULL AND result_json->'source_research_job_ids' @> jsonb_build_array(%s::text))
                 OR (payload_json->'source_urls' IS NULL AND result_json->'lead_ids' @> jsonb_build_array(%s::text)))
            ORDER BY (payload_json->'source_urls' IS NOT NULL) DESC, created_at DESC LIMIT 1""",
                       (workstream.get("client_business_id"), str(job["id"]), str(lead["id"])))
        task_row = cursor.fetchone()
        config = (dict(task_row).get("payload_json") or {}) if task_row else {}
        # Reusing a company must retain the exact reviewed starting page.
        from urllib.parse import urlsplit
        reviewed_urls = [url for url in config.get("source_urls", [])
                         if openclaw_website_research.same_website(url, str(eligible_website))]
        research_url = reviewed_urls[0] if reviewed_urls else str(eligible_website)
        # Re-read known public sources within the same five-page allowance.
        # Reading-mode extraction can omit navigation, not the stored source URLs.
        known_sources = list(dict.fromkeys(reviewed_urls[1:]))
        cursor.execute("""SELECT source_url FROM lead_contact_points WHERE lead_id=%s
            AND verification_status IN ('verified','confirmed_source')
            AND (stale_after IS NULL OR stale_after>NOW()) AND source_url IS NOT NULL""", (lead["id"],))
        for contact_source in cursor.fetchall():
            source = str(contact_source.get("source_url") or "").split('#', 1)[0]
            if source and source != research_url and openclaw_website_research.same_website(source, research_url) and source not in known_sources:
                known_sources.append(source)
        cursor.execute("""SELECT signals_json, evidence_json FROM lead_workstream_research
            WHERE workstream_id=%s ORDER BY researched_at DESC LIMIT 5""", (workstream["id"],))
        for prior_research in cursor.fetchall():
            for field in ("signals_json", "evidence_json"):
                for evidence in prior_research.get(field) or []:
                    if not isinstance(evidence, dict):
                        continue
                    source = str(evidence.get("source_url") or "").split('#', 1)[0]
                    if source and source != research_url and openclaw_website_research.same_website(source, research_url) and source not in known_sources:
                        known_sources.append(source)
        website_research = openclaw_website_research.research_website(
            business_id=str(workstream["client_business_id"]), job_id=str(job["id"]),
            url=research_url, requirements=config.get("requirements") or [], known_source_urls=known_sources[:4])
        website_contacts = []
        for page in website_research["pages"]:
            # Readable text is escaped before reuse of the existing contact parser.
            from html import escape
            website_contacts.extend(extract_contacts_from_html(escape(str(page.get("content_text") or "")), page["final_url"]))
        website_crm_observations = []
        warnings = [str(gap.get("reason") or "read_failed") for gap in website_research.get("gaps", [])]
        lead["openclaw_website_research"] = website_research
        cursor.execute("UPDATE prospectingleads SET enrich_payload_json=COALESCE(enrich_payload_json,'{}'::jsonb) || %s::jsonb WHERE id=%s",
                       (Json({"openclaw_website_research": website_research}), lead["id"]))
    else:
        website_contacts, website_crm_observations, warnings = collect_public_website_intelligence(eligible_website)
    lead["public_crm_observations"] = website_crm_observations
    contacts.extend(website_contacts)
    contacts = exclude_public_channel_contacts(cursor, str(lead["id"]), contacts)
    upsert_contact_points(cursor, str(lead["id"]), contacts)

    cursor.execute("UPDATE lead_enrichment_jobs SET status = 'verifying', current_phase = 'verifying', updated_at = NOW() WHERE id = %s", (job.get("id"),))
    verify_contact_points(cursor, str(lead["id"]), eligible_website)
    best_contact = _select_best_contact(cursor, workstream)
    hunter_used = 0
    if not best_contact or best_contact.get("owner_type") != "person" or best_contact.get("verification_status") not in VERIFIED_STATUSES:
        hunter_contacts, hunter_used = _hunter_contacts(
            cursor,
            lead,
            workstream,
            bool(job.get("allow_paid_enrichment")) and not bool(lead.get("openclaw_website_research")),
        )
        upsert_contact_points(cursor, str(lead["id"]), hunter_contacts)
        best_contact = _select_best_contact(cursor, workstream)
    if best_contact and not workstream.get("selected_contact_point_id"):
        cursor.execute(
            """
            UPDATE lead_workstreams
            SET selected_contact_point_id = %s, updated_at = NOW()
            WHERE id = %s AND selected_contact_point_id IS NULL
            """,
            (best_contact.get("id"), workstream.get("id")),
        )
        workstream["selected_contact_point_id"] = best_contact.get("id")
    _sync_legacy_best_contact(cursor, str(lead["id"]))

    cursor.execute("UPDATE lead_enrichment_jobs SET status = 'researching', current_phase = 'researching', updated_at = NOW() WHERE id = %s", (job.get("id"),))
    research = upsert_native_research(cursor, lead, workstream)
    authorization = (job.get('result_json') or {}).get('generation_request') or {}
    if authorization.get('prepare_draft') is not True:
        # A contact lookup cannot create or replace an outreach draft.
        result = {'lead_id': str(lead['id']), 'workstream_id': str(workstream['id']),
                  'contacts_collected': len(contacts), 'mode': 'contact_research',
                  'draft_prepared': False, 'external_dispatch_performed': False}
        cursor.execute("""UPDATE lead_enrichment_jobs SET status='ready',current_phase='ready',
            completed_at=NOW(),result_json=COALESCE(result_json,'{}'::jsonb) || %s,
            updated_at=NOW() WHERE id=%s RETURNING *""", (Json(result),job['id']))
        return dict(cursor.fetchone())
    sender = (
        _load_platform_sender_profile(cursor)
        if workstream.get("sender_mode") in {
            SENDER_MODE_LOCALOS,
            SENDER_MODE_LOCALOS_FOR_PARTNER,
        }
        else _load_sender_profile(cursor, workstream)
    )
    scope_type = (
        "platform"
        if workstream.get("sender_mode") in {
            SENDER_MODE_LOCALOS,
            SENDER_MODE_LOCALOS_FOR_PARTNER,
        }
        else "business"
    )
    suppression_business_id = None if scope_type == "platform" else workstream.get("client_business_id")
    cursor.execute(
        """
        SELECT reason_code
        FROM outreach_suppressions
        WHERE (expires_at IS NULL OR expires_at > NOW())
          AND lead_id = %s
          AND (
              scope_type = 'platform_safety'
              OR (scope_type = %s AND COALESCE(business_id, '') = COALESCE(%s, ''))
          )
        LIMIT 1
        """,
        (lead.get("id"), scope_type, suppression_business_id),
    )
    suppression_row = cursor.fetchone()
    suppressed = bool(suppression_row)
    brief, readiness = build_message_brief(
        lead, workstream, research, best_contact, sender, suppressed=suppressed,
    )
    brief = json_safe(brief)
    readiness = json_safe(readiness)
    personalization_context = {
        **workstream,
        "lead_name": lead.get("name"),
        "rating": lead.get("rating"),
        "reviews_count": lead.get("reviews_count"),
        "website": lead.get("website"),
        "source_url": lead.get("source_url"),
        "research": research,
        "sender_profile": sender or {},
    }
    evidence = json_safe(build_evidence_ledger(personalization_context))
    selected_offer = None
    selected_trust = None
    if workstream.get("workstream_type") == "client_partnership":
        selected_offer = {
            "id": "partnership-safe-test",
            "text": brief.get("result"),
            "cta": brief.get("cta"),
            "source": "partnership_matching",
        }
        selected_trust = {
            "strategy": "matching_authority",
            "statement": "LocalOS сопоставил публичные услуги, аудиторию и географию компаний.",
            "source": "partnership_matching",
        }
    personalization_candidates = json_safe(
        build_personalization_candidates(
            personalization_context,
            evidence,
            selected_offer=selected_offer,
            selected_trust=selected_trust,
        )
    )
    if research:
        cursor.execute(
            """
            UPDATE lead_workstream_research
            SET message_brief_json = %s, message_readiness_json = %s,
                evidence_json = %s, personalization_candidates_json = %s,
                selected_personalization_id = %s
            WHERE id = %s
            """,
            (
                Json(brief), Json(readiness), Json(evidence), Json(personalization_candidates),
                personalization_candidates[0]["id"] if personalization_candidates else None,
                research.get("id"),
            ),
        )

    cursor.execute("UPDATE lead_enrichment_jobs SET status = 'drafting', current_phase = 'drafting', message_brief_json = %s, readiness_json = %s, updated_at = NOW() WHERE id = %s", (Json(brief), Json(readiness), job.get("id")))
    draft_id = None
    draft_brief = brief
    quality: dict[str, Any] = {"passed": False, "failures": readiness.get("missing") or []}
    if workstream.get("continuation_managed") or (lead.get("search_payload_json") or {}).get("continuation_id"):
        # This lane only collects sources and contacts. Its owning continuation
        # creates the canonical campaign with the reviewed offer afterwards.
        readiness = {**readiness, "code": "needs_evidence", "missing": ["continuation_campaign_preparation"]}
    if readiness.get("code") == "ready" and sender and best_contact:
        selected_candidate = personalization_candidates[0] if personalization_candidates else None
        try:
            message, quality, draft_brief = prepare_first_message(
                lead,
                workstream,
                brief,
                sender,
                best_contact,
                selected_candidate,
            )
        except (GigaChatProviderError, PersonalizationGenerationError) as error:
            if isinstance(error, PersonalizationGenerationError) and not _is_terminal_draft_provider_error(error):
                raise
            quality, readiness = _draft_provider_unavailable_state(readiness, error)
            message = ""
        if quality.get("passed"):
            draft_hash = hashlib.sha256(
                json.dumps(
                    {"workstream_id": str(workstream.get("id")), "brief": brief, "contact_id": str(best_contact.get("id"))},
                    ensure_ascii=False,
                    sort_keys=True,
                    default=str,
                ).encode("utf-8")
            ).hexdigest()[:24]
            draft_id = f"contact-intel-{draft_hash}"
            cursor.execute(
                """
                INSERT INTO outreachmessagedrafts (
                    id, lead_id, workstream_id, channel, angle_type, tone, status,
                    generated_text, created_by, research_id, contact_point_id,
                    sender_profile_id, enrichment_job_id, message_brief_json,
                    quality_gate_json, include_room_link, created_at, updated_at
                ) VALUES (
                    %s, %s, %s, %s, 'evidence_based', 'human', 'generated',
                    %s, 'contact_intelligence', %s, %s, %s, %s, %s, %s, FALSE, NOW(), NOW()
                )
                ON CONFLICT (id) DO UPDATE SET
                    generated_text = EXCLUDED.generated_text,
                    research_id = EXCLUDED.research_id,
                    contact_point_id = EXCLUDED.contact_point_id,
                    sender_profile_id = EXCLUDED.sender_profile_id,
                    enrichment_job_id = EXCLUDED.enrichment_job_id,
                    message_brief_json = EXCLUDED.message_brief_json,
                    quality_gate_json = EXCLUDED.quality_gate_json,
                    updated_at = NOW()
                """,
                (
                    draft_id, lead.get("id"), workstream.get("id"), best_contact.get("contact_type"),
                    message, (research or {}).get("id"), best_contact.get("id"), sender.get("id"),
                    job.get("id"), Json(draft_brief), Json(quality),
                ),
            )
    if readiness.get("code") == "ready" and not quality.get("passed"):
        raise MessageQualityError(
            "message_not_prepared",
            "Фактов достаточно, но проверяемый персонализированный текст не подготовлен",
        )
    final_status = "ready" if quality.get("passed") else str(readiness.get("code") or "needs_evidence")
    if final_status not in {"ready", "needs_contact", "needs_evidence", "suppressed"}:
        final_status = "needs_evidence"
    result = {
        "lead_id": str(lead.get("id")),
        "workstream_id": str(workstream.get("id")),
        "workstream_type": workstream.get("workstream_type"),
        "client_business_id": workstream.get("client_business_id"),
        "selected_channel": workstream.get("selected_channel") or (best_contact or {}).get("contact_type") or "manual",
        "actor_id": str((sender or {}).get("created_by") or workstream.get("created_by") or ""),
        "contacts_collected": len(contacts),
        "selected_contact_point_id": str(best_contact.get("id")) if best_contact else None,
        "draft_id": draft_id,
        "warnings": warnings,
    }
    cursor.execute(
        """
        UPDATE lead_enrichment_jobs
        SET status = %s, current_phase = %s, completed_at = NOW(),
            hunter_requests_used = hunter_requests_used + %s,
            message_brief_json = %s, readiness_json = %s,
            result_json = COALESCE(result_json, '{}'::jsonb) || %s,
            updated_at = NOW()
        WHERE id = %s
        RETURNING *
        """,
        (final_status, final_status, hunter_used, Json(brief), Json(readiness), Json(result), job.get("id")),
    )
    updated_job = dict(cursor.fetchone())
    lifecycle_status = "ready_for_draft" if final_status == "ready" else final_status
    cursor.execute(
        """
        UPDATE lead_workstreams
        SET lifecycle_status = %s,
            status_reason = %s,
            next_step = %s,
            state_changed_at = NOW(),
            updated_at = NOW()
        WHERE id = %s
        """,
        (
            lifecycle_status,
            None if final_status == "ready" else ", ".join(readiness.get("missing") or []),
            "Проверить персонализированную цепочку" if final_status == "ready" else (
                "Не писать: получатель в stop-list" if final_status == "suppressed" else (
                    "Найти контакт получателя" if final_status == "needs_contact" else "Добавить подтверждённые факты"
                )
            ),
            workstream.get("id"),
        ),
    )
    return updated_job


def provider_error_is_retryable(error: Exception) -> bool:
    response = error.response if isinstance(error, requests.HTTPError) else None
    status_code = int(response.status_code or 0) if response is not None else 0
    return bool(getattr(error, "retryable", False)) or isinstance(
        error, (requests.Timeout, requests.ConnectionError)
    ) or status_code in {408, 425, 429, 500, 502, 503, 504}


def fail_enrichment_job(cursor, job: dict[str, Any], error: Exception) -> dict[str, Any]:
    attempt_count = int(job.get("attempt_count") or 0)
    max_attempts = int(job.get("max_attempts") or 2)
    retryable = provider_error_is_retryable(error)
    quality_rejection = isinstance(error, MessageQualityError)
    status = (
        "needs_evidence"
        if quality_rejection
        else "retry_wait" if retryable and attempt_count < max_attempts else "failed"
    )
    error_code = str(getattr(error, "code", "") or error.__class__.__name__)
    error_message = str(error)[:1000]
    cursor.execute(
        """
        UPDATE lead_enrichment_jobs
        SET status = %s, current_phase = %s,
            next_attempt_at = CASE WHEN %s = 'retry_wait' THEN NOW() + INTERVAL '10 minutes' ELSE next_attempt_at END,
            completed_at = CASE WHEN %s IN ('failed', 'needs_evidence') THEN NOW() ELSE NULL END,
            error_code = %s, error_message = %s, updated_at = NOW()
        WHERE id = %s
        RETURNING *
        """,
        (
            status, status, status, status, error_code,
            error_message, job.get("id"),
        ),
    )
    updated_job = dict(cursor.fetchone())
    cursor.execute(
        """
        UPDATE lead_workstreams workstream
        SET lifecycle_status = CASE
                WHEN %s = 'retry_wait' THEN 'enriching'
                WHEN %s = 'needs_evidence' THEN 'needs_evidence'
                ELSE 'needs_attention'
            END,
            status_reason = %s,
            next_step = CASE
                WHEN %s = 'retry_wait' THEN 'LocalOS повторит enrichment автоматически'
                WHEN %s = 'needs_evidence' THEN 'Добавьте подтверждённые факты и подготовьте текст заново'
                ELSE 'Проверьте ошибку enrichment и запустите повторную обработку'
            END,
            state_changed_at = NOW(),
            updated_at = NOW()
        FROM lead_enrichment_jobs job
        WHERE job.id = %s
          AND workstream.id = job.workstream_id
        """,
        (status, status, error_message, status, status, job.get("id")),
    )
    return updated_job


def serialize_contact_point(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(row.get("id")),
        "type": row.get("contact_type"),
        "value": row.get("value"),
        "owner_type": row.get("owner_type"),
        "person_name": row.get("person_name"),
        "role_title": row.get("role_title"),
        "source_url": row.get("source_url"),
        "source_type": row.get("source_type"),
        "provider": row.get("provider"),
        "confidence": float(row.get("confidence") or 0),
        "verification_status": row.get("verification_status"),
        "observed_at": row.get("observed_at"),
        "verified_at": row.get("verified_at"),
        "stale_after": row.get("stale_after"),
    }
