"""Exercise the actual SPA HTML renderer without app startup or database access."""

import ast
import html
import json
import logging
import os
from pathlib import Path
import re
from typing import Any, Dict, List, Optional
from urllib.parse import urlencode

from flask import Flask, Response, jsonify, redirect, request, send_from_directory
import pytest

from core.html_head import replace_or_insert_tag
from core.promotion_contact import PROMOTION_PAGES
from core.public_page_html import is_known_spa_route, should_noindex_spa_route, load_public_page, load_public_shell, replace_public_page_body


ROOT = Path(__file__).resolve().parents[1]
SHELL = '''<!doctype html><html lang="ru" translate="no" class="notranslate"><head><title>Homepage</title>
<meta name="description" content="Homepage description">
</head><body><div id="root"><main data-localos-static-fallback>
<div><h1>Homepage fallback</h1></div></main></div>
<script type="module" src="/assets/index-frozen.js"></script></body></html>'''


def page_data(heading):
    return {
        "title": heading + " | LocalOS",
        "description": "Описание: " + heading,
        "heading": heading,
        "intro": ["Карты, отзывы и услуги локального бизнеса."],
        "sections": [{
            "heading": "Следующий шаг",
            "paragraphs": ["Внешние действия — только после подтверждения."],
            "items": ["Карты — 1 200 ₽ в месяц"],
            "links": [{"href": "/about#pricing", "label": "Выбрать тариф"}],
        }],
    }


@pytest.fixture
def renderer(tmp_path):
    (tmp_path / "index.html").write_text(SHELL, encoding="utf-8")
    (tmp_path / "content-seo.json").write_text(json.dumps({
        "default": {"title": "Homepage", "description": "Homepage description"},
        "routes": {"/articles/kept": {"title": "Existing article", "description": "Article metadata"}},
    }), encoding="utf-8")
    routes = {
        route: page_data(heading)
        for route, heading in [
            ("/", "LocalOS для локального бизнеса"),
            ("/about", "О продукте LocalOS"),
            ("/pricing", "Тарифы LocalOS"),
            ("/cases", "Кейсы LocalOS"),
            ("/cases/example", "Результат работы с картами"),
            ("/prodvizhenie-na-yandex-kartah", "Продвижение на Яндекс Картах"),
            ("/solutions/ai-review-replies", "Ответы на отзывы"),
            ("/docs/api", "API LocalOS"),
        ]
    }
    (tmp_path / "public-page-fallbacks.json").write_text(json.dumps({"version": 1, "routes": routes}), encoding="utf-8")
    names = {
        "_normalize_content_route", "_read_frontend_index_html", "_load_content_seo_data",
        "_escape_head_value", "_route_article_schema", "_schema_for_route",
        "_set_named_meta", "_set_canonical", "_set_jsonld", "_render_spa_index",
    }
    source = ROOT / "src/legacy_routes/core_public.py"
    tree = ast.parse(source.read_text(encoding="utf-8"))
    functions = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in names]
    assert len(functions) == len(names)
    functions.extend(
        node for node in tree.body
        if isinstance(node, ast.FunctionDef) and node.name in {"redirect_legacy_yandex_maps", "public_growth"}
    )
    app = Flask(__name__)
    namespace = {
        "os": os, "json": json, "html": html, "re": re, "Response": Response,
        "Any": Any, "Dict": Dict, "List": List, "Optional": Optional,
        "logger": logging.getLogger(__name__), "FRONTEND_DIST_DIR": str(tmp_path),
        "CONTENT_SEO_FILE": "content-seo.json", "SITE_URL": "https://localos.pro",
        "DEFAULT_OG_IMAGE": "https://localos.pro/favicon.svg",
        "_replace_or_insert_tag": replace_or_insert_tag,
        "load_public_page": load_public_page, "replace_public_page_body": replace_public_page_body,
        "load_public_shell": load_public_shell,
        "is_known_spa_route": is_known_spa_route, "should_noindex_spa_route": should_noindex_spa_route, "request": request,
        "app": app, "redirect": redirect, "PROMOTION_PAGES": PROMOTION_PAGES, "urlencode": urlencode,
    }
    exec(compile(ast.Module(body=functions, type_ignores=[]), str(source), "exec"), namespace)
    app.config["TEST_RENDER_NAMESPACE"] = namespace
    app.add_url_rule("/", endpoint="home", view_func=lambda: namespace["_render_spa_index"]("/"))
    app.add_url_rule("/<path:path>", endpoint="public_page", view_func=lambda path: namespace["_render_spa_index"](path))
    return app.test_client(), tmp_path, routes


@pytest.mark.parametrize(("method", "suffix"), [("GET", ""), ("HEAD", "/"), ("GET", "?utm_source=a%2Fb&tag=1&tag=2")])
def test_retired_yandex_maps_solution_redirects_permanently(renderer, method, suffix):
    client, _, _ = renderer
    response = client.open("/solutions/yandex-maps" + suffix, method=method)
    assert response.status_code == 301
    query = suffix if suffix.startswith("?") else ""
    assert response.headers["Location"] == "/prodvizhenie-na-yandex-kartah" + query
    assert client.get(response.headers["Location"]).status_code == 200
    assert client.get("/solutions/ai-review-replies").status_code == 200


@pytest.mark.parametrize("route", ["/articles/localized", "/cases", "/cases/localized", "/documents", "/documents/localized", "/solutions/ai-review-replies"])
def test_localized_material_keeps_canonical_language_and_shell_attributes(renderer, route):
    client, dist, routes = renderer
    alternates = {"ru": route, "en": route + "?lang=en", "ar": route + "?lang=ar"}
    for language, heading in (("ru", "Статья"), ("en", "Article"), ("ar", "مقال")):
        routes[alternates[language]] = {**page_data(heading), "language": language, "alternates": alternates}
    (dist / "public-page-fallbacks.json").write_text(json.dumps({"version": 1, "routes": routes}))
    response = client.get(route + "?lang=ar&utm_source=search")
    source = response.get_data(as_text=True)
    assert response.status_code == 200
    assert '<html lang="ar" dir="rtl" translate="no" class="notranslate">' in source
    assert f'<link rel="canonical" href="https://localos.pro{route}?lang=ar"' in source
    assert f'hreflang="en" href="https://localos.pro{route}?lang=en"' in source
    assert f'hreflang="x-default" href="https://localos.pro{route}"' in source
    assert '>مقال</h1>' in source
    assert 'aria-label="التنقل الرئيسي"' in source
    assert '<a href="/pricing?lang=ar">الأسعار</a>' in source
    assert '<a href="/contact?lang=ar">اتصل بنا</a>' in source
    assert 'noindex' not in response.headers.get('X-Robots-Tag', '')
    assert '>Статья</h1>' in client.get(route + "?lang=unsupported").get_data(as_text=True)


@pytest.mark.parametrize("route", ["/", "/about", "/pricing", "/cases", "/cases/example"])
def test_public_response_contains_its_own_visible_body_and_metadata(renderer, route):
    client, _, routes = renderer
    response = client.get(route)
    source = response.get_data(as_text=True)
    page = routes[route]
    assert response.status_code == 200
    assert f'>{page["heading"]}</h1>' in source
    assert f'<title>{page["title"]}</title>' in source
    assert f'content="{page["description"]}"' in source
    assert f'href="https://localos.pro{route}"' in source
    assert source.count("<h1") == 1
    assert "Homepage fallback" not in source
    assert "1 200 ₽" in source
    assert 'href="/about#pricing"' in source
    assert 'src="/assets/index-frozen.js"' in source
    assert "display:none" not in source and "hidden" not in source
    assert "no-store" in response.headers["Cache-Control"]


def test_query_and_trailing_slash_keep_same_public_page(renderer):
    client, _, _ = renderer
    response = client.get("/pricing/?utm_source=example")
    assert ">Тарифы LocalOS</h1>" in response.get_data(as_text=True)
    assert 'href="https://localos.pro/pricing"' in response.get_data(as_text=True)


def test_unknown_private_and_existing_article_routes_keep_previous_behavior(renderer):
    client, _, _ = renderer
    for route in ("/login", "/dashboard/agents", "/not-a-public-page"):
        source = client.get(route).get_data(as_text=True)
        assert "Homepage fallback" in source
        assert "1 200 ₽" not in source
    source = client.get("/articles/kept").get_data(as_text=True)
    assert "<title>Existing article</title>" in source


def test_missing_or_invalid_manifest_keeps_working_shell(renderer):
    client, dist, _ = renderer
    for malformed in ('{}', '{"version":2}', 'not json', '{"version":1,"routes":{"/pricing":{"heading":[]}}}'):
        (dist / "public-page-fallbacks.json").write_text(malformed, encoding="utf-8")
        source = client.get("/pricing").get_data(as_text=True)
        assert "Homepage fallback" in source
        assert 'src="/assets/index-frozen.js"' in source
    assert load_public_page(dist / "absent", "/pricing") is None


def test_separate_public_bundle_does_not_change_private_or_article_entry(renderer):
    client, dist, _ = renderer
    public_shell = SHELL.replace("/assets/index-frozen.js", "/seo-assets-release/index-public.js")
    (dist / "public-seo-index.html").write_text(public_shell, encoding="utf-8")
    # A stale sidecar from an older release must not override a normal new build.
    assert 'src="/assets/index-frozen.js"' in client.get("/pricing").get_data(as_text=True)
    manifest_path = dist / "public-page-fallbacks.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest["publicShell"] = "public-seo-index.html"
    manifest_path.write_text(json.dumps(manifest), encoding="utf-8")
    for route in ("/", "/about", "/pricing", "/cases", "/cases/example"):
        source = client.get(route).get_data(as_text=True)
        assert 'src="/seo-assets-release/index-public.js"' in source
        assert 'src="/assets/index-frozen.js"' not in source
    for route in ("/login", "/dashboard/agents", "/articles/kept"):
        source = client.get(route).get_data(as_text=True)
        assert 'src="/assets/index-frozen.js"' in source
        assert 'src="/seo-assets-release/index-public.js"' not in source
    (dist / "public-seo-index.html").write_text("", encoding="utf-8")
    assert 'src="/assets/index-frozen.js"' in client.get("/pricing").get_data(as_text=True)


def test_manifest_text_is_escaped_and_unsafe_links_are_rejected(renderer):
    client, dist, _ = renderer
    page = page_data('Example <script>alert("test")</script>')
    page["sections"][0]["items"] = ["<img src=x onerror=alert(1)>"]
    manifest_path = dist / "public-page-fallbacks.json"
    manifest_path.write_text(json.dumps({"version": 1, "routes": {"/cases": page}}), encoding="utf-8")
    source = client.get("/cases").get_data(as_text=True)
    assert "&lt;script&gt;" in source and "&lt;img" in source
    assert "<script>alert" not in source and "<img src=x" not in source
    for href in ("javascript:alert(1)", "//outside.example", "/\\outside.example", "/x\ny"):
        page["sections"][0]["links"][0]["href"] = href
        manifest_path.write_text(json.dumps({"version": 1, "routes": {"/cases": page}}), encoding="utf-8")
        assert load_public_page(dist, "/cases") is None


def test_legacy_empty_root_is_supported_without_touching_other_dom():
    page = page_data("Public heading")
    shell = '<div id="root"></div><script src="/assets/index-current.js"></script>'
    source = replace_public_page_body(shell, page)
    assert ">Public heading</h1>" in source
    assert source.endswith('<script src="/assets/index-current.js"></script>')
    unrelated = '<div id="root"><div>Unrelated application</div></div>'
    assert replace_public_page_body(unrelated, page) == unrelated


def test_known_public_routes_do_not_query_offer_database(renderer):
    client, _, _ = renderer
    namespace = client.application.config["TEST_RENDER_NAMESPACE"]
    source = ROOT / "src/legacy_routes/core_public.py"
    tree = ast.parse(source.read_text(encoding="utf-8"))
    fallback = next(node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == "spa_fallback")
    fallback.decorator_list = []
    lookup_calls = []

    def offer_lookup(path):
        lookup_calls.append(path)
        return False

    namespace.update({
        "request": request, "jsonify": jsonify, "send_from_directory": send_from_directory,
        "_is_sensitive_probe_path": lambda path: False,
        "_is_public_offer_slug": offer_lookup,
    })
    exec(compile(ast.Module(body=[fallback], type_ignores=[]), str(source), "exec"), namespace)
    for path in ("about", "pricing", "cases", "cases/example"):
        with client.application.test_request_context("/" + path):
            response = namespace["spa_fallback"](path)
            assert response.status_code == 200
    assert lookup_calls == []

    with client.application.test_request_context("/actual-offer"):
        namespace["spa_fallback"]("actual-offer")
    assert lookup_calls == ["actual-offer"]

    # Preserve SPA rendering and valid token routes, but stop indexing made-up URLs.
    for path in ("missing-page", "missing-file.html", "articles/missing", "cases/missing", "documents/missing"):
        with client.application.test_request_context("/" + path):
            response = namespace["spa_fallback"](path)
            assert response.status_code == 404
            assert response.headers["X-Robots-Tag"] == "noindex"
            assert 'src="/assets/index-frozen.js"' in response.get_data(as_text=True)
    for path in ("contact", "docs/api", "login", "dashboard/agents", "start/example", "room/example", "creator/offers/example", "articles/kept", "documents/checklist-audita-kartochki-kompanii", "documents/shablony-otvetov-na-otzyvy", "documents/tablica-kontrolya-lokalnogo-marketinga"):
        with client.application.test_request_context("/" + path):
            response = namespace["spa_fallback"](path)
            assert response.status_code == 200
            assert ("X-Robots-Tag" in response.headers) == should_noindex_spa_route("/" + path)


@pytest.mark.parametrize('route', ['/login', '/dashboard', '/dashboard/agents', '/reset-password', '/start/example'])
def test_private_routes_keep_application_but_are_noindex(renderer, route):
    client, _, _ = renderer
    response = client.get(route)
    assert response.status_code == 200
    assert response.headers['X-Robots-Tag'] == 'noindex'
    assert 'content="noindex, follow"' in response.get_data(as_text=True)
    assert 'index-frozen.js' in response.get_data(as_text=True)


@pytest.mark.parametrize(("direction", "destination", "method", "path"), [
    ("maps", "/prodvizhenie-na-yandex-kartah", "GET", "/growth"),
    ("influencers", "/lokalnye-blogery", "HEAD", "/growth/"),
    ("partnerships", "/lokalnye-partnery", "GET", "/growth"),
])
def test_old_growth_directions_redirect_to_current_landings(renderer, direction, destination, method, path):
    client, _, _ = renderer
    response = client.open(f"{path}?direction={direction}&step=result&lang=ru&utm_source=a%2Fb&tag=1&tag=2", method=method)
    assert response.status_code == 301
    assert response.headers["Location"] == destination + "?lang=ru&utm_source=a%2Fb&tag=1&tag=2"


def test_remaining_growth_direction_has_own_html_and_stable_query_canonical(renderer):
    client, dist, _ = renderer
    manifest_path = dist / 'public-page-fallbacks.json'
    manifest = json.loads(manifest_path.read_text())
    manifest['routes']['/growth'] = page_data('Выберите направление')
    manifest['routes']['/growth?direction=content'] = page_data('Контент для бизнеса')
    manifest_path.write_text(json.dumps(manifest))
    response = client.get('/growth?direction=content&step=detail&__localos_reload=123')
    source = response.get_data(as_text=True)
    assert '>Контент для бизнеса</h1>' in source
    assert 'href="https://localos.pro/growth?direction=content"' in source
    assert '__localos_reload' not in source
    assert 'noindex' not in response.headers.get('X-Robots-Tag', '')
    unknown = client.get('/growth?direction=unknown').get_data(as_text=True)
    assert '>Выберите направление</h1>' in unknown



def test_growth_localized_detail_retains_language_in_canonical(renderer):
    client, dist, _ = renderer
    manifest_path = dist / "public-page-fallbacks.json"
    manifest = json.loads(manifest_path.read_text())
    path = "/growth?direction=content"
    localized = path + "&lang=kk"
    manifest["routes"][path] = page_data("Контент для бизнеса")
    manifest["routes"][localized] = {
        **page_data("Бизнеске арналған контент"),
        "language": "kk",
        "alternates": {"ru": path, "kk": localized},
    }
    manifest_path.write_text(json.dumps(manifest))
    source = client.get(localized + "&step=detail").get_data(as_text=True)
    assert 'lang="kk" dir="ltr"' in source
    assert ">Бизнеске арналған контент</h1>" in source
    assert 'rel="canonical" href="https://localos.pro/growth?direction=content&amp;lang=kk"' in source
    assert 'hreflang="kk" href="https://localos.pro/growth?direction=content&amp;lang=kk"' in source



def test_home_localized_response_keeps_language_in_navigation(renderer):
    client, dist, routes = renderer
    routes["/?lang=kk"] = {
        **page_data("Жақын маңдағы клиенттерді тартыңыз"),
        "language": "kk",
        "alternates": {"ru": "/", "kk": "/?lang=kk"},
    }
    (dist / "public-page-fallbacks.json").write_text(json.dumps({"version": 1, "routes": routes}))
    source = client.get("/?lang=kk&utm_source=test").get_data(as_text=True)
    assert 'lang="kk" dir="ltr"' in source
    assert ">Жақын маңдағы клиенттерді тартыңыз</h1>" in source
    assert 'href="/pricing?lang=kk">Тарифтер</a>' in source
    assert 'hreflang="kk" href="https://localos.pro/?lang=kk"' in source
    assert 'rel="canonical" href="https://localos.pro/?lang=kk"' in source
