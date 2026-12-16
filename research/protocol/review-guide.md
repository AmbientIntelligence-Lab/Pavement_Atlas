# How to document a new release check

Use a fresh release–task pair for every claim. A review of a landing page, a sample opened locally and a complete rerun have different scopes. Record the largest scope actually inspected.

1. State the target population, observation unit, task, claim and intended use before inspecting the data. Save the record ID, version or commit and the chosen distribution. Distinguish the original source and copies. A DOI for a paper may identify a different object.
2. Define a denominator such as listed paths, downloaded images, unique digests, captures, drive groups or lane-section surveys. Record the split, inclusion rules, exclusions, missing files and available negatives. Label units precisely.
3. Use a source locator for every affirmative or negative finding. Include the relevant file, table, figure, field or code path, access date, evidence type and uncertainty. Describe contradictions in the same scope. Keep a proposed correction alongside its prior entry.
4. Apply each core criterion only when eligible. Y requires evidence for the exact proposition. N requires contradictory evidence. U covers incomplete or untested claims. X records unresolved conflict between applicable accounts. Mark a non-applicable item separately. Absence of evidence is insufficient for N.
5. Document label alignment separately from the presence of sample imagery. L4 requires a documented review or correction practice. Name what was checked, who or what checked it, and how. A report describing the inspection of boxes overlaid on source images can document review. Merely publishing a paired picture, a file-format check or a generic quality claim is insufficient. Record independent adjudication and quantitative reliability separately.
6. Apply validation questions to the proposed benchmark. Check clocks, poses and calibration for aligned sensors. Add engineering checks for the observation unit, reference protocol, sampled area, date, lane, work history, missingness and validated outcome. A surface class cannot stand in for a field quantity or a maintenance decision.
7. For a performance claim, audit shared digests, source images, transforms, sites, drives, text retrieval pools, tuning inputs, pretraining information and neighboring observations. Record the strictest grouping justified by available evidence. A plausible shared parent should trigger further investigation even when an exact-byte rule remains undecided.
8. Show separate conclusions for version identity, target fit, permission, retrieval, split independence and reference linkage. An observed failure can stop a named comparison. Leave unsupported conditions pending and specify exactly what additional evidence would change that outcome.

## AI assistance and independent assessment

A machine can propose evidence locators, summarize a declared unit and flag contradictory metadata. It must state what it actually inspected. Mask the old verdicts, adjudication and reviewer identities when collecting a fresh assessment. Two outputs from the same assistant do not supply independent human judgments.

For reliability work, freeze the item definitions and sampling plan, pilot the protocol on cases that will be excluded from the blinded set, then preserve separate dated ratings before discussion. Report case and item counts, missing and inapplicable items, a full cross-tabulation, marginal frequencies, agreement against a simple constant rule and uncertainty clustered at the release level. Treat a prevalence-sensitive coefficient cautiously. Record disagreements and the evidence behind every adjudicated change.

A reusable row header is provided below. Keep personal and sensitive records outside public submissions.

```csv
release_id,version,distribution,task,claim,criterion,applicable,state,accessed_utc,source_url,locator,unit,denominator,evidence_type,observation,counterevidence,limitations,next_check
```
