"""Offline consistency checks on the 16 December 2026 source locators.
This validates the observation log, not current availability or access rights.
"""
import csv
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]


def read(relative):
    with (ROOT / relative).open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def validate():
    register = {r["id"]: r for r in read("data/register.csv")}
    checks = read("reference/source_checks.csv")
    assert len(checks) == len(register) == 233
    assert set(register) == {r["id"] for r in checks}
    groups = defaultdict(list)
    for row in checks:
        identifier = row["id"]
        record = register[identifier]
        kind = row["reference_type"]
        assert row["metadata_probe"] == record["metadata_probe"]
        assert row["endpoint_kind"] == record["endpoint_kind"]
        assert row["checked_utc"][:10] == record["probe_date_utc"] == "2026-12-16"
        assert datetime.fromisoformat(row["checked_utc"]).utcoffset().total_seconds() == 0
        for key in ("primary_url", "endpoint_url", "reference_url", "followup_url", "related_study_url"):
            url = urlparse(row[key])
            if key in ("followup_url", "related_study_url") and not row[key]:
                continue
            assert url.scheme == "https" and url.hostname and not url.username and not url.password
        unresolved = kind == "unresolved"
        assert unresolved == (row["metadata_probe"] == "unresolved")
        for key in ("followup_kind", "followup_url", "followup_note", "check_limit"):
            assert bool(row[key]) == unresolved
        if row["response_sha256"]:
            assert re.fullmatch("[a-f0-9]{64}", row["response_sha256"])
        if not unresolved:
            assert row["response_sha256"] and row["http_status"] == "200"
        if kind == "tree":
            assert re.fullmatch("[a-f0-9]{40}", row["revision"])
            assert row["reference_url"].endswith("/"+row["source_id"]+"/tree/"+row["revision"])
            assert urlparse(row["reference_url"]).hostname in {"github.com", "huggingface.co"}
        if kind == "doi":
            doi = row["source_id"].removeprefix("doi:")
            assert doi.startswith("10.") and doi in row["reference_url"]
        if kind == "version":
            assert row["revision"].isdigit()
            assert row["reference_url"] == row["primary_url"]+"/versions/"+row["revision"]
        if kind in ("page", "unresolved"):
            assert row["reference_url"] == row["primary_url"]
        groups[row["primary_url"]].append(row)

    for shared in groups.values():
        for key in ("checked_utc", "metadata_probe", "reference_type", "response_sha256", "endpoint_url", "revision"):
            assert len({r[key] for r in shared}) == 1
    assert Counter(map(len, groups.values())) == {1: 216, 2: 7, 3: 1}
    count = Counter(r["reference_type"] for r in checks)
    distinct = Counter(g[0]["reference_type"] for g in groups.values())
    assert count == dict(doi=78, tree=76, version=36, page=29, unresolved=14)
    assert distinct == dict(doi=78, tree=70, version=36, page=27, unresolved=13)
    assert sum(r["metadata_probe"] == "metadata" for r in checks) == 219
    assert len(groups) - distinct["unresolved"] == 211
    assert sum(bool(r["response_sha256"]) for r in checks) == 225
    print("Source checks reconciled for 233 records and 224 distinct primary URLs.")
    return checks


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run without -O so the consistency checks can execute.")
    validate()
