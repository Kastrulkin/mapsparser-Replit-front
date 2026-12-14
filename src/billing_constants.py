from __future__ import annotations

from decimal import Decimal
from typing import Any


TARIFFS: dict[str, dict[str, Any]] = {
    "starter_monthly": {
        "amount": Decimal("1200.00"),
        "currency": "RUB",
        "credits": 240,
        "business_tier": "starter",
    },
    "pro_monthly": {
        "amount": Decimal("5000.00"),
        "currency": "RUB",
        "credits": 1000,
        "business_tier": "professional",
    },
    "concierge_monthly": {
        "amount": Decimal("25000.00"),
        "currency": "RUB",
        "credits": 5000,
        "business_tier": "concierge",
    },
}


TARIFF_ALIASES: dict[str, str] = {
    "starter": "starter_monthly",
    "professional": "pro_monthly",
    "pro": "pro_monthly",
    "concierge": "concierge_monthly",
}

# Same allowance and price as Acquisition, purchased once without subscription.
CREDIT_PACKAGES = {
    "credits_1000": {"credits": 1000, "prices": {"RUB": Decimal("5000.00"), "USD": Decimal("55.00")}},
}


TARIFF_PUBLIC_NAMES = {
    "starter_monthly": "Карты",
    "pro_monthly": "Привлечение",
    "concierge_monthly": "Управление",
}



def tariff_payment_description(tariff_id: str) -> str:
    tariff = TARIFFS[tariff_id]
    return f"LocalOS «{TARIFF_PUBLIC_NAMES[tariff_id]}»: все функции, {tariff['credits']} кредитов в месяц"
