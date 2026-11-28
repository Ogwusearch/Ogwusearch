"""Shared pytest fixtures."""

import pytest

from ogwusearch_ai.contracts.engineering import EngineRequest


@pytest.fixture
def sample_engine_request() -> EngineRequest:
    return EngineRequest(
        engine="circuit-engine",
        operation="validate-circuit",
        payload={"circuit_id": "fixture-circuit", "nodes": ["0", "n1"]},
    )
