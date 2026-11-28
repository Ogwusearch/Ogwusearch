"""HTTPX client configuration tests."""

import asyncio

import pytest
from pydantic import SecretStr

from ogwusearch_ai.config.settings import Settings
from ogwusearch_ai.domain.errors import IntegrationNotConfigured
from ogwusearch_ai.infrastructure.ogwusearch.httpx_circuit_engine import (
    create_engine_api_http_client,
)


def test_http_client_factory_requires_explicit_endpoint_and_token() -> None:
    settings = Settings(_env_file=None)
    with pytest.raises(IntegrationNotConfigured):
        create_engine_api_http_client(settings)


def test_http_client_factory_uses_configured_service_origin_and_timeout() -> None:
    settings = Settings(
        _env_file=None,
        engineering_api_base_url="http://127.0.0.1:4317",
        engineering_api_token=SecretStr("test-issued-token"),
        request_timeout_seconds=17,
    )
    client = create_engine_api_http_client(settings)
    try:
        assert str(client.base_url).rstrip("/") == "http://127.0.0.1:4317"
        assert client.timeout.read == 17
    finally:
        asyncio.run(client.aclose())
