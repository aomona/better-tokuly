# Tokuly C++ SDK build (no third-party dependencies: g++ + make + python3 only).
CXX ?= g++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -O2
INCLUDES = -I include
SRC = src/json.cpp src/error.cpp src/base64.cpp src/time.cpp \
      src/http_socket.cpp src/client.cpp
BUILD = build

LIB = $(BUILD)/libtokuly.a
UNIT = $(BUILD)/unit_tests
CONTRACT = $(BUILD)/contract_tests
HELLO = $(BUILD)/hello
STREAMING = $(BUILD)/streaming

# The typed API (include/tokuly/generated/) is NOT committed: it is produced
# from sdk/ir/api.json + sdk/catalog/rpcs.json by tools/generate.py during
# the build, so a fresh checkout always matches the current protobuf surface.
GENERATED = include/tokuly/generated/catalog.hpp
IR = ../ir/api.json ../catalog/rpcs.json tools/generate.py

.PHONY: all lib tests examples check clean generate

all: lib tests examples

$(GENERATED): $(IR)
	python3 tools/generate.py

lib: $(GENERATED) $(LIB)

$(LIB): $(SRC)
	mkdir -p $(BUILD)
	$(CXX) $(CXXFLAGS) $(INCLUDES) -c src/json.cpp -o $(BUILD)/json.o
	$(CXX) $(CXXFLAGS) $(INCLUDES) -c src/error.cpp -o $(BUILD)/error.o
	$(CXX) $(CXXFLAGS) $(INCLUDES) -c src/base64.cpp -o $(BUILD)/base64.o
	$(CXX) $(CXXFLAGS) $(INCLUDES) -c src/time.cpp -o $(BUILD)/time.o
	$(CXX) $(CXXFLAGS) $(INCLUDES) -c src/http_socket.cpp -o $(BUILD)/http_socket.o
	$(CXX) $(CXXFLAGS) $(INCLUDES) -c src/client.cpp -o $(BUILD)/client.o
	ar rcs $(LIB) $(BUILD)/json.o $(BUILD)/error.o $(BUILD)/base64.o \
	    $(BUILD)/time.o $(BUILD)/http_socket.o $(BUILD)/client.o

tests: $(GENERATED) $(UNIT) $(CONTRACT)

$(UNIT): $(LIB) tests/unit_tests.cpp tests/test_helpers.hpp
	$(CXX) $(CXXFLAGS) $(INCLUDES) -I tests tests/unit_tests.cpp $(LIB) -o $(UNIT)

$(CONTRACT): $(LIB) tests/contract_tests.cpp tests/test_helpers.hpp
	$(CXX) $(CXXFLAGS) $(INCLUDES) -I tests tests/contract_tests.cpp $(LIB) -o $(CONTRACT)

examples: $(GENERATED) $(HELLO) $(STREAMING)

$(HELLO): $(LIB) examples/hello.cpp
	$(CXX) $(CXXFLAGS) $(INCLUDES) examples/hello.cpp $(LIB) -o $(HELLO)

$(STREAMING): $(LIB) examples/streaming.cpp
	$(CXX) $(CXXFLAGS) $(INCLUDES) examples/streaming.cpp $(LIB) -o $(STREAMING)

# Runs the offline unit tests plus the contract suite against the local
# mock server (no network, no credentials).
check: lib tests
	./$(UNIT)
	bash tests/run_tests.sh

# Regenerates include/tokuly/generated from sdk/ir + sdk/catalog (also runs
# automatically before any build via the $(GENERATED) prerequisite above).
generate:
	python3 tools/generate.py

clean:
	rm -rf $(BUILD)
