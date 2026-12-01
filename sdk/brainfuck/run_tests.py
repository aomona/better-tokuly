#!/usr/bin/env python3
"""Run the whole Brainfuck SDK test suite (stdlib only, no credentials)."""

import os
import sys
import unittest

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ROOT)
os.chdir(ROOT)

loader = unittest.TestLoader()
suite = loader.discover("tests", pattern="test_*.py")
runner = unittest.TextTestRunner(verbosity=2)
result = runner.run(suite)

print("=" * 70)
print(f"suites run={result.testsRun} failures={len(result.failures)} errors={len(result.errors)}")
print("STATUS:", "PASS" if result.wasSuccessful() else "FAIL")
sys.exit(0 if result.wasSuccessful() else 1)
