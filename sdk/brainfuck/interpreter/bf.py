"""Tokuly Brainfuck SDK: dependency-free Brainfuck interpreter.

This is the execution engine that lets ``.b`` programs participate in the
SDK call path (request-body builders, envelope emitters). It implements the
standard 8-command language (``><+-.,[]``); every other byte is a comment and
is ignored, which is what allows ``services.b`` to double as a readable
catalog and a valid Brainfuck program.

Cells are 8-bit wrapping (0-255), tape grows to the right on demand.
Pointer moves below cell 0 raise :class:`BrainfuckError`.
"""

from __future__ import annotations


class BrainfuckError(Exception):
    """Raised for malformed programs or tape errors."""


COMMANDS = frozenset("><+-.,[]")


def _build_jump_table(program: str) -> dict[int, int]:
    stack: list[int] = []
    jumps: dict[int, int] = {}
    for index, char in enumerate(program):
        if char == "[":
            stack.append(index)
        elif char == "]":
            if not stack:
                raise BrainfuckError(f"unmatched ']' at program offset {index}")
            open_index = stack.pop()
            jumps[open_index] = index
            jumps[index] = open_index
    if stack:
        raise BrainfuckError(f"unmatched '[' at program offset {stack[-1]}")
    return jumps


def run(program: str, stdin: bytes = b"", *, max_steps: int = 50_000_000) -> bytes:
    """Execute *program* and return the bytes it writes to stdout.

    :param program: Brainfuck source text (non-command bytes are comments).
    :param stdin: Bytes consumed by ``,``; exhausted input reads as 0 (EOF).
    :param max_steps: Safety cap on executed instructions.
    :raises BrainfuckError: On unbalanced brackets, pointer underflow,
        or step-budget exhaustion.
    """
    jumps = _build_jump_table(program)
    tape = bytearray(30_000)
    ptr = 0
    pc = 0
    size = len(program)
    input_pos = 0
    out = bytearray()
    steps = 0

    while pc < size:
        steps += 1
        if steps > max_steps:
            raise BrainfuckError(f"step budget exhausted after {max_steps} steps")
        op = program[pc]
        if op == ">":
            ptr += 1
            if ptr >= len(tape):
                tape.extend(bytearray(max(len(tape), 30_000)))
        elif op == "<":
            if ptr == 0:
                raise BrainfuckError(f"pointer underflow at program offset {pc}")
            ptr -= 1
        elif op == "+":
            tape[ptr] = (tape[ptr] + 1) & 0xFF
        elif op == "-":
            tape[ptr] = (tape[ptr] - 1) & 0xFF
        elif op == ".":
            out.append(tape[ptr])
        elif op == ",":
            if input_pos < len(stdin):
                tape[ptr] = stdin[input_pos]
                input_pos += 1
            else:
                tape[ptr] = 0
        elif op == "[":
            if tape[ptr] == 0:
                pc = jumps[pc]
        elif op == "]":
            if tape[ptr] != 0:
                pc = jumps[pc]
        pc += 1

    return bytes(out)


def main(argv: list[str] | None = None) -> int:
    import sys

    args = list(sys.argv[1:] if argv is None else argv)
    if not args or args in (["-h"], ["--help"]):
        print("usage: python3 -m interpreter.bf <program.b> [input-file]", file=sys.stderr)
        return 2 if not args else 0
    with open(args[0], "rb") as handle:
        program = handle.read().decode("utf-8")
    stdin = b""
    if len(args) > 1:
        with open(args[1], "rb") as handle:
            stdin = handle.read()
    elif not sys.stdin.isatty():
        stdin = sys.stdin.buffer.read()
    sys.stdout.buffer.write(run(program, stdin))
    return 0


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
