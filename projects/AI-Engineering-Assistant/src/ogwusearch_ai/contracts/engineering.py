"""Opaque, typed envelope for calls to authoritative engineering engines.

The payload is intentionally not a Python copy of TypeScript circuit/calculation schemas.
It must be replaced or narrowed only after the real TypeScript public contracts are inspected.
"""

from __future__ import annotations

from datetime import UTC, datetime
from enum import StrEnum
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field, JsonValue

JSONValue = JsonValue
JSONObject = dict[str, JsonValue]


class ExecutionStatus(StrEnum):
    SUCCEEDED = "succeeded"
    FAILED = "failed"


class EngineRequest(BaseModel):
    """Transport-neutral request envelope; payload remains owned by the engine contract."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    request_id: UUID = Field(default_factory=uuid4)
    engine: str = Field(min_length=1)
    operation: str = Field(min_length=1)
    payload: JSONObject
    requested_at: datetime = Field(default_factory=lambda: datetime.now(UTC))


class EngineResult(BaseModel):
    """Unmodified engine outcome plus provenance and diagnostic metadata."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    request_id: UUID
    engine: str = Field(min_length=1)
    status: ExecutionStatus
    output: JSONValue | None = None
    engine_version: str | None = None
    adapter_version: str | None = None
    completed_at: datetime | None = None
    warnings: tuple[str, ...] = ()
    errors: tuple[str, ...] = ()
    assumptions: tuple[JSONObject, ...] = ()
    trace: tuple[JSONObject, ...] = ()
    metadata: JSONObject = Field(default_factory=dict)
