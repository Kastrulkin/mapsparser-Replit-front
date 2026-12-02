#!/usr/bin/env python3
"""Verify the public site artifact or the routed release before accepting a deploy."""

import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from subprocess import check_output
from xml.etree import ElementTree


LANDINGS = {
    "/": "Привлекайте клиентов рядом",
    "/prodvizhenie-na-yandex-kartah": "Увеличивайте поток клиентов с Карт",
    "/lokalnye-blogery": "Привлекайте внимание к бизнесу через локальных блогеров",
    "/lokalnye-partnery": "Привлекайте клиентов через рекомендации бизнесов по соседству",
    "/faq": "Вопросы и ответы",
}
SHARED_PUBLIC_ROUTES = (*LANDINGS, "/pricing", "/about", "/articles", "/documents", "/cases", "/docs", "/contact")
ENTRY = re.compile(r"/assets/index-[\w-]+\.js")
RETIRED_ROUTES = (
    "/solutions/yandex-maps",
    "/growth?direction=maps",
    "/growth?direction=influencers",
    "/growth?direction=partnerships",
)


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.entries = []
        self.heading = []
        self.in_heading = False
        self.feed(source)

    def handle_starttag(self, name, attributes):
        if name == "h1":
            self.in_heading = True
        if name == "script":
            source = dict(attributes).get("src") or ""
            if ENTRY.fullmatch(source):
                self.entries.append(source)

    def handle_endtag(self, name):
        if name == "h1":
            self.in_heading = False

    def handle_data(self, text):
        if self.in_heading:
            self.heading.append(text)

    def entry(self):
        if len(self.entries) != 1:
            raise ValueError(f"Expected one JS entry, got {self.entries}")
        return self.entries[0]


def verify_sitemap(source):
    locations = {node.text for node in ElementTree.fromstring(source).findall(".//{*}loc")}
    for route in RETIRED_ROUTES:
        if f"https://localos.pro{route}" in locations:
            raise ValueError(f"Sitemap contains the retired promotion route {route}")
    for route in LANDINGS:
        if f"https://localos.pro{route}" not in locations:
            raise ValueError(f"Sitemap is missing {route}")

    return locations


def verify_localized_materials(routes, locations):
    languages = ("ru", "en", "es", "fr", "de", "kk", "tr", "el", "ar", "ha", "hy", "th")
    collections = ("/articles", "/documents", "/cases")
    required = (*collections, "/solutions/ai-review-replies")
    for route in required:
        if route not in routes:
            raise ValueError(f"Missing localized material route {route}")
    paths = [
        route for route in routes
        if "?" not in route and (route in required or route.startswith(tuple(path + "/" for path in collections)))
    ]
    for route in paths:
        expected = {language: route if language == "ru" else f"{route}?lang={language}" for language in languages}
        for language, url in expected.items():
            page = routes.get(url, {})
            if page.get("language") != language or page.get("alternates") != expected:
                raise ValueError(f"Missing or inconsistent language metadata for {url}")
            if not all(page.get(key) for key in ("heading", "title", "description", "sections")):
                raise ValueError(f"Missing localized content for {url}")
            if f"https://localos.pro{url}" not in locations:
                raise ValueError(f"Sitemap is missing {url}")


def verify_dist(dist):
    manifest = json.loads((dist / "public-page-fallbacks.json").read_text(encoding="utf-8"))
    if manifest.get("publicShell") != "public-seo-index.html":
        raise ValueError("Missing shared public HTML entry in manifest")
    for route, text in LANDINGS.items():
        if text not in manifest["routes"].get(route, {}).get("heading", ""):
            raise ValueError(f"Missing or replaced heading for {route}")
    entry = Page((dist / "public-seo-index.html").read_text(encoding="utf-8")).entry()
    if not (dist / entry.removeprefix("/")).is_file():
        raise ValueError(f"Missing public asset {entry}")
    locations = verify_sitemap((dist / "sitemap.xml").read_bytes())
    verify_localized_materials(manifest["routes"], locations)


def verify_live(domain, isolated):
    def read(route):
        return check_output(["curl", "--fail", "--silent", "--show-error", "--max-time", "8", "--", domain.rstrip("/") + route])

    entries = {}
    for route in (*SHARED_PUBLIC_ROUTES, "/login", "/demo"):
        page = Page(read(route).decode())
        entries[route] = page.entry()
        if route in LANDINGS and LANDINGS[route] not in "".join(page.heading):
            raise ValueError(f"Incorrect public heading for {route}")
    if len({entries[route] for route in SHARED_PUBLIC_ROUTES}) != 1:
        raise ValueError(f"Public site mixes different builds: {entries}")
    if isolated and any(entries[route] == entries["/"] for route in ("/login", "/demo")):
        raise ValueError("Isolated public release replaced an application entry")
    read(entries["/"])
    verify_sitemap(read("/sitemap.xml"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    target = parser.add_mutually_exclusive_group(required=True)
    target.add_argument("--dist", type=Path)
    target.add_argument("--url")
    parser.add_argument("--isolated", action="store_true")
    args = parser.parse_args()
    if args.dist:
        verify_dist(args.dist)
    else:
        verify_live(args.url, args.isolated)
    print("Public site release verified")
