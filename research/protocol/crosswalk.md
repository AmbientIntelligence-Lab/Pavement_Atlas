# Pavement application profile 1.4

This is a local JSON application profile for an audit. The correspondences below describe a possible export, not a certified implementation of another vocabulary. A complete graph can describe one investigation with many linked releases. Use globally unique identifiers within a graph and retain a persistent URI for each public source. Prefix local identifiers with their release on import. Preserve a private lookup if public segment and vehicle keys must be pseudonymous.

|Local entity or field|Suggested external representation|Information that still needs to travel with the pavement profile|
|---|---|---|
|releases[].family, version|A versioned dcat:Dataset linked to a series or earlier dataset. Use dcat:version for the version label and dcat:previousVersion only after confirming direction.|Which upstream release, copy, subset and task are being evaluated. A relationship log also contains weak common-host associations that must never become provenance edges automatically.|
|distribution, manifest_sha256|A dcat:Distribution with dcat:accessURL for a landing page or dcat:downloadURL for a direct file. A Croissant FileObject may identify a concrete archive. A FileSet can describe patterns of files within it.|Use the digest of the actual object it identifies. A manifest digest is not the digest of an archive. Record authority, permissions and verified retrieval separately.|
|license, license_scope|dct:license for the material it actually governs. Attach distribution-specific statements to that distribution.|Parent-image rights, conditions on redistribution and permission for a named purpose. A missing string is unknown.|
|sources, findings and supersedes|Represent evidence artifacts as prov:Entity and the checking operation as prov:Activity. Link the activity to its inputs with prov:used and a revised finding to its predecessor with prov:wasRevisionOf where appropriate.|Locator, access instant, state, alternative evidence, affected release, scope and uncertainty. Keep corrections, even when they reverse a decision.|
|releases[].counts|Croissant RecordSet and Field descriptions for a concrete count table.|One count per explicitly typed subset and basis. Maintain separate statements for paths, unique bytes, captures, annotations and independent groups.|
|captures, items and derived_from|Croissant RecordSet rows with fields and references for source keys. Use prov:wasDerivedFrom for a confirmed transformation and prov:wasGeneratedBy for its activity.|Parent group and candidate versus confirmed identity. Record the drive, platform, time base, calibration, image transform, label method and exposure across tasks.|
|annotations and supersedes|A distinct record set for annotation versions. A PROV revision relation is appropriate for a confirmed replacement.|Record scheme, target unit, negative convention, state, method, digest and predecessor. Retain incompatible labels separately when neither claim replaces the other.|
|segments and surveys|Separate tables and explicit keys. A geometry or linear reference must identify the versioned road unit.|Preserve lane and direction, surveyed width, units, chainage, section geometry version, reference method, uncertainty and observation status.|
|treatments and matches|Events and link tables with provenance. One item can match several surveys and an observation can precede a treatment.|Do not convert missing work history to no work. Preserve overlap, lag, match quality, coverage, excluded intervals and a valid-at date.|
|evaluations|A task description plus explicit input and reference record sets. A run may be a prov:Activity with named outputs.|The intended population, permitted use, trainable material, metric, uncertainty unit, protected groups, time boundary, tolerances and decision evidence.|

## How to use the example files

1. Verify the source artifact outside the graph. Write a release and typed count record with a locator. Example HRP4K has two distinct version records. Only sampled retrieval is claimed. The supplied records do not grant access.
2. Write the observation and item keys. Connect an item to its capture and any known inputs. Keep only confirmed derivations in the graph. Inferred source groups must be described as such in a finding. State the evidence and grouping assumption.
3. For a field quantity, attach a survey and section using the same lane, direction, unit and date convention. State whether the measurement is observed, unavailable or unrated. Keep a measured zero. Do not set an unmeasured quantity to zero.
4. For a benchmark, declare all modalities previously accessible to training, prompt retrieval and tuning, and select the split units appropriate to the deployment scenario. Missing history limits the claim. For prediction, freeze information at origin and require a later outcome. The linked example is deliberately synthetic.
5. Validate typing and references using the schema and code/check_profile.py, then inspect the sources supporting each value and the outputs in data/cases.csv. Passing structural checks does not verify the statements that a provider or reviewer entered. Evaluate representativeness, privacy, authorization and engineering adequacy separately.

## Standards used for correspondence

- [W3C DCAT 3](https://www.w3.org/TR/vocab-dcat-3/) for dataset, distribution and version descriptions.
- [W3C PROV-O](https://www.w3.org/TR/prov-o/) for entities, activities and derivation.
- [Croissant 1.1](https://docs.mlcommons.org/croissant/docs/croissant-spec-1.1.html) for resource, record set, field and source descriptions.
- [JSON Schema 2020-12](https://json-schema.org/draft/2020-12/json-schema-validation) for structural validation.

No automatic transformation to JSON-LD is asserted. Recheck vocabulary versions on export. The unit of an analysis and a claim about intended use are not interchangeable with a catalogue description.

## Boundaries of the 1.4 reference implementation

Use code/check_profile.py with the protocol directory at the same level as code. It checks both the JSON schema and cross-record constraints. All ten example graphs are local. Inspect the example flag before interpreting results. An example with all conditions recorded is still an example. See reference/examples.json for the recorded status of each file.

- Section checks use intervals with a closed start and open end on a common agency, network, route, direction and lane. Distinct road names referring to the same place need prior reconciliation. A comparable network version, reference and coordinate system are required. Touching endpoints alone do not create overlap.
- Retain the source date precision. A survey month or an unknown lane, as in example-hpms.json, can document an observation. The stronger check needs an instant with an explicit offset, known lane and direction, observed target, declared tolerances, one accepted link per input and documented work history. If a target spans several candidate links, reconcile its spatial support and justify aggregation outside the checker first. Never fabricate a timestamp or location to pass a test.
- Implemented engineering targets are fatigue area in square metres, future IRI in metres per kilometre and future inspection priority as a binary decision. Other quantities can be recorded. They need their own rules before a positive linkage can be checked. Contemporaneous matches cannot span recorded work. Forecasts require a declared horizon and time of origin and account for label availability. The maintenance example also requires cost history and budget. It does not estimate a treatment effect.
- A benchmark invoking an engineering target needs both a valid link and a valid split. Capture, parent, digest, dialogue and declared derivation links are considered across the graph. Extra split requirements depend on the question. Keys cannot reveal a missing road, undisclosed pretraining, unrecorded repairs or mistakes in a provider manifest. Permissions and retrieval status are input statements. They require independent checking.
