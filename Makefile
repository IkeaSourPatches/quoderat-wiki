# Developer shortcuts. Python targets use the project virtualenv in .venv/.
PY := .venv/bin/python
RUFF := .venv/bin/ruff

.PHONY: format lint check check-data

# Rewrite files in place to the project style.
format:
	npx prettier --write .
	$(RUFF) check --fix --select I backend scripts
	$(RUFF) format backend scripts

# Report style problems without changing files.
lint:
	npx prettier --check .
	npx eslint .
	$(RUFF) format --check backend scripts
	$(RUFF) check backend scripts

# The pre-push checks from AGENTS.md.
check:
	npm run build
	npm run test
	node scripts/check-localization.mjs
	node scripts/check-game.mjs
	node scripts/check-gacha.mjs
	node scripts/check-reveal.mjs
	node scripts/check-timeline.mjs
	$(PY) backend/manage.py check
	$(PY) backend/manage.py test wiki

# Fail if data/articles.json no longer matches what the snapshots generate.
# Regenerates the file in place, so a failure leaves the fresh version to inspect.
check-data:
	$(PY) scripts/import-lore.py
	git diff --exit-code -- data/articles.json
