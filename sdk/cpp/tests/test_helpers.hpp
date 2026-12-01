// Tokuly C++ SDK — tiny self-contained test framework (no external deps).
#pragma once

#include <functional>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace tokuly_test {

struct Failure : std::runtime_error {
  explicit Failure(const std::string& message) : std::runtime_error(message) {}
};

struct Registry {
  std::vector<std::pair<std::string, std::function<void()>>> cases;
  int failed = 0;

  static Registry& instance() {
    static Registry registry;
    return registry;
  }

  int run() {
    int passed = 0;
    for (const auto& item : cases) {
      try {
        item.second();
        ++passed;
        std::cout << "ok   " << item.first << "\n";
      } catch (const Failure& e) {
        ++failed;
        std::cout << "FAIL " << item.first << ": " << e.what() << "\n";
      } catch (const std::exception& e) {
        ++failed;
        std::cout << "FAIL " << item.first << ": unexpected " << e.what() << "\n";
      }
    }
    std::cout << passed << " passed, " << failed << " failed (" << cases.size() << " total)\n";
    return failed == 0 ? 0 : 1;
  }
};

struct Register {
  Register(const std::string& name, std::function<void()> fn) {
    Registry::instance().cases.emplace_back(name, std::move(fn));
  }
};

#define TOKULY_TEST(name)                                     \
  static void tokuly_test_body_##name();                      \
  static ::tokuly_test::Register tokuly_test_reg_##name(      \
      #name, &tokuly_test_body_##name);                       \
  static void tokuly_test_body_##name()

inline void check(bool condition, const std::string& what, const char* file, int line) {
  if (!condition) throw Failure(std::string(file) + ":" + std::to_string(line) + ": " + what);
}

#define CHECK(cond) ::tokuly_test::check((cond), "check failed: " #cond, __FILE__, __LINE__)
#define CHECK_EQ(a, b)                                                              \
  do {                                                                              \
    auto&& va = (a);                                                                \
    auto&& vb = (b);                                                                \
    if (!(va == vb)) {                                                              \
      throw ::tokuly_test::Failure(std::string(__FILE__) + ":" +                     \
                                   std::to_string(__LINE__) + ": expected equal: " #a \
                                   " vs " #b);                                       \
    }                                                                               \
  } while (0)

}  // namespace tokuly_test
