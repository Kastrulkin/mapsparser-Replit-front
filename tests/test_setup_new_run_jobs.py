from unittest.mock import patch

from services import initial_business_setup as setup, initial_setup_opportunities as opportunities


def test_new_setup_does_not_adopt_completed_jobs_from_previous_setup():
    jobs = {}

    def enqueue(_cursor, *, idempotency_key, **_kwargs):
        return jobs.setdefault(idempotency_key, {"id": str(len(jobs) + 1), "status": "queued"})

    def setup_row():
        return {"business_id": "test-business", "revision": 1, "data": {"sources": {}}}

    def queue_setup(row):
        site = setup.register_source(row, "https://clinic.example/")
        social = setup.register_source(row, "https://vk.ru/example_clinic")
        setup.queue_source(None, row, "person", site)
        setup.queue_source(None, row, "person", social)
        setup.queue_draft(None, row, "person")
        setup._queue_photos(None, row, "person")
        opportunities.queue(None, row, {"city": "Ижевск", "address": "Улица, 1"}, "person")
        data = row["data"]
        return (
            data["sources"][site]["job_id"], data["sources"][social]["job_id"],
            data["draft_job"]["id"], data["photo_job"]["id"], data["opportunities"]["job_id"],
        )

    with patch("services.operator_async_jobs.create_operator_async_job", side_effect=enqueue), \
         patch("services.initial_setup_opportunities.create_operator_async_job", side_effect=enqueue), \
         patch.object(setup, "read_business", return_value={"name": "Клиника"}):
        first = queue_setup(setup_row())
        for job in jobs.values():
            job["status"] = "completed"
        second = queue_setup(setup_row())

    assert len(set(first)) == 5
    assert len(set(second)) == 5
    assert set(first).isdisjoint(second), "A reset reused previously completed jobs"


def test_repeated_delivery_within_one_setup_keeps_idempotency():
    from copy import deepcopy

    row = {"business_id": "test-business", "revision": 1, "data": {"sources": {}}}
    key = setup.register_source(row, "https://clinic.example/")
    with patch("services.operator_async_jobs.create_operator_async_job",
               return_value={"id": "job", "status": "queued"}) as enqueue:
        setup.queue_source(None, row, "person", key)
        setup.queue_source(None, row, "person", key)
        assert enqueue.call_count == 1
        copied_row = deepcopy(row)
        row["data"]["sources"][key]["status"] = "unavailable"
        copied_row["data"]["sources"][key]["status"] = "unavailable"
        setup.queue_source(None, row, "person", key, retry=True)
        setup.queue_source(None, copied_row, "person", key, retry=True)
        calls = enqueue.call_args_list
        assert calls[0].kwargs["idempotency_key"] != calls[1].kwargs["idempotency_key"]
        assert calls[1].kwargs["idempotency_key"] == calls[2].kwargs["idempotency_key"]


def test_saved_map_budget_status_and_failed_legacy_job_are_visible():
    row = {"business_id": "test-business", "data": {"opportunities": {
        "status": "ready", "city": "Ижевск", "has_location": True, "gap_reported": True,
    }}}
    with patch.object(setup, "setup_map_read_budget_used", return_value=True):
        result = setup._opportunity_summary(None, row, {})
    assert result["map_search_budget_used"] is True
    assert result["partner_count"] == 0
    assert result["gap_reported"] is True
    row["data"]["opportunities"].update(status="queued", job_id="finished-old-job", phase="database")
    assert setup._opportunity_summary(None, row, {"finished-old-job": "completed"})["status"] == "failed"
    assert setup._opportunity_summary(None, row, {"finished-old-job": "running"})["status"] == "running"
