"""Recalculate visual overlap, group exposures and answer reuse from counts only."""
import csv
import gzip
import json
import math
from collections import Counter, defaultdict
from itertools import product
from analyze import D, ROOT, write

TASKS = ("classification", "detection", "segmentation")
FOLDS = ("train", "val", "test")


def packed(name):
    return json.loads(gzip.decompress((D / (name + ".json.gz")).read_bytes()))


def reference(name):
    with (ROOT / "reference" / (name + ".csv")).open(encoding="utf8") as fp:
        return list(csv.DictReader(fp))


def visual_counts():
    """A group index identifies one unique encoded image, with no source path."""
    data = packed("task_counts")
    assert tuple(data["tasks"]) == TASKS and tuple(data["roles"]) == FOLDS
    rows, fixed = [], {}
    for i, (fold, cells) in enumerate(data["groups"]):
        fixed[i] = FOLDS[0 if fold < 8 else fold - 7]
        for task, split, label, count in cells:
            row = dict(group=i, task=TASKS[task], split=FOLDS[split], category=label)
            rows.extend([row] * count)
    assert len(fixed) == 19960 and len(rows) == 43781
    return rows, fixed


def overlap():
    rows, fixed = visual_counts()
    sizes = defaultdict(Counter)
    for row in rows:
        sizes[row["task"], row["split"]][row["group"]] += 1
    out = []
    for b, a in product(TASKS, repeat=2):
        for first, last in [("train", "test"), ("train", "val"), ("val", "test")]:
            x = sizes[a, first]
            y = sizes[b, last]
            shared = x.keys() & y.keys()
            n = sum(y[k] for k in shared)
            out.append(dict(source=a, target=b, a=first, b=last,
                            train_files=sum(x.values()), test_files=sum(y.values()),
                            train_keys=len(x), test_keys=len(y), unique_keys=len(x | y),
                            shared_keys=len(shared), test_exposed=n, test_unmatched=sum(y.values()) - n))
    write("hash_overlap", out)

    # Bit j denotes membership in task j. Count test paths exactly once in
    # the union even if training roles overlap by digest across tasks.
    def mask(group, role):
        return sum(1 << j for j, t in enumerate(TASKS) if group in sizes[t, role])

    patterns = Counter((r["task"], mask(r["group"], "train"), mask(r["group"], "val"))
                       for r in rows if r["split"] == "test")
    compact = [dict(target=t, train=train, validation=val, paths=n)
               for (t, train, val), n in sorted(patterns.items())]
    write("task_patterns", compact)
    for row in reference("test_retention"):
        task, policy = row["task"], row["policy"]
        tests = [r for r in rows if r["task"] == task and r["split"] == "test"]
        original = [r for r in rows if r["task"] == task]
        if policy == "supplied":
            chosen = tests
        elif policy == "grouped_test":
            chosen = [r for r in original if fixed[r["group"]] == "test"]
        elif policy == "own_train_filtered":
            chosen = [r for r in tests if r["group"] not in sizes[task, "train"]]
        elif policy == "all_train_filtered":
            chosen = [r for r in tests if not mask(r["group"], "train")]
        elif policy == "all_train_val_filtered":
            chosen = [r for r in tests if not (mask(r["group"], "train") or mask(r["group"], "val"))]
        elif policy == "protect_all_tests":
            chosen = [r for r in original if r["split"] == "train" and not mask(r["group"], "test")]
        else:
            raise ValueError(policy)
        assert len(chosen) == int(row["paths"])
        assert len({r["group"] for r in chosen}) == int(row["digests"])
        if task == TASKS[0] and policy != "protect_all_tests":
            actual = Counter(r["category"] for r in chosen)
            target = {r["category"]: int(r["paths"]) for r in reference("class_mix") if r["policy"] == policy}
            assert actual == target
    return compact


def language():
    rows = packed("question_groups")["rows"]
    fields = dict(image=[1], prompt=[5], answer=[3], image_prompt=[1, 5],
                  image_answer=[1, 3], image_prompt_answer=[1, 5, 3],
                  prompt_answer=[5, 3], template=[2])
    output = []
    for name, indices in fields.items():
        def key(r):
            return tuple(r[i] for i in indices)
        counts = Counter(map(key, rows))
        groups = defaultdict(set)
        for r in rows:
            groups[key(r)].add(r[1])
        # A held-out row cannot supply its own match. Each other eligible
        # row or image group misses train with probability 0.2.
        p_row = 1 - math.fsum(n * .2 ** (n - 1) for n in counts.values()) / len(rows)
        p_group = 1 - math.fsum(.2 ** (len(groups[key(r)]) - 1) for r in rows) / len(rows)
        seen = {key(r) for r in rows if r[0] < 8}
        test = [key(r) for r in rows if r[0] == 9]
        hits = sum(k in seen for k in test)
        output.append(dict(kind="single_turn", key=name, rows=len(rows), test=len(test),
                           unique=len(counts), expected_row=round(p_row, 11), expected_grouped=round(p_group, 11),
                           fixed_test_matched=hits, fixed_rate=round(hits / len(test), 11)))
    write("single_turn_reuse", output)
    return output


if __name__ == "__main__":
    print(len(overlap()), "nonempty test membership patterns.")
    print(len(language()), "language reuse keys.")
