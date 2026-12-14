import re

from playwright.sync_api import expect, sync_playwright
import pytest

from tests.e2e.vite_harness import IsolatedViteApp, guard_browser_requests

@pytest.fixture(scope="module")
def vite_app():
    app = IsolatedViteApp("/dashboard/operator")
    try:
        app.start()
        yield app
    finally:
        app.stop()


def test_guided_tour_advances_and_keeps_local_progress_when_progress_save_gets_502(vite_app):
    app_url = vite_app.url
    port = vite_app.port
    progress_save_requests: list[tuple[str, str]] = []
    page_errors: list[str] = []

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        context = browser.new_context()
        context.add_init_script(
            """
            window.localStorage.setItem('demo_auth_token', 'test-demo-token');
            window.localStorage.setItem('language', 'ru');
            window.sessionStorage.setItem('localos_demo_mode', '1');
            """
        )
        page = context.new_page()
        page.on("pageerror", lambda error: page_errors.append(str(error)))

        def handle_api(route):
            request = route.request
            path = request.url.split("/api", 1)[-1].split("?", 1)[0]

            if path == "/auth/me":
                route.fulfill(
                    status=200,
                    content_type="application/json",
                    json={
                        "success": True,
                        "user": {
                            "id": "demo-user",
                            "email": "demo@example.test",
                            "name": "Демо",
                            "session_kind": "demo",
                            "demo_mode": True,
                            "demo_scope_business_id": "demo-business",
                            "demo_room_slug": "demo-room",
                        },
                        "businesses": [
                            {
                                "id": "demo-business",
                                "name": "Рога и копыта",
                                "subscription_tier": "demo",
                                "subscription_status": "active",
                            }
                        ],
                    },
                )
                return

            if path == "/guided-tours/roga-i-kopyta-v1/progress" and request.method == "GET":
                route.fulfill(
                    status=200,
                    content_type="application/json",
                    json={
                        "success": True,
                        "progress": {
                            "status": "not_started",
                            "step_key": "welcome",
                            "completed_steps": [],
                        },
                    },
                )
                return

            if path == "/guided-tours/roga-i-kopyta-v1/progress" and request.method == "PUT":
                progress_save_requests.append((request.method, path))
                if len(progress_save_requests) == 2:
                    route.fulfill(
                        status=502,
                        content_type="text/html",
                        body="<html><body><h1>502 Bad Gateway</h1></body></html>",
                    )
                    return
                route.fulfill(status=200, content_type="application/json", json={"success": True})
                return

            if path == "/guided-tours/roga-i-kopyta-v1/events":
                route.fulfill(status=201, content_type="application/json", json={"success": True})
                return

            if path == "/operator/conversations/current":
                route.fulfill(
                    status=200,
                    content_type="application/json",
                    json={"messages": [], "conversation": None},
                )
                return

            route.fulfill(status=200, content_type="application/json", json={"success": True})

        guard_browser_requests(page, port, handle_api)
        page.goto(app_url, wait_until="domcontentloaded")

        start_button = page.get_by_role("button", name="Начать знакомство")
        expect(start_button).to_be_visible()
        with page.expect_response(
            lambda response: response.request.method == "PUT"
            and response.url.split("/api", 1)[-1].split("?", 1)[0] == "/guided-tours/roga-i-kopyta-v1/progress"
            and response.status == 200,
            timeout=5_000,
        ):
            start_button.click()

        step_indicator = page.get_by_text(re.compile(r"^Шаг 2 из [1-9]\d*$"))
        expect(step_indicator).to_be_visible()
        total_steps = int(step_indicator.inner_text().split()[-1])
        assert total_steps >= 3
        with page.expect_response(
            lambda response: response.request.method == "PUT"
            and response.url.split("/api", 1)[-1].split("?", 1)[0] == "/guided-tours/roga-i-kopyta-v1/progress"
            and response.status == 502,
            timeout=5_000,
        ):
            page.get_by_role("button", name="Дальше").click()

        rendered_step = page.get_by_text(re.compile(r"^Шаг \d+ из \d+$"))
        assert not page_errors, f"Unexpected unhandled errors: {page_errors}"
        expect(rendered_step).to_have_text(f"Шаг 3 из {total_steps}")
        expect(page.get_by_text("Не удалось сохранить прогресс. Попробуйте ещё раз.", exact=True)).to_have_count(0)
        assert progress_save_requests == [
            ("PUT", "/guided-tours/roga-i-kopyta-v1/progress"),
            ("PUT", "/guided-tours/roga-i-kopyta-v1/progress"),
        ]
        local_progress = page.evaluate("Object.values(sessionStorage).find(value => value.includes('today-overview'))")
        assert local_progress

        context.close()
        browser.close()
