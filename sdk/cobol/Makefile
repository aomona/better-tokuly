# Tokuly COBOL SDK (Tier 3) -- make targets.
COBC ?= cobc
PYTHON ?= python3
COBFLAGS = -free -I copybooks -I generated
BUILD_DIR ?= build

.PHONY: generate build test example clean check

generate:
	$(PYTHON) tools/generate_cobol.py

check:
	$(PYTHON) tools/generate_cobol.py --check

build:
	mkdir -p $(BUILD_DIR)
	$(COBC) -x $(COBFLAGS) -o $(BUILD_DIR)/hello \
		examples/HELLO.cbl src/TOKULY-CLIENT.cbl
	$(COBC) -x $(COBFLAGS) -o $(BUILD_DIR)/watch \
		examples/WATCH.cbl src/TOKULY-STREAM.cbl

test:
	$(PYTHON) -m unittest discover -s tests -v

example: build
	PORT=18091 $(PYTHON) tests/mock_server.py & \
	MOCK=$$!; sleep 1; \
	PATH="$(CURDIR)/bin:$$PATH" \
	TOKULY_BASE_URL=http://127.0.0.1:18091 \
		$(BUILD_DIR)/hello; HELLO_RC=$$?; \
	TOKULY_BASE_URL=http://127.0.0.1:18091 \
		PATH="$(CURDIR)/bin:$$PATH" \
		$(BUILD_DIR)/watch; WATCH_RC=$$?; \
	kill $$MOCK; \
	exit $$((HELLO_RC + WATCH_RC))

clean:
	rm -rf $(BUILD_DIR) __pycache__ tests/__pycache__ \
		tools/__pycache__ .pytest_cache
