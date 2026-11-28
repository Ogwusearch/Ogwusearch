from __future__ import annotations

import asyncio

from ogwusearch_ai.agents.contracts import ClarificationQuestion, RequirementsAgentResult
from ogwusearch_ai.graph.workflow import build_engineering_graph


def test_incomplete_requirements_route_to_clarification() -> None:
    async def requirements(_: str) -> RequirementsAgentResult:
        return RequirementsAgentResult(
            readiness="needs_clarification",
            clarification_questions=(ClarificationQuestion(
                key="voltage", question="What is the voltage?", reason="Required input."
            ),),
            rationale="Voltage is missing.",
        )

    graph = build_engineering_graph(run_requirements=requirements)
    result = asyncio.run(graph.ainvoke({"request_id": "r1", "user_request": "Design a circuit"}))
    assert result["workflow_status"] == "clarification_required"
    assert len(result["clarification_questions"]) == 1


def test_ready_requirements_stop_at_human_review_gate() -> None:
    async def requirements(_: str) -> RequirementsAgentResult:
        return RequirementsAgentResult(
            readiness="ready",
            normalized_requirements={"analysis_type": "linear_dc"},
            rationale="All required inputs were supplied.",
        )

    graph = build_engineering_graph(run_requirements=requirements)
    result = asyncio.run(
        graph.ainvoke({"request_id": "r2", "user_request": "Analyze this circuit"})
    )
    assert result["workflow_status"] == "awaiting_engineer_review"
    assert "approval" not in result


def test_oversized_user_request_is_rejected_before_agent_execution() -> None:
    calls = 0

    async def requirements(_: str) -> RequirementsAgentResult:
        nonlocal calls
        calls += 1
        return RequirementsAgentResult(readiness="ready", rationale="Should not run.")

    graph = build_engineering_graph(run_requirements=requirements)
    result = asyncio.run(
        graph.ainvoke({"request_id": "r4", "user_request": "x" * 10_001})
    )

    assert result["workflow_status"] == "failed"
    assert "maximum permitted length" in result["error"]
    assert calls == 0


def test_external_approval_field_cannot_bypass_engineer_review() -> None:
    calls = 0

    async def requirements(_: str) -> RequirementsAgentResult:
        nonlocal calls
        calls += 1
        return RequirementsAgentResult(
            readiness="ready",
            normalized_requirements={"analysis_type": "linear_dc"},
            rationale="Requirements are ready.",
        )

    graph = build_engineering_graph(run_requirements=requirements)
    result = asyncio.run(
        graph.ainvoke(
            {
                "request_id": "r5",
                "user_request": "Analyze circuit",
                "approval": {"approved": "yes"},
            }
        )
    )

    assert calls == 1
    assert result["workflow_status"] == "awaiting_engineer_review"
    assert result.get("approval") is None
