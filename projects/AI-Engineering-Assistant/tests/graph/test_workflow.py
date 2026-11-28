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


def test_invalid_requirements_fail_closed() -> None:
    async def requirements(_: str) -> RequirementsAgentResult:
        return RequirementsAgentResult(readiness="invalid", rationale="Contradictory constraints.")

    graph = build_engineering_graph(run_requirements=requirements)
    result = asyncio.run(graph.ainvoke({"request_id": "r3", "user_request": "Design"}))
    assert result["workflow_status"] == "failed"
    assert "no design" in result["error"]
