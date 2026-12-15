from datetime import datetime, timedelta, timezone

import pytest

from scripts.plan_registry_refresh import identify, plan


NOW = datetime(2026, 12, 14, 22, tzinfo=timezone.utc)
YA = "https://yandex.ru/maps/org/123456789/"
DG = "https://2gis.ru/spb/firm/70000001057582525"
GO = "https://www.google.com/maps?cid=12345678901234567"


def profile(pid="p", loc="l", url=YA):
    return pid, loc, url, True, False


def card(days, pid="p", url=YA, rating=4.1):
    return "l", pid, url, NOW - timedelta(days=days), rating, 15, True


@pytest.mark.parametrize("url", [
    "https://yandex.ru.example.com/maps/org/123456789/",
    "https://yandex.ru@elsewhere.test/maps/org/123456789/",
    "https://2gis.ru/spb/branches/70000001057582525",
    "https://www.google.com/maps/search/?query=restaurant",
    "https://www.google.com/maps?cid=123456789&cid=123456788",
    "https://[broken", None,
])
def test_unverified_urls(url):
    assert identify(url) is None


def test_same_branch_different_platforms_and_time_cutoff():
    rows, _ = plan([profile(), profile("d","l",DG), profile("g","l",GO)],
                   [card(35), card(2, None), card(30,"d",DG)], set(), NOW)
    result = {r[0]: r for r in rows}
    assert result["Яндекс Карты"][4] == 2
    assert result["Яндекс Карты"][-2:] == ["Снимок за 30 дней", ""]
    assert result["Google Maps"][-2] == "Первый снимок"
    assert "2026-12-15" <= result["Google Maps"][-1] <= "2027-01-13"
    assert result["2ГИС"][-2] == "Повторить"
    assert "2026-12-15" <= result["2ГИС"][-1] <= "2027-01-13"


def test_duplicate_across_branches_and_multiple_profiles():
    rows, issues = plan([profile(),profile("d","two",YA),
                         profile("x","other",DG),profile("y","other",DG)], [], set(), NOW)
    assert not rows and issues["shared_card"] == 2 and issues["multiple_profiles"] == 1


def test_wrong_link_does_not_hide_a_pending_first_snapshot():
    rows, _ = plan([profile()], [card(3,"unrelated"),card(1,"p",DG),card(-1)],set(),NOW)
    assert rows[0][-2] == "Первый снимок" and rows[0][4] == 0


def test_wait_for_existing_queue_and_unavailable():
    assert plan([profile()], [], {"l"}, NOW)[0][0][-1] == ""
    assert plan([("p","l",YA,True,True)], [], set(), NOW)[0][0][-1] == ""


def test_yandex_slugs_and_numeric_google_variants():
    assert identify("https://yandex.com/maps/org/studio/123456789/reviews/?utm=x") == identify(YA)
    assert identify("https://www.google.com/maps/place/abc/data=!1s0x92:0xabcdef01!2s") == identify("https://www.google.com/maps?cid=2882400001")


@pytest.mark.parametrize("evidence", [
    [("l", YA, True)], [(None, YA, False)], [("another", YA, False)],
    [("l", "https://yandex.ru/maps/org/987654321/", False)],
])
def test_rejected_unassigned_or_conflicting_identity(evidence):
    assert not plan([profile()], [], set(), NOW, evidence)[0]


def test_url_and_external_id_must_agree():
    assert not plan([profile() + ("999999999",)], [], set(), NOW)[0]


def test_day_is_stable_when_plan_runs_again():
    day = plan([profile()], [], set(), NOW)[0][0][-1]
    tomorrow = plan([profile()], [], set(), NOW + timedelta(days=1))[0][0][-1]
    assert (datetime.fromisoformat(tomorrow) - datetime.fromisoformat(day)).days in (0, 30)
