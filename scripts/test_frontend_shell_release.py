import json
import tempfile
import unittest
from pathlib import Path

from check_frontend_shell_release import check


class FrontendShellReleaseTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.dist = Path(directory.name)
        self.assets = self.dist / "assets"
        self.assets.mkdir()
        (self.dist / "index.html").write_text('<script src="/assets/index-dashboard.js"></script>')
        (self.dist / "public-seo-index.html").write_text('<script src="/assets/index-public.js"></script>')
        (self.dist / "public-page-fallbacks.json").write_text(json.dumps({
            "publicShell": "public-seo-index.html",
            "routes": {"/": {"heading": "Public home"}},
        }))
        (self.assets / "index-dashboard.js").write_text('"./DashboardLayout-live.js","./Header-live.js"')
        (self.assets / "index-public.js").write_text('"./PromotionLanding-live.js"')
        (self.assets / "PromotionLanding-live.js").write_text('"Current home"')
        self.current_header = 'reloadDocument:!0,children:e.jsx("img",{alt:"Local OS"})'
        self.current_layout = (
            '"aria-controls":"dashboard-chat-panel",className:"group fixed bottom-24 right-0",'
            '"./OperatorPage-live.js","./LocalOSLogo-live.js"'
        )
        (self.assets / "Header-live.js").write_text(self.current_header)
        (self.assets / "DashboardLayout-live.js").write_text(self.current_layout)
        (self.assets / "OperatorPage-live.js").write_text('"operator-chat-surface","./OperatorWorkdayInput-live.js"')
        (self.assets / "OperatorWorkdayInput-live.js").write_text('label:"Настройки материалов",sideOffset:8')
        (self.assets / "LocalOSLogo-live.js").write_text('"public-logo-crop--mark"')

    def test_accepts_current_public_and_dashboard_entries(self):
        check(self.dist)

    def test_rejects_spa_logo_even_with_fixed_header_in_assets(self):
        (self.assets / "Header-live.js").write_text('children:e.jsx("img",{alt:"Local OS"})')
        (self.assets / "Header-unused.js").write_text(self.current_header)
        with self.assertRaisesRegex(ValueError, "login logo"):
            check(self.dist)

    def test_rejects_top_chat_even_with_fixed_layout_in_assets(self):
        (self.assets / "DashboardLayout-live.js").write_text(self.current_layout.replace("bottom-24", "top-0"))
        (self.assets / "DashboardLayout-unused.js").write_text(self.current_layout)
        with self.assertRaisesRegex(ValueError, "docked at the bottom right"):
            check(self.dist)

    def test_rejects_old_public_entry_with_current_landing_in_assets(self):
        (self.assets / "index-public.js").write_text('"./Index-old.js"')
        with self.assertRaisesRegex(ValueError, "current promotion home page"):
            check(self.dist)

    def test_rejects_old_chat_even_with_current_chunk_in_assets(self):
        (self.assets / "OperatorPage-live.js").write_text('"Настройки материалов"')
        (self.assets / "OperatorPage-unused.js").write_text('"operator-chat-surface","./OperatorWorkdayInput-live.js"')
        with self.assertRaisesRegex(ValueError, "current chat surface"):
            check(self.dist)

    def test_rejects_old_materials_menu(self):
        (self.assets / "OperatorWorkdayInput-live.js").write_text('label:"Настройки материалов"')
        with self.assertRaisesRegex(ValueError, "materials menu"):
            check(self.dist)

    def test_rejects_old_logo_even_with_current_chunk_in_assets(self):
        (self.assets / "LocalOSLogo-live.js").write_text('"public-logo-crop--header"')
        (self.assets / "LocalOSLogo-unused.js").write_text('"public-logo-crop--mark"')
        with self.assertRaisesRegex(ValueError, "LocalOS brand mark"):
            check(self.dist)


if __name__ == "__main__":
    unittest.main()
