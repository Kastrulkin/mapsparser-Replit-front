"""Visible, escaped public-page content from the frontend build's shared data."""

import html
import json
from functools import lru_cache
from pathlib import Path
import re
from urllib.parse import urlsplit


MANIFEST_NAME = "public-page-fallbacks.json"
PUBLIC_SHELL_NAME = "public-seo-index.html"


@lru_cache(maxsize=4)
def _load_public_manifest(path, version):
    return json.loads(path.read_text(encoding="utf-8"))


def _read_public_manifest(dist_dir):
    path = Path(dist_dir) / MANIFEST_NAME
    version = path.stat()
    return _load_public_manifest(path, (version.st_ino, version.st_mtime_ns, version.st_size))

# Public content detail routes are validated against the build's SEO manifest.
# Application routes retain their client-side authentication and token validation.
SPA_ENTRY_ROUTES = {
    "/", "/about", "/pricing", "/contact", "/policy", "/privacy",
    "/data-deletion", "/requisites", "/docs", "/login", "/demo",
    "/articles", "/documents", "/cases", "/bazich", "/dashboard-old",
    "/wizard", "/sprint", "/phrases", "/card-recs", "/set-password",
    "/reset-password", "/verify-email", "/checkout/return", "/growth",
    "/telegram/control", "/max/control", "/yclients/connect", "/veselaya-rascheska-hit",
    "/web-analytics", "/creator", "/creator/login", "/creator/login/telegram",
    "/documents/checklist-audita-kartochki-kompanii",
    "/documents/shablony-otvetov-na-otzyvy",
    "/documents/tablica-kontrolya-lokalnogo-marketinga",
}


def is_known_spa_route(route_path, seo_routes):
    if route_path in SPA_ENTRY_ROUTES or route_path in seo_routes:
        return True
    if route_path == "/dashboard" or route_path.startswith("/dashboard/"):
        return True
    return bool(re.fullmatch(
        r"/(?:start/[^/]+|room/[^/]+|creator-room/[^/]+|"
        r"creator/(?:join|verify-email|reset-password|offers)/[^/]+)", route_path
    ))


def should_noindex_spa_route(route_path):
    path = route_path.split("?", 1)[0].rstrip("/")
    return path in {
        "/login", "/set-password", "/reset-password", "/verify-email",
        "/checkout/return", "/wizard", "/sprint", "/phrases", "/card-recs",
        "/dashboard-old", "/telegram/control", "/max/control", "/yclients/connect", "/web-analytics",
    } or any(path == prefix or path.startswith(prefix + "/") for prefix in (
        "/dashboard", "/start", "/room", "/creator-room", "/creator",
    ))


def load_public_shell(dist_dir, fallback_html):
    """Allow public-only releases without replacing the private application's entry."""
    try:
        manifest = _read_public_manifest(dist_dir)
        if not isinstance(manifest, dict) or manifest.get("publicShell") != PUBLIC_SHELL_NAME:
            return fallback_html
        shell = (Path(dist_dir) / PUBLIC_SHELL_NAME).read_text(encoding="utf-8")
    except (OSError, ValueError):
        return fallback_html
    return shell if shell.strip() else fallback_html


def _text_list(value):
    return isinstance(value, list) and all(isinstance(item, str) for item in value)


def _local_href(value):
    return (
        isinstance(value, str)
        and value.startswith("/")
        and not value.startswith("//")
        and not any(character.isspace() or character == "\\" for character in value)
    )


def _safe_href(value):
    if _local_href(value):
        return True
    if not isinstance(value, str) or any(c.isspace() or c == "\\" for c in value):
        return False
    parsed = urlsplit(value)
    return parsed.scheme == "https" and bool(parsed.hostname) and parsed.username is None and parsed.password is None


def _valid_page(page):
    if not isinstance(page, dict):
        return False
    if not all(isinstance(page.get(key), str) and page[key].strip() for key in ("title", "description", "heading")):
        return False
    if not _text_list(page.get("intro")) or not isinstance(page.get("sections"), list):
        return False
    for section in page["sections"]:
        if not isinstance(section, dict) or not isinstance(section.get("heading"), str):
            return False
        if not all(_text_list(section.get(key, [])) for key in ("paragraphs", "items")):
            return False
        links = section.get("links", [])
        if not isinstance(links, list) or not all(
            isinstance(link, dict) and isinstance(link.get("label"), str) and _safe_href(link.get("href"))
            for link in links
        ):
            return False
    return True


def load_public_page(dist_dir, route_path):
    """Missing/old builds retain their existing HTML; never derive a file path from a URL."""
    try:
        manifest = _read_public_manifest(dist_dir)
    except (OSError, ValueError):
        return None
    if not isinstance(manifest, dict) or manifest.get("version") != 1:
        return None
    routes = manifest.get("routes")
    if not isinstance(routes, dict):
        return None
    page = routes.get(route_path)
    return page if _valid_page(page) else None


# Static navigation remains usable before the client loads or with scripts disabled.
_PUBLIC_NAVIGATION = {
    "ru": ("Основная навигация", "О продукте", "Тарифы", "Кейсы", "Контакты"),
    "en": ("Main navigation", "About", "Pricing", "Case studies", "Contact"),
    "es": ("Navegación principal", "Acerca de LocalOS", "Precios", "Casos de éxito", "Contacto"),
    "fr": ("Navigation principale", "À propos", "Tarifs", "Études de cas", "Contact"),
    "de": ("Hauptnavigation", "Über LocalOS", "Preise", "Fallstudien", "Kontakt"),
    "el": ("Κύρια πλοήγηση", "Σχετικά με το LocalOS", "Τιμές", "Μελέτες περίπτωσης", "Επικοινωνία"),
    "tr": ("Ana menü", "LocalOS hakkında", "Fiyatlar", "Başarı hikâyeleri", "İletişim"),
    "ar": ("التنقل الرئيسي", "نبذة عن LocalOS", "الأسعار", "دراسات الحالة", "اتصل بنا"),
    "th": ("เมนูหลัก", "เกี่ยวกับ LocalOS", "ราคา", "กรณีศึกษา", "ติดต่อ"),
    "hy": ("Հիմնական ընտրացանկ", "LocalOS-ի մասին", "Գներ", "Հաճախորդների օրինակներ", "Կապ"),
    "ha": ("Babban menu", "Game da LocalOS", "Farashi", "Misalan abokan ciniki", "Tuntuɓe mu"),
    "kk": ("Негізгі мәзір", "LocalOS туралы", "Тарифтер", "Клиент мысалдары", "Байланыс"),
}


def render_public_page(page):
    """The same visible body goes to people and crawlers; no user-agent branching."""
    escape = html.escape
    language = page.get("language")
    if not isinstance(language, str) or language not in _PUBLIC_NAVIGATION:
        language = "ru"
    nav_label, *labels = _PUBLIC_NAVIGATION[language]
    query = f"?lang={language}" if language != "ru" else ""
    nav_links = "".join(
        f'<a href="{path}{query}">{escape(label)}</a>'
        for path, label in zip(("/about", "/pricing", "/cases", "/contact"), labels)
    )
    fragments = [
        '<main data-localos-static-fallback class="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">',
        '<div class="mx-auto max-w-5xl">',
        f'<nav aria-label="{escape(nav_label)}" class="flex flex-wrap gap-6 text-sm font-semibold">',
        f'<a href="/{query}" style="position:relative;display:block;width:3rem;height:3rem;overflow:hidden">'
        '<img src="/localos-logo.png" alt="LocalOS" width="80" height="80" '
        'style="position:absolute;top:-.875rem;left:-1rem;width:5rem;height:5rem;max-width:none" /></a>',
        nav_links,
        '</nav><header class="py-12">',
        f'<h1 class="text-balance text-4xl font-bold sm:text-5xl">{escape(page["heading"])}</h1>',
    ]
    for paragraph in page["intro"]:
        fragments.append(f'<p class="mt-6 text-lg leading-8 text-muted-foreground">{escape(paragraph)}</p>')
    fragments.append('</header>')
    for section in page["sections"]:
        section_id = section.get("id")
        anchor = f' id="{escape(section_id)}"' if isinstance(section_id, str) else ""
        fragments.append(f'<section{anchor} class="border-t border-border py-8">')
        fragments.append(f'<h2 class="text-2xl font-bold">{escape(section["heading"])}</h2>')
        for paragraph in section.get("paragraphs", []):
            fragments.append(f'<p class="mt-4 leading-7 text-muted-foreground">{escape(paragraph)}</p>')
        if section.get("items"):
            fragments.append('<ul class="mt-4 list-disc space-y-3 pl-6 leading-7">')
            fragments.extend(f'<li>{escape(item)}</li>' for item in section["items"])
            fragments.append('</ul>')
        if section.get("links"):
            fragments.append('<ul class="mt-4 flex flex-wrap gap-6">')
            fragments.extend(
                f'<li><a class="inline-flex min-h-11 items-center font-semibold underline" '
                f'href="{escape(link["href"], quote=True)}">{escape(link["label"])}</a></li>'
                for link in section["links"]
            )
            fragments.append('</ul>')
        fragments.append('</section>')
    fragments.append('</div></main>')
    return "\n".join(fragments)


def replace_public_page_body(index_html, page):
    body = render_public_page(page)
    updated, count = re.subn(
        r'<main\b[^>]*\bdata-localos-static-fallback\b[^>]*>.*?</main\s*>',
        lambda _match: body,
        index_html,
        count=1,
        flags=re.IGNORECASE | re.DOTALL,
    )
    if count:
        return updated
    # Compatibility with older, empty SPA shells; never replace arbitrary nested DOM.
    return re.sub(
        r'(<div\b[^>]*\bid=["\']root["\'][^>]*>)\s*(</div\s*>)',
        lambda match: match.group(1) + body + match.group(2),
        index_html,
        count=1,
        flags=re.IGNORECASE,
    )
