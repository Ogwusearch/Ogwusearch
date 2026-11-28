"""HTTPX adapter for the authoritative TypeScript circuit-engine REST API.

The adapter transports circuit definitions and validates returned wire contracts. It
contains no circuit-analysis formulas and never converts a failed solver result into
success. The supplied ``AsyncClient`` is owned by the caller and must be closed there.
"""

from __future__ import annotations

from typing import Any, Protocol

import httpx
from pydantic import SecretStr, ValidationError

from ogwusearch_ai.config.settings import Settings
from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    CircuitValidationResult,
    LinearDcSolverResult,
    linear_dc_solver_result_adapter,
)
from ogwusearch_ai.domain.errors import (
    EngineContractViolation,
    IntegrationNotConfigured,
)


class BearerTokenProvider(Protocol):
    """Obtains an access token for each call, allowing refresh-capable providers."""

    async def get_access_token(self) -> str:
        """Return a non-empty access token issued by the configured auth provider."""
        ...


class StaticBearerTokenProvider:
    """Simple environment/configuration-backed provider for a pre-issued access token.

    This class does not issue, validate, or refresh credentials. Production deployments
    that require rotation should inject a refresh-capable ``BearerTokenProvider``.
    """

    def __init__(self, token: SecretStr) -> None:
        if not token.get_secret_value().strip():
            raise ValueError("Engineering API access token must not be empty.")
        self._token = token

    async def get_access_token(self) -> str:
        return self._token.get_secret_value()


class EngineeringApiUnavailable(RuntimeError):
    """The API could not be reached or did not respond before the HTTPX timeout."""


class EngineeringApiRequestError(RuntimeError):
    """The API returned a non-2xx response with its structured error information."""

    def __init__(
        self,
        *,
        status_code: int,
        code: str,
        message: str,
        request_id: str | None,
    ) -> None:
        super().__init__(f"Engineering API returned HTTP {status_code}: {code}: {message}")
        self.status_code = status_code
        self.code = code
        self.message = message
        self.request_id = request_id


def create_engine_api_http_client(settings: Settings) -> httpx.AsyncClient:
    """Create an HTTPX client from validated settings.

    The returned client is owned by the caller and must be closed with ``async with``
    or ``await client.aclose()``. The API base URL must be the service origin/root,
    because the REST paths are absolute paths rooted at ``/api/v1``.
    """

    if settings.engineering_api_base_url is None or settings.engineering_api_token is None:
        raise IntegrationNotConfigured(
            "Set OGWUSEARCH_ENGINEERING_API_BASE_URL and "
            "OGWUSEARCH_ENGINEERING_API_TOKEN to configure the TypeScript API."
        )

    base_url = str(settings.engineering_api_base_url).rstrip("/")
    return httpx.AsyncClient(
        base_url=base_url,
        timeout=httpx.Timeout(settings.request_timeout_seconds),
        headers={"accept": "application/json"},
        follow_redirects=False,
    )


class HttpxCircuitEngine:
    """Delegates circuit validation and DC analysis to the TypeScript REST service."""

    def __init__(
        self,
        client: httpx.AsyncClient,
        token_provider: BearerTokenProvider,
    ) -> None:
        self._client = client
        self._token_provider = token_provider

    async def validate_circuit(
        self,
        circuit: CircuitDefinition,
    ) -> CircuitValidationResult:
        payload = await self._post_json(
            "/api/v1/circuits/validate",
            circuit,
        )
        try:
            return CircuitValidationResult.model_validate(payload)
        except ValidationError as exc:
            raise EngineContractViolation(
                "The engineering API validation response does not match the "
                "inspected CircuitValidationResult contract."
            ) from exc

    async def solve_linear_dc_circuit(
        self,
        circuit: CircuitDefinition,
    ) -> LinearDcSolverResult:
        payload = await self._post_json(
            "/api/v1/circuits/analyze/dc",
            circuit,
        )
        try:
            return linear_dc_solver_result_adapter.validate_python(payload)
        except ValidationError as exc:
            raise EngineContractViolation(
                "The engineering API DC solver response does not match the "
                "inspected LinearDcSolverResult contract."
            ) from exc

    async def _post_json(
        self,
        path: str,
        circuit: CircuitDefinition,
    ) -> Any:
        token = await self._token_provider.get_access_token()
        if not token.strip():
            raise IntegrationNotConfigured("The bearer-token provider returned an empty token.")

        request_body = circuit.model_dump(
            mode="json",
            by_alias=True,
            exclude_unset=True,
        )

        try:
            response = await self._client.post(
                path,
                json=request_body,
                headers={"authorization": f"Bearer {token}"},
            )
        except httpx.TimeoutException as exc:
            raise EngineeringApiUnavailable(
                "The engineering API request timed out."
            ) from exc
        except httpx.RequestError as exc:
            raise EngineeringApiUnavailable(
                "The engineering API could not be reached."
            ) from exc

        if not 200 <= response.status_code < 300:
            raise self._request_error(response, token)

        try:
            return response.json()
        except ValueError as exc:
            raise EngineContractViolation(
                "The engineering API returned a successful response that was not valid JSON."
            ) from exc

    @staticmethod
    def _request_error(
        response: httpx.Response,
        token: str,
    ) -> EngineeringApiRequestError:
        code = "ENGINEERING_API_HTTP_ERROR"
        message = "The engineering API rejected the request."
        request_id = response.headers.get("x-request-id")

        try:
            payload = response.json()
        except ValueError:
            payload = None

        if isinstance(payload, dict):
            error = payload.get("error")
            if isinstance(error, dict):
                candidate_code = error.get("code")
                candidate_message = error.get("message")
                candidate_request_id = error.get("requestId")
                if isinstance(candidate_code, str) and candidate_code:
                    code = candidate_code
                if isinstance(candidate_message, str) and candidate_message:
                    message = candidate_message
                if isinstance(candidate_request_id, str) and candidate_request_id:
                    request_id = candidate_request_id

        if token:
            code = code.replace(token, "[REDACTED]")
            message = message.replace(token, "[REDACTED]")
            if request_id is not None:
                request_id = request_id.replace(token, "[REDACTED]")

        return EngineeringApiRequestError(
            status_code=response.status_code,
            code=code,
            message=message,
            request_id=request_id,
        )
