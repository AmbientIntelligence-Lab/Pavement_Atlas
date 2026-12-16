# PaveData Atlas 1.4

[Explore the Atlas](https://ambientintelligence-lab.github.io/Pavement_Atlas/) · [Findings](https://ambientintelligence-lab.github.io/Pavement_Atlas/?figure=overlap#findings) · [Task guide](https://ambientintelligence-lab.github.io/Pavement_Atlas/evaluation.html) · [Metadata](https://ambientintelligence-lab.github.io/Pavement_Atlas/profile.html) · [Methods](https://ambientintelligence-lab.github.io/Pavement_Atlas/methods.html) · [Research kit](https://ambientintelligence-lab.github.io/Pavement_Atlas/research/PaveData-1.4.zip)

Find a pavement dataset, check a proposed experiment and record how an image or sensor reading relates to a pavement observation. Version 1.4 brings the research snapshot of 16 December 2026 to the 233 records retained in the v4.0 comparison workbook. The original IDs, historical evidence and contribution workflow are preserved.

![Atlas home page and linked image-overlap display](docs/screenshots/home.jpg)

## Start with a question

|Research question|Where to start|What to keep with the result|
|---|---|---|
|Which releases have a suitable target?|[Register](https://ambientintelligence-lab.github.io/Pavement_Atlas/#register) and [guide](https://ambientintelligence-lab.github.io/Pavement_Atlas/guide.html)|ID, exact distribution, source locator, acquisition unit and reuse terms|
|Which source can I revisit?|[Source checks](https://ambientintelligence-lab.github.io/Pavement_Atlas/methods.html#source-checks) and [unresolved links](https://ambientintelligence-lab.github.io/Pavement_Atlas/methods.html?kind=unresolved#source-checks)|Access date, DOI or revision, scope of the check and follow-up evidence|
|Does the proposed split protect the right unit?|[21 release checks](https://ambientintelligence-lab.github.io/Pavement_Atlas/evaluation.html#cases)|Task, input and reference samples, grouping key, split policy and remaining checks|
|Do related tasks reuse test images?|[Overlap figure](https://ambientintelligence-lab.github.io/Pavement_Atlas/?figure=overlap#findings)|Training tasks, whether tuning counts, target and path denominator|
|Does the evaluation depend on sampling or answer repetition?|[Class mix](https://ambientintelligence-lab.github.io/Pavement_Atlas/?figure=balance#findings), [language](https://ambientintelligence-lab.github.io/Pavement_Atlas/?figure=language#findings) and [linked drives](https://ambientintelligence-lab.github.io/Pavement_Atlas/?figure=drives#findings)|Reference rule, groups, held-out roles and basis of uncertainty|
|How does a change in reporting boundaries affect carry-forward error?|[Road intervals](https://ambientintelligence-lab.github.io/Pavement_Atlas/sections.html?row=1123)|Reporting years, measured support, eligibility and the set retained by each rule|
|What would I need to document for my own study?|[Metadata explorer](https://ambientintelligence-lab.github.io/Pavement_Atlas/profile.html) and [crosswalk](research/protocol/crosswalk.md)|Source evidence, capture, item ancestry, grouping, segment, survey and evaluation conditions|

Seven interactive findings support links to a selected view, accessible tables, CSV downloads and standalone SVGs. The documentation view can follow the register filters. All other studies retain their own fixed populations. Use the control labels and source notes when quoting a result.

The [release-year view](https://ambientintelligence-lab.github.io/Pavement_Atlas/#releaseYears) keeps IDs with missing dates visible. Select a dot or use the menus to inspect tied records. Export the current profile with its weights and year coverage. The recorded year describes the release and can differ from capture time.

![Comparison of exact encoded inputs across training and test roles](docs/screenshots/findings.jpg)

## Evidence and limits

- The catalog contains 177 initial entries and 56 retained vehicle additions. Of 248 source rows, 14 additional aliases and one probable RSCD match were consolidated. IDs can describe families, versions, mirrors and compilations. Several records can share observations. See [provenance](data/provenance.json) and [import notes](data/DATA_NOTES.md).
- The 229 labeled records have 16 core checks across access, annotation, documentation, sample accounting, collection and acquisition. The four unlabeled records omit the three annotation checks. An endpoint response could be parsed for 219 IDs. A response alone cannot confirm the files, terms or identity of a version.
- Within an active domain, the lower bound is the fraction supported (Y). The upper bound is one minus the fraction contradicted (N). Unknown (U) and conflicting (X) items remain unresolved. Weight active domains equally by default. At those weights only 15 of 26,106 labeled pairs separate strictly. [Inspect two records](https://ambientintelligence-lab.github.io/Pavement_Atlas/#readiness) to compare their intervals and per-check evidence. Touching intervals overlap.
- The [evaluation reference](research/protocol/tasks.psv) contains 11 task plans and links to [19 candidate methods and designs](research/reference/models.json). The [21 cases](research/data/cases.csv) were selected to test particular claims across 16 IDs. The default rule blocks eight comparisons and leaves 13 pending. These provisional judgments were prepared with AI assistance and await independent assessment. They cannot estimate the prevalence of benchmark problems.
- The [research profile](research/protocol/pavedata.schema.json) has a structural schema and a separate checker for cross-record constraints. Explore four observed and six synthetic examples. Check JSON on your device, then run the reference implementation before relying on its results. A well-formed graph can record a blocked use.

![Tracing a release and a conflicting annotation in the metadata explorer](docs/screenshots/profile.jpg)

## Reproduce a result

Start with [the kit instructions](research/README.md), [definitions](research/FIELDS.md), [upstream attribution and conditions](research/SOURCES.md) and [the correction procedure](research/protocol/review-guide.md). Full source imagery, raw dialogue text, individual assessments, model weights and editorial records are excluded. Some inventory summaries require the original provider files for fresh verification. All inputs to the advertised offline calculations are included.

From the repository root, use a virtual environment. The analytical environment was tested with Python 3.14.7. Dependency installation requires a package source. The subsequent checks run offline.

```sh
python -m pip install -r research/requirements.txt
python research/code/test_profile.py
python research/code/reproduce.py
python scripts/check-browser-profile.py
python scripts/build-research.py
node verify.mjs
```

The builder regenerates the browser data and [PaveData-1.4.zip](research/PaveData-1.4.zip) from the [public file list](scripts/kit-files.json). The ZIP includes a SHA-256 manifest, and the [archive digest](research/PaveData-1.4.zip.sha256) identifies the download. Protect the input files when reproducing a snapshot. The optional agency fetcher is separate from the offline run.

### Register downloads

Use search and facets to find records, then **Export CSV** to save the selected rows. Detail pages such as [DS-096](https://ambientintelligence-lab.github.io/Pavement_Atlas/dataset.html?id=DS-096) offer metadata JSON, a catalog BibTeX entry, the historical check evidence and relevant release decisions. Follow the provider's instructions for access and attribution. Country dots are approximate national anchors. The [catalog JSON](data/catalog.json), [workbook](data/Compared_All_Platforms_TH_v4.0.xlsx), [methodology document](data/Compared_All_Platforms_TH_v4.0.docx) and [rubric](data/rubric.json) are included.

![Search results for crack-related records](docs/screenshots/register.jpg)

## Camera geometry, vehicles and road response

The [camera example](https://ambientintelligence-lab.github.io/Pavement_Atlas/capture.html) projects an ideal pinhole view onto a level road. Tilt the camera, change travel speed or frame rate and compare area overlap with centerline overlap. Select an image row to see longitudinal and transverse spacing. Export the geometry as SVG or the 101 sampled positions as CSV. The teaching assumptions and derivation are on the page.

![Projection of successive frames onto a level plane](docs/screenshots/capture.jpg)

The [sensor explorer](https://ambientintelligence-lab.github.io/Pavement_Atlas/av-model-simulation.html) includes educational reconstructions of Waymo I-PACE, Cybercab, Aurora truck and Rivian EDV, plus a generic survey vehicle and a driver-supervised assistance vehicle. Select a marker or search an annotation, inspect the source notes, switch views or export an assembled model as GLB. Sensor placement and coverage are schematic. Related dataset links describe the association with each vehicle.

![Vehicle lab with sensor inspector](docs/screenshots/vehicle-lab.jpg)

In the [driving scene](https://ambientintelligence-lab.github.io/Pavement_Atlas/driving-simulation.html), approach one of eight surface features or use a smooth reference. The scene starts paused. Focus it for W / Up to accelerate, S / Down to brake, A / D to steer, Space to pause and R to reset. Switch camera, lighting, weather or vehicle. The embedded scenes share vehicle choice.

Compare the axle inputs with the body response in a controlled 12-second pass or the live route. The generated CSV identifies the mode and time of each sample. These synthetic traces cannot measure roughness, tire loads or condition. See [simulation assumptions](src/models/SIMULATION-NOTES.md) and [model alternatives](https://ambientintelligence-lab.github.io/Pavement_Atlas/methods.html#vehicles). Three.js 0.180.0 and WebGL 2 render the scenes. The sensor index and fixed-speed chart work without WebGL.

![Synthetic road input, axle traces and vertical body displacement](docs/screenshots/response.jpg)


## Contribute a correction or dataset

Use the [community form](https://ambientintelligence-lab.github.io/Pavement_Atlas/submit.html) and [field guide](https://ambientintelligence-lab.github.io/Pavement_Atlas/schema.html). Provide the release name, source URL, year, reuse terms and supporting evidence. Mark an unknown license or year as **Unknown**. For a correction, add the Atlas ID and the exact location of the new evidence. The form collects a name, email and consent for private follow-up.

The submission workbook retains schema version 1.3. The separate research graph uses 1.4. Automatic email delivery is disabled in this checkout. The form prepares an Excel attachment and a pre-addressed email to the lab review team. Attach the workbook and send it from your email application to complete delivery. The static site cannot send messages or publish contributions itself. A separate, optional [Google receiver](docs/SUBMISSIONS.md) needs its own deployment and validation.

## Run and maintain the site

Serve the repository with Node.js 22 or later. The built site requires no package installation. From the repository root run the following and open [the local preview](http://127.0.0.1:4184).

```sh
node serve.mjs
```

The 3D workspaces are built from `src/av-app.js` and `src/driving-app.js`, their templates, styles, scene utilities and the six model configurations under `src/models/`. Install the pinned packages and rebuild after editing those sources.

```sh
npm install
npm run build
npm run check
npm run package:site
```

The committed HTML bundles run on GitHub Pages. Plain chart and register JavaScript is served directly. `node verify.mjs` runs the catalog, facet, analysis, archive, geometry and example checks. Contribution tests use mock services and send no email. See the [release verification notes](docs/VERIFICATION-v1.4.md).

To re-import an approved workbook, use `python scripts/import-data.py --source-dir ..` in an environment with `openpyxl` and `python-docx`. The importer can use the copies under `data/`. Review changes against [the relationship evidence](data/provenance.json) and [vehicle associations](data/vehicle-associations.json). A new catalog requires a corresponding review of the versioned research layer before release. The historical migration script is outside the normal build.

### Repository map

|Location|Purpose|
|---|---|
|`index.html` and `dataset.html`|Findings, facets, gallery, comparison, stable IDs and full record views|
|`evaluation.html`, `profile.html`, `sections.html`, `capture.html` and `methods.html`|Study design, evidence graphs, interval alignment, camera geometry and references|
|`research/`|Offline protocol, compact analytical inputs, code, expected results and ZIP|
|`guide.html`, `schema.html` and `submit.html`|Use, contribution metadata and submission form|
|`src/`, `assets/` and `data/`|Source, local media, v4.0 snapshot, register and generated browser data|
|`scripts/` and `integrations/`|Validation, packaging and optional submission receiver|
|`licenses/`, `CREDITS.md` and `docs/`|Attribution, use conditions, screenshots and verification|

### Publication and citation

A push to `main` triggers [the Pages workflow](.github/workflows/pages.yml). It verifies the committed site, stages the public files under `_site/` and deploys the result. The package excludes generated analytical results, local environments, developer tests outside published documentation, private research records and editor history. The site uses paths relative to the repository subdirectory.

> Ambient Intelligence Lab. *PaveData Atlas*, version 1.4. Research snapshot of 16 December 2026. [Atlas](https://ambientintelligence-lab.github.io/Pavement_Atlas/).

Record the exact Git revision and download date. Cite each upstream release, including its version, URL or DOI, and follow its own license. The Atlas snapshot has no archival DOI. See [credits](CREDITS.md), [source terms](research/SOURCES.md), [version history](CHANGELOG.md) and [the repository](https://github.com/AmbientIntelligence-Lab/Pavement_Atlas) for software and data notices. This edition introduces no blanket license over third-party material.
