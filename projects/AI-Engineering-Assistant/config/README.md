# Runtime configuration

Phase 0 reads settings from validated environment variables using the `OGWUSEARCH_` prefix.
The authoritative schema and defaults live in `src/ogwusearch_ai/config/settings.py` so there
is no second, drifting configuration schema. See `.env.example` for supported local settings.
