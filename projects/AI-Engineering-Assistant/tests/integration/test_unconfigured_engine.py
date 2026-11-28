"""Safety tests for the default, non-production integration adapter."""

import asyncio

import pytest

from ogwusearch_ai.contracts.engineering import EngineRequest
from ogwusearch_ai.domain.errors import IntegrationNotConfigured
from ogwusearch_ai.infrastructure.ogwusearch.unconfigured_engine import (
    UnconfiguredEngineeringEngine,
)


def test_unconfigured_adapter_fails_closed() -> None:
    request = EngineRequest(
        engine="circuit-engine", operation="solve", payload={"circuit": "opaque"}
    )
    with pytest.raises(IntegrationNotConfigured, match="not configured"):
        asyncio.run(UnconfiguredEngineeringEngine().execute(request))
