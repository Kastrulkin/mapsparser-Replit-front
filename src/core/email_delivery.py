import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from urllib.parse import quote, urlencode

from core.account_email_copy import RESET_COPY, SETUP_COPY, VERIFICATION_COPY


def send_email(to_email, subject, body, from_name="LocalOS"):
    """Send a plain-text transactional email through configured SMTP."""
    try:
        smtp_server = os.getenv("SMTP_SERVER", "mail.hosting.reg.ru")
        smtp_port = int(os.getenv("SMTP_PORT", "587"))
        smtp_username = os.getenv("SMTP_USERNAME", "info@localos.pro")
        smtp_password = os.getenv("SMTP_PASSWORD")

        if not smtp_password:
            print("SMTP_PASSWORD is not configured")
            return False

        message = MIMEMultipart()
        message["From"] = f"{from_name} <{smtp_username}>"
        message["To"] = to_email
        message["Subject"] = subject
        message.attach(MIMEText(body, "plain", "utf-8"))

        server = smtplib.SMTP(smtp_server, smtp_port, timeout=10)
        server.starttls()
        server.login(smtp_username, smtp_password)
        server.send_message(message)
        server.quit()

        print(f"Email sent to {to_email}")
        return True
    except Exception:
        print("Email delivery failed")
        return False


EMAIL_LINK_LANGUAGES = frozenset(VERIFICATION_COPY)


def _build_account_email_link(path, params, language):
    if isinstance(language, str) and language in EMAIL_LINK_LANGUAGES:
        params["lang"] = language
    app_url = os.getenv("PUBLIC_APP_URL", "https://localos.pro").rstrip("/")
    query = urlencode(params)
    return f"{app_url}/{path}?{query}" if query else f"{app_url}/{path}"


def build_email_verification_link(token, *, language=None):
    return _build_account_email_link("verify-email", {"token": token}, language)


def build_password_reset_link(email, token, *, language=None):
    return _build_account_email_link("reset-password", {"token": token, "email": email}, language)


def build_password_setup_link(email, token, *, private_fragment=False, language=None):
    if not private_fragment:
        return _build_account_email_link("set-password", {"email": email, "token": token}, language)
    url = _build_account_email_link("set-password", {}, language)
    fragment = urlencode({"email": email, "token": token})
    return f"{url}#{fragment}"


def _render_account_email(copy, link, language):
    locale = language if isinstance(language, str) and language in EMAIL_LINK_LANGUAGES else "ru"
    subject, action, unsolicited = copy[locale]
    return subject, f"{action}\n{link}\n\n{unsolicited}\n\nLocalOS"


def send_verification_email(email, name, token, *, language=None):
    link = build_email_verification_link(token, language=language)
    subject, body = _render_account_email(VERIFICATION_COPY, link, language)
    return send_email(email, subject, body)


def render_password_reset_email(email, token, *, language=None):
    link = build_password_reset_link(email, token, language=language)
    return _render_account_email(RESET_COPY, link, language)


def _creator_account_email_link(base_url, path, token, language):
    locale = language if isinstance(language, str) and language in EMAIL_LINK_LANGUAGES else "ru"
    link = f"{base_url.rstrip('/')}/creator/{path}/{quote(str(token), safe='')}?{urlencode({'lang': locale})}"
    return link, locale


def render_creator_verification_email(base_url, token, *, language=None):
    link, locale = _creator_account_email_link(base_url, "verify-email", token, language)
    return _render_account_email(VERIFICATION_COPY, link, locale)


def render_creator_password_reset_email(base_url, token, *, language=None):
    link, locale = _creator_account_email_link(base_url, "reset-password", token, language)
    subject, _, unsolicited = RESET_COPY[locale]
    _, action, _ = SETUP_COPY[locale]
    return subject, f"{action}\n{link}\n\n{unsolicited}\n\nLocalOS"


def send_password_setup_email(email, name, token, *, language=None):
    link = build_password_setup_link(email, token, language=language)
    subject, body = _render_account_email(SETUP_COPY, link, language)
    return send_email(email, subject, body)
