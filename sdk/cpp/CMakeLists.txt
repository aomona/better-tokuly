# Tokuly C++ SDK — optional CMake packaging.
#
# The primary build is the plain Makefile (g++ only, no configure step).
# This file exists for projects that consume the SDK via CMake:
#
#   add_subdirectory(sdk/cpp)
#   target_link_libraries(myapp PRIVATE tokuly)
cmake_minimum_required(VERSION 3.16)
project(tokuly_cpp VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

option(TOKULY_USE_CURL "Build the libcurl transport (https support)" OFF)
option(TOKULY_BUILD_TESTS "Build unit/contract tests" ON)
option(TOKULY_BUILD_EXAMPLES "Build examples" ON)

# The typed API (include/tokuly/generated/) is NOT committed: it is produced
# from sdk/ir/api.json + sdk/catalog/rpcs.json by tools/generate.py during
# the build, so a fresh checkout always matches the current protobuf surface.
find_package(Python3 COMPONENTS Interpreter REQUIRED)
set(TOKULY_GENERATED_STAMP "${CMAKE_CURRENT_BINARY_DIR}/tokuly-generated.stamp")
add_custom_command(
  OUTPUT "${TOKULY_GENERATED_STAMP}"
  COMMAND Python3::Interpreter "${CMAKE_CURRENT_SOURCE_DIR}/tools/generate.py"
  COMMAND "${CMAKE_COMMAND}" -E touch "${TOKULY_GENERATED_STAMP}"
  DEPENDS
    "${CMAKE_CURRENT_SOURCE_DIR}/tools/generate.py"
    "${CMAKE_CURRENT_SOURCE_DIR}/../ir/api.json"
    "${CMAKE_CURRENT_SOURCE_DIR}/../catalog/rpcs.json"
  WORKING_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}"
  COMMENT "Generating Tokuly C++ SDK headers from sdk/ir + sdk/catalog"
  VERBATIM
)
add_custom_target(tokuly_generate DEPENDS "${TOKULY_GENERATED_STAMP}")

add_library(tokuly STATIC
  src/json.cpp
  src/error.cpp
  src/base64.cpp
  src/time.cpp
  src/http_socket.cpp
  src/client.cpp
)
target_include_directories(tokuly PUBLIC include)
add_dependencies(tokuly tokuly_generate)
if (TOKULY_USE_CURL)
  find_package(CURL REQUIRED)
  target_sources(tokuly PRIVATE src/http_curl.cpp)
  target_compile_definitions(tokuly PUBLIC TOKULY_HAVE_CURL)
  target_link_libraries(tokuly PUBLIC CURL::libcurl)
endif()

if (TOKULY_BUILD_TESTS)
  add_executable(tokuly_unit_tests tests/unit_tests.cpp)
  target_include_directories(tokuly_unit_tests PRIVATE tests)
  target_link_libraries(tokuly_unit_tests PRIVATE tokuly)

  add_executable(tokuly_contract_tests tests/contract_tests.cpp)
  target_include_directories(tokuly_contract_tests PRIVATE tests)
  target_link_libraries(tokuly_contract_tests PRIVATE tokuly)
endif()

if (TOKULY_BUILD_EXAMPLES)
  add_executable(tokuly_hello examples/hello.cpp)
  target_link_libraries(tokuly_hello PRIVATE tokuly)
  add_executable(tokuly_streaming examples/streaming.cpp)
  target_link_libraries(tokuly_streaming PRIVATE tokuly)
endif()
