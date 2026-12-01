"""Notify Bing about new LocalOS article URLs after a verified deployment."""
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

SITE = "https://localos.pro"


def article_urls(sitemap):
    if not sitemap.exists():
        return set()
    return {
        node.text for node in ET.parse(sitemap).findall(".//{*}loc")
        if node.text and node.text.startswith(f"{SITE}/articles/")
    }


def main(previous_sitemap, dist):
    urls = sorted(article_urls(dist / "sitemap.xml") - article_urls(previous_sitemap))
    if not urls:
        return
    keys = [path for path in dist.glob("*.txt") if re.fullmatch(r"[a-f0-9]{32}", path.stem)]
    if len(keys) != 1 or keys[0].read_text().strip() != keys[0].stem:
        raise RuntimeError("Expected one deployed LocalOS IndexNow key")
    key = keys[0]
    with urllib.request.urlopen(f"{SITE}/{key.name}", timeout=10) as response:
        if response.read().decode().strip() != key.stem:
            raise RuntimeError("IndexNow verification file is not publicly available")
    request = urllib.request.Request(
        "https://www.bing.com/indexnow",
        method="POST",
        headers={"Content-Type": "application/json; charset=utf-8"},
        data=json.dumps({"host": "localos.pro", "key": key.stem, "urlList": urls}).encode(),
    )
    with urllib.request.urlopen(request, timeout=15) as response:
        print(f"IndexNow: {len(urls)} article URLs received, HTTP {response.status}")


if __name__ == "__main__":
    main(*(Path(value) for value in sys.argv[1:]))
