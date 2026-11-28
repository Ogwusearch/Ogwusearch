"""Settings validation tests."""

import pytest
from pydantic import SecretStr, ValidationError

from ogwusearch_ai.config.settings import Settings


def test_settings_defaults_are_local_and_safe() -> None:
    settings = Settings(_env_file=None)
    assert settings.environment == "local"
    assert settings.request_timeout_seconds == 30.0
    assert settings.engineering_api_base_url is None
    assert settings.engineering_api_token is None


def test_settings_reject_invalid_environment() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, environment="unknown")  # type: ignore[arg-type]


def test_settings_reject_non_positive_timeout() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, request_timeout_seconds=0)


def test_settings_require_api_url_and_token_together() -> None:
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            engineering_api_base_url="http://127.0.0.1:3000",
        )


def test_settings_accept_complete_local_engineering_api_configuration() -> None:
    settings = Settings(
        _env_file=None,
        engineering_api_base_url="http://127.0.0.1:3000",
        engineering_api_token=SecretStr("issued-local-token"),
    )
    assert str(settings.engineering_api_base_url).startswith("http://127.0.0.1:3000")
    assert "issued-local-token" not in repr(settings)


def test_production_engineering_api_requires_https() -> None:
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            environment="production",
            engineering_api_base_url="http://engineering-api.example.com",
            engineering_api_token=SecretStr("production-token"),
        )
