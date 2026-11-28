
"""Requirements-agent boundary; LLM interpretation is injected, never fabricated."""

from __future__ import annotations

from typing import Protocol

from ogwusearch_ai.agents.contracts import RequirementsAgentResult


class RequirementsInterpreter(Protocol):
    """Provider-neutral natural-language interpretation interface."""

    async def interpret(self, request: str) -> RequirementsAgentResult: ...


class RequirementsAgent:
    """Thin agent that validates provider output and preserves uncertainty."""

    def __init__(self, interpreter: RequirementsInterpreter) -> None:
        self._interpreter = interpreter

    async def run(self, request: str) -> RequirementsAgentResult:
        if not request.strip():
            return RequirementsAgentResult(
                readiness="needs_clarification",
                clarification_questions=(),
                rationale="A circuit request is required before requirements can be assessed.",
            )

        result = await self._interpreter.interpret(request)

        if result.readiness == "ready" and result.clarification_questions:
            raise ValueError(
                "Ready requirements cannot contain blocking clarification questions."
            )

        if result.readiness == "needs_clarification" and not result.clarification_questions:
            raise ValueError(
                "Clarification status requires at least one explicit question."
            )

        return result
