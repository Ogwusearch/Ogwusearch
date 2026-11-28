"""Domain and application boundary exceptions."""


class OgwusearchAIError(Exception):
    """Base exception for this application."""


class IntegrationNotConfigured(OgwusearchAIError):
    """Raised when a deterministic-engine adapter has not been configured."""


class EngineContractViolation(OgwusearchAIError):
    """Raised when an adapter violates the agreed request/response contract."""
