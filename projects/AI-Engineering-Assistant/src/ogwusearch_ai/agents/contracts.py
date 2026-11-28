"""Typed contracts shared by the agent workflow."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class AgentMessage(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    role: Literal["system", "user", "assistant", "tool"]
    content: str = Field(min_length=1)
    name: str | None = None


class ClarificationQuestion(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    key: str = Field(min_length=1)
    question: str = Field(min_length=1)
    reason: str = Field(min_length=1)
    required: bool = True


class RequirementsAgentResult(BaseModel):
    """Agent output; readiness must be grounded in Phase 2 assessment."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    readiness: Literal["ready", "needs_clarification", "invalid"]
    normalized_requirements: dict[str, object] = Field(default_factory=dict)
    clarification_questions: tuple[ClarificationQuestion, ...] = ()
    rationale: str = Field(min_length=1)


class ApprovalDecision(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    decision: Literal["approved", "rejected"]
    reviewer_id: str = Field(min_length=1)
    rationale: str = Field(min_length=1)
    decided_at: str = Field(min_length=1)
