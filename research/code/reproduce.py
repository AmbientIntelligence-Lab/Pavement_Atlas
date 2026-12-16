"""Exercise the offline kit from any directory. Never requests a remote resource."""
import sys
import json
import csv
import subprocess
import math
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True


def main():
    if not __debug__:
        raise SystemExit("Enable assertions to run this verification.")
    from analyze import OUT
    from check_profile import validate, strict_load
    from public_counts import overlap, language, reference
    from public_scope import cases, scopes
    from source_checks import validate as check_sources
    from test_profile import suite
    import question_baseline
    import partition_sensitivity
    import drive_bootstrap
    import agency_panel
    import agency_stress

    controls = suite()
    assert len(controls) == 123 and sum(q["expected"] == "reject" for q in controls) == 100
    for descriptor in json.loads((ROOT / "reference/examples.json").read_bytes()):
        graph = strict_load(ROOT / descriptor["file"])
        result = validate(graph)
        assert graph["example"] == descriptor["synthetic"]
        assert (result[0]["outcome"] if result else "inventory only") == descriptor["state"]
    check_sources()
    cases()
    scopes()
    print("123 controls, ten graphs, 21 cases and 60 scope and weighting combinations.")
    overlap()
    language()
    question_baseline.main()
    partition_sensitivity.main()
    drive_bootstrap.main()
    agency_panel.build()
    agency_stress.simulate()
    subprocess.run([sys.executable, "-B", str(ROOT / "code/verify_panel.py")], check=True)

    def compare(a, b, field):
        if a == b:
            return
        if isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
            for j, (v, w) in enumerate(zip(a, b)):
                compare(v, w, f"{field}[{j}]")
            return
        if isinstance(a, dict) and isinstance(b, dict) and set(a) == set(b):
            for key, value in a.items():
                compare(value, b[key], f"{field}/{key}")
            return
        try:
            if math.isclose(float(a), float(b), abs_tol=1e-8, rel_tol=1e-11):
                return
        except (TypeError, ValueError):
            pass
        raise AssertionError(f"{field} differs: {str(a)[:160]} vs {str(b)[:160]}")

    tables = ["scope_sensitivity", "conditional_totals", "hash_overlap", "question_baseline",
              "invariant_rule", "protected_roles", "agency_sensitivity", "single_turn_reuse"]
    for table in tables:
        with (OUT / (table + ".csv")).open(encoding="utf8") as fp:
            values = list(csv.DictReader(fp))
        expected = reference(table) if table != "single_turn_reuse" else [
            r for r in reference("answer_reuse") if r["kind"] == "single_turn"]
        compare(values, expected, table)
    for name in ["partition_sensitivity", "drives", "agency_stress"]:
        values = json.loads((OUT / (name + ".json")).read_bytes())
        expected = json.loads((ROOT / "reference" / (name + ".json")).read_bytes())
        if name == "drives":
            del expected["groups"]  # Group inventory is upstream of the released aggregate matrices.
        compare(values, expected, name)
    print("Reference outputs match. No imagery or model weights required.")


if __name__ == "__main__":
    main()
