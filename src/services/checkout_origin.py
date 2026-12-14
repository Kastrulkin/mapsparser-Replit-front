"""Resolve the public browser origin before creating a provider checkout."""
import os
from urllib.parse import urlsplit


class CheckoutOriginError(ValueError):
    pass


def checkout_origin():
    raw = (os.getenv("FRONTEND_BASE_URL") or os.getenv("FRONTEND_URL") or "").strip().rstrip("/")
    local = os.getenv("APP_ENV", "").strip().lower() in {"development", "local", "test", "testing"}
    if not raw:
        return "http://localhost:8000" if local else "https://localos.pro"
    try:
        parsed = urlsplit(raw)
        host = parsed.hostname
        port = parsed.port
    except ValueError:
        raise CheckoutOriginError("Invalid checkout origin") from None
    if (not host or parsed.username is not None or parsed.password is not None or parsed.path
            or parsed.query or parsed.fragment or "\\" in raw or any(char.isspace() for char in raw)):
        raise CheckoutOriginError("Invalid checkout origin")
    if local and host in {"localhost", "127.0.0.1", "::1"} and parsed.scheme in {"http", "https"}:
        return raw
    if (parsed.scheme != "https" or "." not in host or host.endswith((".localhost", ".local"))
            or host.replace(".", "").isdigit() or ":" in host
            or (os.getenv("APP_ENV", "").lower() == "production"
                and (host not in {"localos.pro", "www.localos.pro"} or port not in {443, None}))):
        raise CheckoutOriginError("Invalid public checkout origin")
    return raw
