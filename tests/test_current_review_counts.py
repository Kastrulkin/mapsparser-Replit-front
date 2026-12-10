from flask import Flask

from api import external_accounts_api
from services.current_reviews import current_unique_reviews


def review(identity, **changes):
    row = {
        "id": identity, "business_id": "business-1", "source": "yandex_maps",
        "external_review_id": identity, "author_name": "Ирина",
        "text": "Отличный концерт", "published_at": "2026-12-10T12:00:00",
        "response_text": None, "is_current": True,
    }
    row.update(changes)
    return row


def test_archive_is_excluded_and_legacy_null_is_current():
    rows = [review("old", is_current=False), review("current", is_current=None)]
    assert [r["id"] for r in current_unique_reviews(rows)] == ["current"]


def test_provider_alias_duplicate_keeps_published_response():
    rows = [review("a", external_review_id="provider-1"),
            review("b", external_review_id="provider-1", source="yandex_business", response_text="Спасибо!")]
    assert [r["id"] for r in current_unique_reviews(rows)] == ["b"]


def test_same_author_text_day_merges_changed_import_ids():
    rows = [review("native"), review("cabinet", source="apify_yandex", text="  Отличный\nконцерт ", reply_draft_id="saved")]
    assert [r["id"] for r in current_unique_reviews(rows)] == ["cabinet"]


def test_independent_locations_platforms_authors_and_dates_survive():
    rows = [review("a"), review("b", business_id="business-2"),
            review("c", source="google_maps"), review("d", author_name="Ольга"),
            review("e", published_at="2026-12-09"),
            review("f", author_profile_url="https://example.test/another-irina")]
    assert len(current_unique_reviews(rows)) == 6


def test_anonymous_or_undated_matching_text_is_not_enough_to_merge():
    rows = [review("a", author_name="Анонимный пользователь"),
            review("b", author_name="Анонимный пользователь"),
            review("c", published_at=None), review("d", published_at=None)]
    assert len(current_unique_reviews(rows)) == 4


def test_transitive_provider_and_content_duplicates_form_one_review():
    rows = [review("a", external_review_id="same", author_name="Анонимный пользователь"),
            review("b", external_review_id="same"), review("c", source="yandex_business")]
    assert len(current_unique_reviews(rows)) == 1


class Cursor:
    def __init__(self, rows):
        self.rows = rows
        self.one = None
        self.many = []
        self.description = []

    def execute(self, query, params=None):
        query = " ".join(query.lower().split())
        self.one, self.many = None, []
        if "information_schema.tables" in query:
            self.many = [{"table_name": "externalbusinessstats"}, {"table_name": "externalbusinessreviews"}]
        elif "to_regclass" in query:
            self.one = {"to_regclass": "externalbusinessreviews"}
        elif "select id, network_id, owner_id, name from businesses" in query:
            self.one = {"id": "business-1", "network_id": None, "owner_id": "owner", "name": "Business"}
        elif "from externalbusinessstats" in query:
            self.many = [{"business_id": "business-1", "reviews_total": 271, "rating": 5.0, "date": None}]
        elif "from externalbusinessreviews" in query:
            self.many = self.rows
        elif "from cards" in query:
            self.many = [{"reviews_count": 271, "overview": {"snapshot_type": "full"}}]

    def fetchone(self):
        return self.one

    def fetchall(self):
        return list(self.many)


def client(monkeypatch, rows):
    class Database:
        def __init__(self):
            self.conn = self

        def cursor(self):
            return Cursor(rows)

        def close(self):
            pass

    monkeypatch.setattr(external_accounts_api, "DatabaseManager", Database)
    monkeypatch.setattr(external_accounts_api, "verify_session", lambda _: {"user_id": "owner"})
    monkeypatch.setattr(external_accounts_api, "verify_business_access", lambda *_: (True, "owner"))
    monkeypatch.setattr(external_accounts_api, "get_capability_access", lambda *_args, **_kwargs: {"allowed": True})
    app = Flask(__name__)
    app.register_blueprint(external_accounts_api.external_accounts_bp)
    return app.test_client()


def test_summary_counts_only_unique_current_reviews_and_trims_response(monkeypatch):
    rows = [review("a"), review("b", source="yandex_business", response_text="Спасибо!"),
            review("c", author_name="Ольга", response_text=" \n "), review("archive", is_current=False)]
    response = client(monkeypatch, rows).get("/api/business/business-1/external/summary", headers={"Authorization": "Bearer synthetic"})
    assert response.status_code == 200
    payload = response.get_json()
    assert (payload["reviews_total"], payload["reviews_with_response"], payload["reviews_without_response"]) == (2, 1, 1)


def test_zero_current_reviews_never_resurrects_old_statistic(monkeypatch):
    response = client(monkeypatch, [review("old", is_current=False)]).get(
        "/api/business/business-1/external/summary", headers={"Authorization": "Bearer synthetic"})
    payload = response.get_json()
    assert payload["reviews_total"] == payload["reviews_with_response"] == payload["reviews_without_response"] == 0


def test_review_list_and_header_agree_on_duplicates_and_whitespace(monkeypatch):
    rows = [review("a"), review("b", source="yandex_business", response_text="Спасибо!"),
            review("c", author_name="Ольга", response_text=" \n "), review("archive", is_current=False)]
    api = client(monkeypatch, rows)
    headers = {"Authorization": "Bearer synthetic"}
    listing = api.get("/api/business/business-1/external/reviews", headers=headers)
    assert listing.status_code == 200
    summary = api.get("/api/business/business-1/external/summary", headers=headers).get_json()
    items = listing.get_json()["reviews"]
    assert summary["reviews_total"] == len(items) == 2
    assert summary["reviews_with_response"] == sum(r["has_response"] for r in items) == 1
