"""Pass the Python suite's in-memory test graphs to the local JS checker."""
from pathlib import Path
import sys
import subprocess
import json
from copy import deepcopy

base = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(base / 'research/code'))
import test_profile

fixtures = []
reference = test_profile.validate


def capture(doc):
    f = dict(graph=deepcopy(doc), result=None)
    fixtures.append(f)
    f["result"] = reference(doc)
    return f["result"]


test_profile.validate = capture
tests = test_profile.suite()
assert len(tests) == len(fixtures) == 123
for f, t in zip(fixtures, tests):
    f["label"] = t["test"]
    # Keep invalid tokens such as NaN inside their own serialized document.
    f["graph"] = json.dumps(f["graph"])
    assert (f["result"] is None) == (t["expected"] == "reject")
subprocess.run(["node", "scripts/check-browser-profile.mjs"], input=json.dumps(fixtures).encode(), check=True, cwd=base)
