"""Rebuild all scope x weight rows and the release-specific decisions."""
import csv
from collections import Counter, defaultdict
from statistics import mean
from analyze import ROOT, pairs, score, read, write, fmt
from check_profile import gate


def scopes():
    items = {r["id"]: r for r in read("register")}
    core = [q["id"] for q in read("criteria") if q["role"] == "Core"]
    states = {i: {k: r[k] for k in core if r[k] != "NA"} for i, r in items.items()}
    selected = {i for i, s in states.items() if len(s) == 16}
    assert len(selected) == 229
    assert all(set(s.values()) <= set("YNUX") for s in states.values())

    def cohort(field):
        return {i for i in selected if items[i][field] == "1"}

    assert cohort("common") == selected
    cand, named, tagged, detailed, legacy = map(cohort, ["condition", "named", "primary", "detailed", "legacy"])
    subsets = dict(all=selected, condition=cand, named=named, both=cand & named,
                   condition_primary=cand & tagged, named_primary=named & tagged, primary=tagged,
                   detailed=detailed, other=selected - detailed, named_detailed=named & detailed,
                   named_other=named - detailed, condition_detailed=cand & detailed, condition_other=cand - detailed,
                   legacy=legacy, extension=selected - legacy)
    output = []
    for name, keys in subsets.items():
        ids = sorted(keys)
        for policy in ["domains", "items", "omit_A", "without_L4"]:
            scores = {i: score(states[i], policy) for i in ids}
            lo, hi, q = zip(*scores.values())
            row = dict(scope=name, weight=policy, IDs=len(ids), mean_lower=fmt(mean(lo)), mean_upper=fmt(mean(hi)),
                       resolved=fmt(mean(q)), L4_Y=sum(states[i]["L4"] == "Y" for i in ids), **pairs(lo, hi))
            for mode, field in [("family", "family"), ("any", "any_link")]:
                groups = defaultdict(list)
                for i in ids:
                    groups[items[i][field]].append(i)
                means, envelope = [], []
                for members in groups.values():
                    low, high, _ = zip(*(scores[i] for i in members))
                    means.append((mean(low), mean(high)))
                    envelope.append((min(low), max(high)))
                row.update({mode + "_n": len(groups), mode + "_lower": fmt(mean(p[0] for p in means)),
                            mode + "_upper": fmt(mean(p[1] for p in means)),
                            mode + "_pairs": len(groups) * (len(groups) - 1) // 2,
                            mode + "_mean_strict": pairs(*zip(*means))["strict_separation"],
                            mode + "_span_strict": pairs(*zip(*envelope))["strict_separation"]})
            output.append(row)
    write("scope_sensitivity", output)


def cases():
    with (ROOT / "protocol/tasks.psv").open(encoding="utf8") as handle:
        task_ids = {r["task"] for r in csv.DictReader(handle, delimiter="|")}
    assignments = {r["case"]: r for r in read("cases")}
    assert len(assignments) == 21 and task_ids == {r["task"] for r in assignments.values()}
    outcomes = []
    for key, r in assignments.items():
        record = {"case": key}
        for declared, field in [("main", "independence"), ("bytes_only", "split_bytes_only")]:
            actual = gate(r["identity"], r["fit"], r["rights"], r["retrieval"], r[field], r["linkage"],
                          "benchmark", r["task"])
            assert actual == r[declared], (key, field, actual)
            record[declared] = actual
        outcomes.append(record)
    write("outcomes", outcomes)
    modules = read("modules")
    assert len(modules) == 21 and {r["case"] for r in modules} == set(assignments)
    totals = []
    for q in read("criteria"):
        key = q["id"]
        if key not in modules[0]:
            continue
        freq = Counter()
        for r in modules:
            task = assignments[r["case"]]["task"]
            engineering = task in {"distress", "forecast", "maintenance"}
            active = key.startswith("V") or engineering or (key.startswith("M") and task in {"stereo", "signal"})
            if active:
                assert r[key] in {"Y", "N", "U", "X"}
                freq[r[key]] += 1
            else:
                assert r[key] == "-"
        totals.append(dict(criterion=key, cases=sum(freq.values()), **{s: freq[s] for s in "YNUX"}))
    assert sum(r["cases"] for r in totals) == 144
    write("conditional_totals", totals)


if __name__ == "__main__":
    scopes()
    cases()
