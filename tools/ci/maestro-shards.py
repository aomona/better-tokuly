#!/usr/bin/env python3
"""Spreads the Maestro flows over the emulator jobs of .github/workflows/e2e.yml and the
simulator jobs of .github/workflows/ios-e2e.yml.

  maestro-shards.py plan <count> <shard>   the flows of one shard (1-based), one per line
  maestro-shards.py durations <junit…>     a new tools/ci/maestro-durations.txt from runs' results
  maestro-shards.py report <junit…>        the shards' results as one Markdown table

The shards are balanced by how long each flow took on CI (maestro-durations.txt): the longest
flow goes to the shard with the least so far. A flow not measured yet counts as the average.
"""
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FLOWS = ROOT / "apps/mobile/maestro/flows"
DURATIONS = Path(__file__).with_name("maestro-durations.txt")


def measured():
    """Seconds per flow file name (sign-in.yaml), from maestro-durations.txt."""
    seconds = {}
    for line in DURATIONS.read_text().splitlines():
        if line.strip() and not line.startswith("#"):
            time, name = line.split()
            seconds[name] = float(time)
    return seconds


# Characters actions/upload-artifact refuses in a path. Maestro names each flow's output folder
# after the flow's `name:`, so a flow named with one of them loses its shard's results (#1195).
NOT_IN_NAMES = set('"*:<>|?\r\n')


def check_names():
    for path in sorted(FLOWS.glob("*.yaml")):
        for line in path.read_text().splitlines():
            if line.startswith("name:"):
                bad = sorted(set(line.removeprefix("name:").strip()) & NOT_IN_NAMES)
                if bad:
                    sys.exit(f"{path.name}: the flow's name has {' '.join(bad)}, which artifacts cannot hold")
                break


def plan(count, shard):
    check_names()
    seconds = measured()
    flows = sorted(path.name for path in FLOWS.glob("*.yaml"))
    average = sum(seconds.values()) / len(seconds) if seconds else 60
    cost = {flow: seconds.get(flow, average) for flow in flows}
    shards = [[] for _ in range(count)]
    load = [0.0] * count
    for flow in sorted(flows, key=lambda flow: (-cost[flow], flow)):
        lightest = load.index(min(load))
        shards[lightest].append(flow)
        load[lightest] += cost[flow]
    for flow in sorted(shards[shard - 1]):
        print(f"flows/{flow}")
    print(f"shard {shard}/{count}: about {load[shard - 1] / 60:.0f} min of flows", file=sys.stderr)


def testcases(paths):
    for path in paths:
        for case in ET.parse(path).iter("testcase"):
            yield path, case


def durations(paths):
    times = {}
    for _, case in testcases(paths):
        times.setdefault(Path(case.get("file")).name, []).append(float(case.get("time")))
    print("# Seconds each Maestro flow took on CI, for balancing the shards (maestro-shards.py).")
    print("# Refresh: maestro-shards.py durations <the maestro.xml of a few runs>")
    for name in sorted(times):
        print(f"{sum(times[name]) / len(times[name]):7.0f} {name}")


def report(paths):
    # A shard that stopped before Maestro wrote its results leaves no file (and the glob as is).
    missing = [Path(path).parent.name for path in paths if not Path(path).is_file()]
    paths = [path for path in paths if Path(path).is_file()]
    rows, failed = [], 0
    for path, case in testcases(paths):
        ok = case.get("status", "SUCCESS") == "SUCCESS" and case.find("failure") is None
        failed += not ok
        shard = Path(path).parent.name.removeprefix("maestro-")
        flow = Path(case.get("file")).stem
        rows.append((not ok, shard, flow, float(case.get("time") or 0), case.get("name")))
    print(f"### Maestro: {len(rows) - failed} of {len(rows)} flows passed\n")
    if missing:
        print(f"No results from {', '.join(missing)}: see the job.\n")
    print("| | flow | shard | time | |\n| --- | --- | --- | --- | --- |")
    for bad, shard, flow, time, name in sorted(rows, key=lambda row: (not row[0], row[1], row[2])):
        print(f"| {'❌' if bad else '✅'} | `{flow}` | {shard} | {time:.0f} s | {name} |")


if __name__ == "__main__":
    command, *args = sys.argv[1:]
    if command == "plan":
        plan(int(args[0]), int(args[1]))
    elif command == "durations":
        durations(args)
    elif command == "report":
        report(args)
    else:
        sys.exit(__doc__)
