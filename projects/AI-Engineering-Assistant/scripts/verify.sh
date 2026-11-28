#!/usr/bin/env sh
set -eu
uv run pytest
uv run ruff check .
uv run mypy
