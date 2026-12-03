import pytest
from services import operator_tool_billing


def test_paid_tool_loop_charges_once_for_completed_plan(monkeypatch):
    monkeypatch.setattr(operator_tool_billing, "build_paid_action_preflight", lambda *_args, **_kwargs: {"status": "ready"})
    monkeypatch.setattr(
        operator_tool_billing,
        "reserve_paid_action_credits",
        lambda *_args, **_kwargs: {"status": "reserved", "reservation_id": "reservation-1"},
    )
    finalized = []

    def finalize(*_args, **kwargs):
        finalized.append(kwargs)
        return {"status": "charged", "charge_credits": 1}

    monkeypatch.setattr(operator_tool_billing, "finalize_reserved_action_credits", finalize)
    monkeypatch.setattr(
        operator_tool_billing,
        "run_operator_tool_loop",
        lambda **_kwargs: {"status": "completed", "capability": "services.read", "chat_response": "Готово"},
    )

    result = operator_tool_billing.run_paid_operator_tool_loop(
        object(),
        business_id="business-1",
        user_id="user-1",
        message="Проверь каталог",
        conversation_id="conversation-1",
        tools=[],
    )

    assert result["status"] == "completed"
    assert result["charged_credits"] == 1
    assert result["tool_plan_finalization_result"]["status"] == "charged"
    assert finalized[0]["finalization_mode"] == "charge"
    assert finalized[0]["actual_credits"] == 1


def test_paid_tool_loop_releases_reservation_when_provider_fails(monkeypatch):
    monkeypatch.setattr(operator_tool_billing, "build_paid_action_preflight", lambda *_args, **_kwargs: {"status": "ready"})
    monkeypatch.setattr(
        operator_tool_billing,
        "reserve_paid_action_credits",
        lambda *_args, **_kwargs: {"status": "reserved", "reservation_id": "reservation-1"},
    )
    finalized = []

    def finalize(*_args, **kwargs):
        finalized.append(kwargs)
        return {"status": "released", "charge_credits": 0, "release_credits": 1}

    monkeypatch.setattr(operator_tool_billing, "finalize_reserved_action_credits", finalize)
    monkeypatch.setattr(
        operator_tool_billing,
        "run_operator_tool_loop",
        lambda **_kwargs: {
            "status": "blocked",
            "capability": "operator.help",
            "chat_response": "Недоступно",
            "blocked_reasons": ["provider_timeout"],
        },
    )

    result = operator_tool_billing.run_paid_operator_tool_loop(
        object(),
        business_id="business-1",
        user_id="user-1",
        message="Проверь каталог",
        tools=[],
    )

    assert result["credit_charged"] is False
    assert finalized[0]["finalization_mode"] == "release"
    assert finalized[0]["actual_credits"] is None


@pytest.mark.parametrize("failure",[{"status":"blocked","blocked_reasons":["social_post_generation_failed"]},{"status":"blocked","blocked_reasons":["DEEPSEEK_EMPTY_RESPONSE"]},{"status":"error","error_code":"operator_planner_failed"},{"status":"failed","error_code":"empty_response"}])
def test_paid_tool_loop_releases_reservation_for_deepseek_empty_response(monkeypatch,failure):
    monkeypatch.setattr(operator_tool_billing, "build_paid_action_preflight", lambda *_args, **_kwargs: {"status": "ready"})
    monkeypatch.setattr(
        operator_tool_billing,
        "reserve_paid_action_credits",
        lambda *_args, **_kwargs: {"status": "reserved", "reservation_id": "reservation-1"},
    )
    finalized = []

    def finalize(*_args, **kwargs):
        finalized.append(kwargs)
        return {"status": "released", "charge_credits": 0, "release_credits": 1}

    monkeypatch.setattr(operator_tool_billing, "finalize_reserved_action_credits", finalize)
    monkeypatch.setattr(
        operator_tool_billing,
        "run_operator_tool_loop",
        lambda **_kwargs: {
            "status": "blocked",
            "capability": "operator.help",
            "chat_response": "Оператор не смог построить безопасный план действий.",
            **failure,
        },
    )

    result = operator_tool_billing.run_paid_operator_tool_loop(
        object(),
        business_id="business-1",
        user_id="user-1",
        message="Покажи мне сегодняшние посты из контент плана",
        tools=[],
    )

    assert result["credit_charged"] is False
    assert result["charged_credits"] == 0
    assert finalized[0]["finalization_mode"] == "release"
    assert finalized[0]["actual_credits"] is None


def test_paid_tool_loop_releases_reservation_on_unexpected_failure(monkeypatch):
    monkeypatch.setattr(operator_tool_billing, "build_paid_action_preflight", lambda *_args, **_kwargs: {"status": "ready"})
    monkeypatch.setattr(
        operator_tool_billing,
        "reserve_paid_action_credits",
        lambda *_args, **_kwargs: {"status": "reserved", "reservation_id": "reservation-1"},
    )
    finalized = []

    def finalize(*_args, **kwargs):
        finalized.append(kwargs)
        return {"status": "released", "release_credits": 1}

    monkeypatch.setattr(operator_tool_billing, "finalize_reserved_action_credits", finalize)
    monkeypatch.setattr(operator_tool_billing, "run_operator_tool_loop", lambda **_kwargs: (_ for _ in ()).throw(RuntimeError("boom")))

    result = operator_tool_billing.run_paid_operator_tool_loop(
        object(),
        business_id="business-1",
        user_id="user-1",
        message="Проверь каталог",
        tools=[],
    )

    assert result["status"] == "blocked"
    assert result["blocked_reasons"] == ["operator_tool_loop_failed"]
    assert finalized[0]["finalization_mode"] == "release"


def test_insufficient_credit_message_and_action_use_the_response_locale(monkeypatch):
    monkeypatch.setattr(
        operator_tool_billing,
        "build_paid_action_preflight",
        lambda *_args, **_kwargs: {
            "status": "blocked",
            "blocked_reasons": ["insufficient_balance"],
        },
    )

    result = operator_tool_billing.run_paid_operator_tool_loop(
        object(), business_id="business-1", user_id="owner-1",
        message="Check appointments", tools=[], response_locale="es-MX",
    )

    assert result["chat_response"].startswith("No tienes suficientes créditos")
    assert result["ui_actions"][0]["label"] == "Añadir créditos"
    assert result["ui_actions"][0]["href"] == operator_tool_billing.BILLING_URL
    assert result["blocked_reasons"] == ["insufficient_balance"]
    assert result["credit_charged"] is False
