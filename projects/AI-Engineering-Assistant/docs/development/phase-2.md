# Phase 2 development notes

The phase 2 circuit core is an application/domain layer on top of the Phase 1 circuit
engine port. It uses the existing HTTPX adapter when one is explicitly injected.

No production endpoint, token, calculation formula, component rating, or simulation
result is fabricated. The default application container remains fail-closed.

## Apply

Run the included `apply-phase2.sh` from the extracted package root. The script adds
new domain, workflow, test, fixture, and documentation files, and backs up the existing
application container before installing its Phase 2 composition-root update.

## Verify

```bash
cd /home/ogwu/workspace/Ogwusearch/projects/AI-Engineering-Assistant
uv run pytest -v
uv run ruff check .
uv run mypy
```

The workflow tests use a canned test double to verify orchestration outcomes. They are
not solver tests. Actual HTTPX transport behavior was tested in Phase 1, and the local
live TypeScript integration harness was run separately.
