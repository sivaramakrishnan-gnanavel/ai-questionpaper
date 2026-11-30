PYTHON ?= $(if $(wildcard .venv/bin/python),.venv/bin/python,$(if $(wildcard ../.venv/bin/python),../.venv/bin/python,python3))

.PHONY: test-playwright
test-playwright:
	npm --prefix frontend run build
	$(PYTHON) -m unittest discover -s tests/playwright -v

PORT ?= 8012

.PHONY: run
run:
	npm --prefix frontend run build
	$(PYTHON) -m uvicorn backend.main:app --host 127.0.0.1 --port $(PORT)
