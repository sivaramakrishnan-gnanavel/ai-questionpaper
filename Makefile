PYTHON ?= $(if $(wildcard .venv/bin/python),.venv/bin/python,$(if $(wildcard ../.venv/bin/python),../.venv/bin/python,python3))

.PHONY: test-playwright
test-playwright:
	npm --prefix frontend run build
	$(PYTHON) -m unittest discover -s tests/playwright -v

PORT ?= 8012

.PHONY: run stop restart
run:
	npm --prefix frontend run build
	$(PYTHON) -m uvicorn backend.main:app --host 127.0.0.1 --port $(PORT)

stop:
	@command -v lsof >/dev/null || { echo "Install lsof to stop the server by port."; exit 1; }
	@pids=$$(lsof -nP -tiTCP:$(PORT) -sTCP:LISTEN); \
	if [ -z "$$pids" ]; then echo "No listener on port $(PORT)."; exit 0; fi; \
	echo "Stopping listener on port $(PORT) (PID $$pids)."; \
	kill -TERM $$pids || exit 1; \
	for second in 1 2 3 4 5 6 7 8 9 10; do \
		if ! lsof -nP -tiTCP:$(PORT) -sTCP:LISTEN >/dev/null; then exit 0; fi; \
		sleep 1; \
	done; \
	echo "Port $(PORT) is still in use."; exit 1

restart: stop
	$(MAKE) run
