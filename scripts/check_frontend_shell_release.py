"""Check the active entry points for the public home and dashboard shell."""

import json
import re
import sys
from pathlib import Path


def read_entry(dist: Path, html_name: str) -> str:
    html = (dist / html_name).read_text(encoding="utf-8")
    entry = re.search(r'\bsrc="/assets/(index-[\w-]+\.js)"', html)
    if not entry:
        raise ValueError(f"Missing frontend entry in {html_name}")
    return (dist / "assets" / entry[1]).read_text(encoding="utf-8")


def read_chunks(dist: Path, entry: str, component: str) -> list[str]:
    names = set(re.findall(rf'["/]({component}-[\w-]+\.js)["\']', entry))
    return [
        (dist / "assets" / name).read_text(encoding="utf-8")
        for name in sorted(names)
    ]


def dashboard_loads_mark(dist: Path, layout: str) -> bool:
    # Rollup may place the logo in a shared chunk without preserving its component name.
    pending = [layout]
    visited = set()
    while pending:
        source = pending.pop()
        if "public-logo-crop--mark" in source:
            return True
        imports = set(re.findall(r'''(?:\bfrom|\bimport)\s*["']\./([\w-]+\.js)["']''', source))
        pending.extend((dist / "assets" / name).read_text(encoding="utf-8") for name in imports - visited)
        visited.update(imports)
    return False


def check(dist: Path, dashboard_only: bool = False) -> None:
    dashboard_entry = read_entry(dist, "index.html")
    headers = read_chunks(dist, dashboard_entry, "Header")
    if not headers or not all(
        re.search(r'reloadDocument:(?:!0|true)\b[^;]{0,500}alt:"Local OS"', header)
        for header in headers
    ):
        raise ValueError("The login logo must request the public home document")

    layouts = read_chunks(dist, dashboard_entry, "DashboardLayout")
    if not layouts or not all(
        re.search(r'"aria-controls":"dashboard-chat-panel"[^;]{0,500}\bfixed bottom-(?:4|24) right-0\b', layout)
        for layout in layouts
    ):
        raise ValueError("The dashboard chat launcher must be docked at the bottom right")

    dashboard_sources = "\n".join([dashboard_entry, *layouts])
    chats = read_chunks(dist, dashboard_sources, "OperatorPage")
    if not chats or not all("operator-chat-surface" in chat for chat in chats):
        raise ValueError("The dashboard must load the current chat surface")
    composers = read_chunks(dist, "\n".join(chats), "OperatorWorkdayInput")
    if not composers or not all("Настройки материалов" in composer and "sideOffset:8" in composer for composer in composers):
        raise ValueError("The dashboard must load the current chat surface and materials menu")

    if not all(dashboard_loads_mark(dist, layout) for layout in layouts):
        raise ValueError("The dashboard must load the transparent LocalOS brand mark")

    maps = read_chunks(dist, dashboard_sources, "CardOverviewPage")
    legacy_map_hints = re.compile(r'\bhint\s*:\s*[\w$]+\.(?:ratingHint|reviewsHint|lastRefreshHint|mapSourcesHint)\b')
    if not maps or any("card-refresh-cost" not in page or legacy_map_hints.search(page) for page in maps):
        raise ValueError("The dashboard must load the compact maps workspace")

    if dashboard_only:
        return

    manifest = json.loads((dist / "public-page-fallbacks.json").read_text(encoding="utf-8"))
    if manifest.get("publicShell") != "public-seo-index.html" or not manifest.get("routes", {}).get("/", {}).get("heading"):
        raise ValueError("Missing public shell or home fallback in the public route manifest")
    public_entry = read_entry(dist, "public-seo-index.html")
    if not read_chunks(dist, public_entry, "PromotionLanding"):
        raise ValueError("The public entry must load the current promotion home page")


if __name__ == "__main__":
    try:
        check(Path(sys.argv[1]), dashboard_only="--dashboard-only" in sys.argv[2:])
    except (ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
    print("Public home, dashboard chat and maps release checks passed")
