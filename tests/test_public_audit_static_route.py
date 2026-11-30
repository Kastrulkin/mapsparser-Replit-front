import ast
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_public_audit_route_maps_entry_and_prefixed_assets_to_their_build_locations():
    source = (ROOT / "src" / "legacy_routes" / "core_public.py").read_text(encoding="utf-8")
    tree = ast.parse(source)
    route = next(
        node
        for node in tree.body
        if isinstance(node, ast.FunctionDef) and node.name == "serve_public_audit_assets"
    )
    route_source = ast.get_source_segment(source, route) or ""

    assert 'filename == "index.html"' in route_source
    assert 'send_from_directory(os.path.join(PUBLIC_FRONTEND_DIST_DIR, "public-audit"), filename)' in route_source
    assert "send_from_directory(PUBLIC_FRONTEND_DIST_DIR, filename)" in route_source
