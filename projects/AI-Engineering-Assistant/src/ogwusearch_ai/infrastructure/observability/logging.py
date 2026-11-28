"""Minimal standard-library logging configuration for Phase 0."""

import logging


def configure_logging(level: str = "INFO") -> None:
    """Configure root logging once; never log engineering payloads by default."""

    logging.basicConfig(
        level=getattr(logging, level),
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
