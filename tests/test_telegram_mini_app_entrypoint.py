from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]
FRONTEND_ENTRYPOINT = REPO_ROOT / "frontend" / "index.html"
FRONTEND_BOOTSTRAP = REPO_ROOT / "frontend" / "src" / "main.tsx"
TELEGRAM_SDK_URL = "https://telegram.org/js/telegram-web-app.js"


def test_telegram_sdk_is_loaded_only_by_the_telegram_control_bootstrap():
    html = FRONTEND_ENTRYPOINT.read_text(encoding="utf-8")
    bootstrap = FRONTEND_BOOTSTRAP.read_text(encoding="utf-8")

    assert TELEGRAM_SDK_URL not in html, "Ordinary web routes must not depend on the Telegram CDN"
    platform = (FRONTEND_BOOTSTRAP.parent / "lib/miniAppPlatform.ts").read_text(encoding="utf-8")
    assert TELEGRAM_SDK_URL in platform
    assert "https://st.max.ru/js/max-web-app.js" in platform
    assert bootstrap.count("loadMiniAppSdk()") == 1
    gate = "if (['/telegram/control', '/max/control'].includes(window.location.pathname)) await loadMiniAppSdk();"
    assert bootstrap.index(gate) < bootstrap.index("renderApplication();")
