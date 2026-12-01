"""Interpreter unit tests: the Brainfuck engine itself."""

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from interpreter.bf import BrainfuckError, run

HELLO_WORLD = (
    "++++++++[>++++[>++>+++>+++>+<<<<-]>+>+>->>+[<]<-]>>.>---.+++++++..+++.>>.<-.<.+++.------.--------.>>+.>++."
)


class InterpreterTest(unittest.TestCase):
    def test_empty_program(self):
        self.assertEqual(run(""), b"")

    def test_comments_ignored(self):
        # Only ',' and '...' are commands here; moves/words are comments.
        self.assertEqual(run("hi, ok..."), b"\x00\x00\x00")

    def test_hello_world(self):
        self.assertEqual(run(HELLO_WORLD), b"Hello World!\n")

    def test_echo_until_eof(self):
        self.assertEqual(run(",[.,]", b"abc"), b"abc")

    def test_eof_reads_zero(self):
        self.assertEqual(run(",.", b""), b"\x00")

    def test_cell_wraps_at_256(self):
        self.assertEqual(run("+.", b""), b"\x01")
        self.assertEqual(run("-.", b""), b"\xff")

    def test_pointer_underflow_raises(self):
        with self.assertRaises(BrainfuckError):
            run("<")

    def test_unmatched_open_raises(self):
        with self.assertRaises(BrainfuckError):
            run("[")

    def test_unmatched_close_raises(self):
        with self.assertRaises(BrainfuckError):
            run("]")

    def test_loop_skips_when_zero(self):
        self.assertEqual(run("[+.]+."), b"\x01")

    def test_step_budget(self):
        with self.assertRaises(BrainfuckError):
            run("+[+]", max_steps=100)

    def test_generated_programs_execute(self):
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        expectations = {
            "src/tokuly.b": b"tokuly.identity.v1.AuthService/GetAuthCapabilities\n{}\n",
            "src/empty_body.b": b"{}\n",
            "examples/hello.b": b"tokuly.identity.v1.AuthService/GetAuthCapabilities\n{}\n",
        }
        for relative, expected in expectations.items():
            with open(os.path.join(root, relative), encoding="utf-8") as handle:
                self.assertEqual(run(handle.read()), expected, relative)

    def test_services_catalog_runs_and_reports(self):
        import json

        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        with open(os.path.join(root, "generated", "services.b"), encoding="utf-8") as handle:
            output = run(handle.read())
        with open(
            os.path.join(root, "generated", "manifest.json"), encoding="utf-8"
        ) as handle:
            manifest = json.load(handle)
        # The summary line reports whatever the current catalog says; it must
        # never hard-code a service/RPC count.
        expected = (
            f"services={manifest['service_count']} "
            f"methods={manifest['method_count']}"
        ).encode()
        self.assertTrue(output.startswith(b"tokuly brainfuck sdk catalog "), output[:80])
        self.assertIn(expected, output)


if __name__ == "__main__":
    unittest.main()
