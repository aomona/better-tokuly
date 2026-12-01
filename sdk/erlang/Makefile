APP := tokuly
EBIN := ebin
ERLC := erlc
ERL := erl
EUNIT_MODS := tokuly_json_tests, tokuly_connect_tests, tokuly_proto_tests, \
              tokuly_catalog_tests, tokuly_contract_tests

.PHONY: all compile test generate check clean

all: compile

compile:
	mkdir -p $(EBIN)
	$(ERLC) -o $(EBIN) src/*.erl

test: compile
	$(ERLC) -o $(EBIN) test/*.erl
	$(ERL) -noshell -pa $(EBIN) -eval \
	  'case eunit:test([$(EUNIT_MODS)], [verbose]) of ok -> halt(0); _ -> halt(1) end'

# Regenerate the committed modules from sdk/ir + sdk/catalog after proto
# changes. The generated files are committed so the SDK builds offline;
# CI runs `make check` and fails on drift.
generate:
	python3 tools/generate_erlang.py

check:
	python3 tools/generate_erlang.py --check

clean:
	rm -rf $(EBIN)
