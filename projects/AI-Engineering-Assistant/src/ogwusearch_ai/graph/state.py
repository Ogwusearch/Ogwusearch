"""Typed state for the first LangGraph circuit-assistant workflow."""

from __future__ import annotations

from typing import Annotated, Literal, TypedDict


def _append_messages(left: list[str], right: list[str]) -> list[str]:
    return [*left, *right]


class EngineeringAgentState(TypedDict, total=False):
    request_id: str
    user_request: str
    messages: Annotated[list[str], _append_messages]
    readiness: Literal["ready", "needs_clarification", "invalid"]
    requirements: dict[str, object]
    clarification_questions: list[dict[str, object]]
    workflow_status: Literal[
        "clarification_required", "awaiting_engineer_review", "rejected", "completed", "failed"
    ]
    approval: dict[str, str]
    error: str
