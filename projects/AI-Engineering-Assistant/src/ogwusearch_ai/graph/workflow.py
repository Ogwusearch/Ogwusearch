"""Build an injectable LangGraph workflow with explicit clarification and approval gates."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Literal, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph

from ogwusearch_ai.agents.contracts import RequirementsAgentResult
from ogwusearch_ai.graph.state import EngineeringAgentState

RequirementsRunner = Callable[[str], Awaitable[RequirementsAgentResult]]


class EngineeringWorkflowInput(TypedDict, total=False):
    request_id: str
    user_request: str



MAX_USER_REQUEST_CHARS = 10_000
MAX_REQUEST_ID_CHARS = 128


def _initial_state_error(state: EngineeringAgentState) -> str | None:
    """Validate request fields before invoking the requirements agent."""
    request = state.get("user_request")
    if not isinstance(request, str) or not request.strip():
        return "A non-empty user_request string is required."
    if len(request) > MAX_USER_REQUEST_CHARS:
        return "The user_request exceeds the maximum permitted length."

    request_id = state.get("request_id")
    if request_id is not None and (
        not isinstance(request_id, str)
        or not request_id.strip()
        or len(request_id) > MAX_REQUEST_ID_CHARS
    ):
        return "The request_id is invalid or exceeds the maximum permitted length."

    return None


def _input_guard_node(state: EngineeringAgentState) -> dict[str, object]:
    error = _initial_state_error(state)
    if error is None:
        return {}
    return {
        "workflow_status": "failed",
        "error": error,
        "messages": ["Workflow input rejected before agent execution."],
    }


def _route_input(state: EngineeringAgentState) -> Literal["requirements", "invalid"]:
    if state.get("workflow_status") == "failed":
        return "invalid"
    return "requirements"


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
        "error": state.get("error")
        or "Requirements were assessed as invalid; no design or calculation was started.",
    }


def build_engineering_graph(
    *, run_requirements: RequirementsRunner
) -> CompiledStateGraph[
    EngineeringAgentState,
    None,
    EngineeringWorkflowInput,
    EngineeringAgentState,
]:
    """Compile the graph with the requirements provider injected by the application container."""
    builder = StateGraph(EngineeringAgentState, input_schema=EngineeringWorkflowInput)
    async def requirements_node(state: EngineeringAgentState) -> dict[str, object]:
        return await _requirements_node(state, run_requirements=run_requirements)

    builder.add_node("input_guard", _input_guard_node)
    builder.add_node("requirements", requirements_node)
    builder.add_node("clarification", _clarification_node)
    builder.add_node("review_gate", _review_gate_node)
    builder.add_node("invalid", _invalid_node)
    builder.add_edge(START, "input_guard")
    builder.add_conditional_edges(
        "input_guard",
        _route_input,
        {"requirements": "requirements", "invalid": "invalid"},
    )
    builder.add_conditional_edges(
        "requirements",
        _route_readiness,
        {"clarify": "clarification", "review": "review_gate", "fail": "invalid"},
    )
    builder.add_edge("clarification", END)
    builder.add_edge("review_gate", END)
    builder.add_edge("invalid", END)
    return builder.compile()
