# PaveData 1.4 research kit

Evidence snapshot dated 16 December 2026 (UTC). This is the downloadable analytical companion to [PaveData Atlas](https://ambientintelligence-lab.github.io/Pavement_Atlas/). Artifacts are linked by register ID, release and use. This version has no archival DOI and makes no claim of journal acceptance.

The kit answers four questions.

* Which version did the source check identify? Inspect the [dated source log](reference/source_checks.csv) for a DOI, repository revision, platform version or follow-up. Distinguish 233 register records from 224 primary URLs.
* How much does the documentation of a record establish? Recalculate interval comparisons for 229 labeled records. Four records without applicable label checks use a separate 13-check profile.
* Which release and split support a specific experiment? Start with 11 tasks and 21 purposive release–task assessments. Contrast file paths, identical encoded images, original captures and independent road observations.
* How does a matching rule change a management question? Recreate a bounded comparison of adjacent reporting years on three Texas interstates and inspect the joins.

## Getting started

Unpack the ZIP and open a terminal at the folder containing this file. The reference environment is Python 3.14.7 with the two packages in `requirements.txt`. The graph checker alone needs Python 3.10 or later and `jsonschema[format-nongpl]`. Use a virtual environment. Installing packages may contact the package index. All tests and analyses below run offline once dependencies are installed. Do not use Python's `-O` flag because assertions are part of the tests.

```sh
python -m pip install -r requirements.txt
python code/check_profile.py protocol/example-masks.json
python code/test_profile.py
python code/reproduce.py
```

A structurally valid graph can report a blocked use. In the mask example a shared image digest violates a proposed independent split. The conformance suite accepts 23 valid controls and rejects 100 intentionally invalid ones. A valid graph does not authenticate a source, approve an experiment, resolve conflicting permissions or certify performance.

`reproduce.py` checks the ten example graphs, reruns the scope and weighting grid, applies both split-evidence policies, rebuilds three-task overlaps, runs 1,000 grouped partitions, recreates the single-turn text baselines, resamples published predictions 5,000 times and computes 3,377 section links. It checks two of the HPMS rules independently using SQLite. A mismatch raises an error. Successful execution ends with `Reference outputs match.` Files written to `results/` may be regenerated. The 4,636-row HPMS extract remains unchanged.

## What can be checked

|Question|Start here|Evidence boundary|
|---|---|---|
|What is the metadata model?|[JSON Schema](protocol/pavedata.schema.json), [vocabulary crosswalk](protocol/crosswalk.md), [examples](reference/examples.json)|The schema checks types. Use the accompanying checker for cross-record and timing rules.|
|Which models can I compare?|[Model alternatives and eleven plans](reference/models.json)|19 candidate resources, including eleven pinned code or model snapshots. These are suggestions for controlled evaluation. No weights, scores or software from the candidates are included.|
|Which task is appropriate?|[Task reference](protocol/tasks.psv), [case table](data/cases.csv), [applicability](protocol/conditional.md)|Questions and thresholds are proposed. Outcomes apply to the named comparison only.|
|How do I conduct a fresh check?|[Review procedure](protocol/review-guide.md), [criteria](data/criteria.csv)|Record counterevidence and review scope. Keep independent coding separate from automated suggestions.|
|Do documentation intervals separate?|[Register](data/register.csv), [sensitivity](reference/scope_sensitivity.csv)|Core screening states come from the earlier workbook. New checks do not overwrite them.|
|Does training share test images?|[Overlap table](reference/hash_overlap.csv), [fixed-rule results](reference/invariant_rule.csv)|Equality of encoded files is a sufficient warning. Unmatched files can still share a site or a parent.|
|Can text alone reproduce answers?|[Image-blocked baseline](reference/question_baseline.csv), [reuse](reference/answer_reuse.csv)|An exact answer match says nothing about visual support.|
|How do grouped observations change variation?|[Prediction results](reference/drives.json)|The resampling unit changes. Every prediction stays fixed.|
|How does reference alignment matter?|[Section protocol](protocol/agency_design.md), [sensitivity](reference/agency_sensitivity.csv)|Reported route intervals, retrospective support and incomplete treatment histories limit interpretation.|
|What changes across copies?|[RSCD classes](reference/rscd_classes.csv), [HRP4K graphs](protocol/example-hrp.json)|Most comparisons rely on inventories. Sampled file equality cannot verify an entire copy.|

See [field definitions](FIELDS.md) for the inputs, formulas and limits of each reconstruction, and [sources and reuse](SOURCES.md) before using any data. Tables in `reference/` include historical summaries that cannot be rebuilt from the compact inputs alone. The kit intentionally omits source media, original prompt and answer strings, reviewer forms, individual ratings, credentials and editorial history.

## Reuse and corrections

Pair the exact kit version and download date with the [repository revision](https://github.com/AmbientIntelligence-Lab/Pavement_Atlas/commits/main/) and the provider's release identifiers. Cite the source projects when using their data or a derived analysis. The ZIP includes `SHA256SUMS` covering all other members with LF text normalization. The web download also has a separate SHA-256 file. The Atlas has no authority to expand upstream use rights.

[Submit a correction](https://ambientintelligence-lab.github.io/Pavement_Atlas/submit.html) with the record ID, release version, source URL, exact locator and proposed change. Submit only information you are authorized to share. The existing contribution form and the 1.4 research graph are distinct interfaces.
