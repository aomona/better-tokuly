#!/usr/bin/env python3
"""One-command verification for the OCaml SDK. No Tokuly credentials needed.

Runs, in order:
  1. tools/generate.py --check   (generated code is up to date)
  2. tools/check_coverage.py      (full API surface generated)
  3. dune build
  4. dune test                    (unit + contract tests, fake transport)
  5. mock_server.py + test_e2e.exe (real HTTP against the local mock)

Usage: python3 test/run_tests.py [--port 18080]
"""
import argparse
import os
import socket
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def run(cmd, env=None, cwd=ROOT):
    print("+ " + " ".join(cmd), flush=True)
    e = dict(os.environ)
    if env:
        e.update(env)
    r = subprocess.run(cmd, cwd=cwd, env=e)
    return r.returncode


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=0)
    args = ap.parse_args()
    port = args.port or free_port()
    failed = []

    steps = [
        (["python3", "tools/generate.py", "--check"], None),
        (["python3", "tools/check_coverage.py"], None),
        (["dune", "build"], None),
        (["dune", "test"], None),
    ]
    for cmd, env in steps:
        if run(cmd, env) != 0:
            failed.append(" ".join(cmd))

    mock = subprocess.Popen(
        [sys.executable, "test/mock_server.py", "--port", str(port)],
        cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    try:
        time.sleep(1.0)
        if mock.poll() is not None:
            print("mock server failed to start")
            print(mock.stdout.read().decode())
            failed.append("mock_server start")
        elif run(["dune", "exec", "test/test_e2e.exe"],
                 {"MOCK_PORT": str(port)}) != 0:
            failed.append("test_e2e")
    finally:
        mock.terminate()
        mock.wait()

    print()
    if failed:
        print("RESULT: FAIL")
        for f in failed:
            print("  failed: " + f)
        return 1
    print("RESULT: PASS (unit + e2e + coverage, no credentials used)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
