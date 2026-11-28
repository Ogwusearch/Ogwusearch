"""Validated application settings; secrets are never included in settings reprs."""

from functools import lru_cache
from typing import Literal

from pydantic import Field, HttpUrl, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables and an optional .env file."""

    model_config = SettingsConfigDict(
        env_prefix="OGWUSEARCH_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        frozen=True,
    )

    app_name: str = "Ogwusearch AI Engineering Assistant"
    environment: Literal["local", "test", "staging", "production"] = "local"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    request_timeout_seconds: float = Field(default=30.0, gt=0, le=300)
    engineering_api_base_url: HttpUrl | None = None
    engineering_api_token: SecretStr | None = Field(default=None, repr=False)

    @model_validator(mode="after")
    def validate_engineering_api_configuration(self) -> "Settings":
        has_url = self.engineering_api_base_url is not None
        has_token = self.engineering_api_token is not None
        if has_url != has_token:
            raise ValueError(
                "Engineering API configuration requires both "
                "engineering_api_base_url and engineering_api_token."
            )
        if (
            self.environment == "production"
            and self.engineering_api_base_url is not None
            and self.engineering_api_base_url.scheme != "https"
        ):
            raise ValueError("The engineering API must use HTTPS in production.")
        if (
            self.engineering_api_token is not None
            and not self.engineering_api_token.get_secret_value().strip()
        ):
            raise ValueError("Engineering API token must not be empty.")
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached process settings. Tests should instantiate Settings directly."""

    return Settings()
