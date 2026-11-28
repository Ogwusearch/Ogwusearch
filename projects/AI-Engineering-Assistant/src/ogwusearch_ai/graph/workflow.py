"""Build an injectable LangGraph workflow with explicit clarification and approval gates."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Literal

from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph

from ogwusearch_ai.agents.contracts import RequirementsAgentResult
from ogwusearch_ai.graph.state import EngineeringAgentState

RequirementsRunner = Callable[[str], Awaitable[RequirementsAgentResult]]


async def _requirements_node(
    state: EngineeringAgentState, *, run_requirements: RequirementsRunner
) -> dict[str, object]:
    result = await run_requirements(state.get("user_request", ""))
    return {
        "readiness": result.readiness,
        "requirements": result.normalized_requirements,
        "clarification_questions": [
            q.model_dump(mode="json") for q in result.clarification_questions
        ],
        "messages": [result.rationale],
    }


def _route_readiness(state: EngineeringAgentState) -> Literal["clarify", "review", "fail"]:
    readiness = state.get("readiness")
    if readiness == "ready":
        return "review"
    if readiness == "needs_clarification":
        return "clarify"
    return "fail"


def _clarification_node(state: EngineeringAgentState) -> dict[str, object]:
    return {
        "workflow_status": "clarification_required",
        "messages": [
            "Workflow paused: answer the clarification questions before design work proceeds."
        ],
    }


def _review_gate_node(state: EngineeringAgentState) -> dict[str, object]:
    # This is a gate, not an approval. A human decision must arrive separately.
    return {
        "workflow_status": "awaiting_engineer_review",
        "messages": [
            "Requirements are ready. Explicit engineer review is required before design execution."
        ],
    }


def _invalid_node(state: EngineeringAgentState) -> dict[str, object]:
    return {
        "workflow_status": "failed",
        "error": "Requirements were assessed as invalid; no design or calculation was started.",
    }


def build_engineering_graph(
    *, run_requirements: RequirementsRunner
) -> CompiledStateGraph[
    EngineeringAgentState,
    None,
    EngineeringAgentState,
    EngineeringAgentState,
]:
    """Compile the graph with the requirements provider injected by the application container."""
    builder = StateGraph(EngineeringAgentState)
    async def requirements_node(state: EngineeringAgentState) -> dict[str, object]:
        return await _requirements_node(state, run_requirements=run_requirements)

    builder.add_node("requirements", requirements_node)
    builder.add_node("clarification", _clarification_node)
    builder.add_node("review_gate", _review_gate_node)
    builder.add_node("invalid", _invalid_node)
    builder.add_edge(START, "requirements")
    builder.add_conditional_edges(
        "requirements",
        _route_readiness,
        {"clarify": "clarification", "review": "review_gate", "fail": "invalid"},
    )
    builder.add_edge("clarification", END)
    builder.add_edge("review_gate", END)
    builder.add_edge("invalid", END)
    return builder.compile()
