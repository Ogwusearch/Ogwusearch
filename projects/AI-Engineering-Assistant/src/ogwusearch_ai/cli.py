"""Command-line diagnostics for the engineering assistant foundation."""

from __future__ import annotations

import argparse
import platform
import sys

from ogwusearch_ai import __version__
from ogwusearch_ai.config.settings import get_settings


def _doctor() -> int:
    settings = get_settings()
    print(f"Ogwusearch AI Engineering Assistant {__version__}")
    print(f"Python: {platform.python_version()}")
    print(f"Environment: {settings.environment}")
    print(f"Log level: {settings.log_level}")
    if settings.engineering_api_base_url is not None:
        print("Deterministic engineering integration: CONFIGURED (connectivity not verified)")
    else:
        print("Deterministic engineering integration: PENDING (not configured)")
    print("Engineering calculations executed: NO")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="ogwusearch-ai")
    parser.add_argument("command", choices=("doctor",), help="diagnostic command")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if args.command == "doctor":
        return _doctor()
    print("Unsupported command", file=sys.stderr)
    return 2
