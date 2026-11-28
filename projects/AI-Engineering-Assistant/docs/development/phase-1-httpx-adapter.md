# Phase 1: Python HTTPX circuit-engine adapter

## Verified TypeScript API contract

The inspected `services/engineering-api/src/http/server.ts` defines these routes:

- `POST /api/v1/circuits/validate`
- `POST /api/v1/circuits/analyze/dc`

Both require an `Authorization: Bearer <access-token>` header. The TypeScript API calls
`validateCircuit()` and `solveLinearDcCircuit()` directly and returns their results as
JSON. API errors use `{ "error": { "code", "message", "requestId" } }` and responses
include `x-request-id`.

## Configuration

Set both variables in the assistant project's local `.env` file:

```dotenv
OGWUSEARCH_ENGINEERING_API_BASE_URL=http://127.0.0.1:3000
OGWUSEARCH_ENGINEERING_API_TOKEN=<access-token-issued-by-your-auth-provider>
```

The URL must be the service origin/root, not an endpoint URL. Production settings reject
plain HTTP and require HTTPS. Do not commit `.env` or put a real token in source control.
The included `StaticBearerTokenProvider` only transports an already-issued token; it does
not authenticate users, issue tokens, refresh sessions, or implement an authorization
policy. A refresh-capable provider can be injected through `BearerTokenProvider`.

## Explicit composition and lifecycle

The application container remains fail-closed unless a circuit engine is explicitly
injected. The process composition root owns the HTTPX client lifecycle:

```python
from ogwusearch_ai.application.container import build_container
from ogwusearch_ai.config.settings import get_settings
from ogwusearch_ai.domain.errors import IntegrationNotConfigured
from ogwusearch_ai.infrastructure.ogwusearch.httpx_circuit_engine import (
    HttpxCircuitEngine,
    StaticBearerTokenProvider,
    create_engine_api_http_client,
)

settings = get_settings()
if settings.engineering_api_token is None:
    raise IntegrationNotConfigured("Engineering API credentials are not configured.")

client = create_engine_api_http_client(settings)
engine = HttpxCircuitEngine(
    client,
    StaticBearerTokenProvider(settings.engineering_api_token),
)
container = build_container(circuit_engine=engine)

# Use the container from your async application lifespan. At shutdown:
# await client.aclose()
# Use container.circuit_engine_operations.validate(circuit) and
# container.circuit_engine_operations.solve_linear_dc(circuit).
```

`Settings` validates that URL and token are either both configured or both absent. The
HTTPX client is caller-owned and must be closed during process shutdown. The adapter
requests an access token for each operation, sends camelCase JSON, validates the response
against the Pydantic wire contract, and preserves a solver failure as a typed failure.
It maps transport timeouts/network errors and HTTP error envelopes to explicit exceptions.
It does not retry engineering operations automatically.

## Tests and verification

The HTTPX tests use `httpx.MockTransport`; they verify URL, method, bearer header,
serialized TypeScript-compatible body, successful validation/analysis response parsing,
solver failure preservation, authorization errors, timeouts, and malformed responses.
They do not claim that the live TypeScript API or production auth provider has been
launched. Run:

```bash
uv sync --extra dev
uv run pytest -v
uv run ruff check .
uv run mypy
uv run ogwusearch-ai doctor
```

`doctor` reports `CONFIGURED (connectivity not verified)` when URL and token settings
exist. This is configuration status, not proof of a successful network request.

## Production prerequisites

- Run the TypeScript API in a host process with concrete `AuthenticationService` and
  `AuthorizationService` providers.
- Obtain the access token from the real authentication provider.
- Use HTTPS in production and store the token in a secrets manager/environment injection.
- Add end-to-end tests against the running API and actual auth/authorization adapters.
- Add a rotation-capable bearer-token provider if token lifetime/refresh requires it.
