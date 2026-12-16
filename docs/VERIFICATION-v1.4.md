# PaveData Atlas 1.4 verification

The release checks concern the 16 December 2026 research snapshot. They test internal calculations, file integrity, controls and rendering. They do not approve an experiment, certify a dataset or replace independent extraction. The original v4.0 register and the 1.4 research layer have different dates and purposes.

## Repeating the checks

After cloning, run `node verify.mjs` and `node scripts/package-site.mjs` from the repository root with Node.js 22 or later. These are also the two pre-deployment commands in [the Pages workflow](../.github/workflows/pages.yml). The built site needs no network service for analysis. For the Python environment and the separate offline run, follow [the kit instructions](../research/README.md). Rebuild generated browser data after an approved research change using `python scripts/build-research.py`. Rebuild the two 3D pages after a scene change using `npm install` and `npm run build`.

|Test|Reference and acceptance criteria|
|---|---|
|Register|233 stable IDs, 699 historical numerical comparisons, 177 original entries and 56 additions. All records have a license category. Negative statements alone cannot count as a pothole label. Unknown counts remain distinct from zero.|
|Research summaries|11 plans refer to 19 resources. Eleven revisions have fixed source locations. The methods index contains 37 distinct locators.|
|Source locators|Reconcile the full CSV against the browser data and the original catalog. There are 219 records with a parsable response across 211 of 224 distinct primary URLs. The other 14 records share 13 primary URLs. Recompute the five bar counts for both units and check the follow-up links and selected rows.|
|Evidence bounds|Recompute all recorded bounds and compare 60 scope and weighting combinations to the reference CSV. Restrict pair comparisons to one profile.|
|Cases|Evaluate both rules for all 21 release–task cases across 16 IDs. The 144 applicable checks contain 22 supported, 11 contradicted and 111 unresolved states. The split policy changes one of the eight provisional blocks.|
|Topics and cohorts|Compare path counts for 42 combinations of test task, nonempty training set and inclusion of validation. Reconcile classification counts, 1,000 partitions, 10 question folds and the RSCD inventory strata.|
|Road sections|Reconstruct all 3,377 target rows across three routes and three year pairs. Compare the counts, support lengths, signed errors and absolute errors for 112 rule, cohort and subset combinations. The Python kit includes a separate SQLite check.|
|Metadata|Both implementations reproduce the decisions in ten worked examples. `python scripts/check-browser-profile.py` checks the browser implementation against all 123 Python controls, including 100 intentional failures. The checker must accept a structurally correct graph that records a blocked use.|
|Geometry and ride|432 ideal-camera configurations include checks by numerical integration and finite differences. The traversal tests include 54 pairs of 12-second runs at 120 Hz across nine surfaces, two vehicles and three speeds. The profiles and response are synthetic.|
|Distribution|All 64 kit inputs are compared with the compressed archive, member checksums and external SHA-256. Offline reproduction was repeated from the unpacked archive in a separate environment. Staging uses an explicit research file list and checks local assets.|
|Contribution|Mock submission tests exercise the optional receiver without live email delivery. The workbook protocol stays at version 1.3.|

## Browser checks at release

The site was exercised on a local server in Chromium with outbound requests blocked. The test set included 320, 390 and desktop layouts, plus intermediate widths for the profile, register, comparison, interval, projection and simulation views.

- Inspect the seven interactive figures under 18 settings, including the case of zero exact matches. Compare captions, counts, selected states, standalone SVG files, CSV output and links to a saved view.
- Open all 233 detail pages and reconcile the endpoint status and case links. Verify register search, zero matches, reset and filtered CSV export. Single-platform selects 207 entries and multi-platform selects 26. U.S. coverage selects 29, including ten tagged for object detection.
- Switch the source explorer between records and distinct primary URLs at 320, 390, 750, 970 and 1,400 pixels. Test keyboard selection, shared addresses, pagination, empty results, saved view restoration, links back to each record, CSV by both units, SVG and the individual JSON source log.
- Change profiles, weights and active filters. In the full labeled profile, year data are present for 84 IDs and unreported for 145. Four unlabeled records have a year. All members of a shared dot remain available in the record menu and download.
- Test the locally loaded JSON input, examples and generated plans. A local file stays in its browser tab. Use the Python checker as the reference for a new graph.
- Change vehicle and sensor, revisit the selected view, switch between scenes, inspect GLB output, compare live and controlled traces, and test reduced motion and the WebGL fallback. Software rendering does not predict the frame rate on another device.

Automated accessibility checks using axe-core 4.11.0 on the 12 initial page states at 1,360 and 390 CSS pixels found no violations after fixes. The additional findings tabs were exercised separately. Automated inspection leaves questions about chart colors, some ARIA states and embedded frames. Recheck keyboard navigation, zoom, screen readers, motion controls and real touch devices when changing the interface. This is not a conformance certification.

## Verification limits

On 16 December 2026 UTC a separate landing-page check returned HTTP 200 and an HTML title for the 70 distinct revision links and 36 numbered Kaggle links in the source explorer. These requests covered landing pages only. The first-pass log keeps its original results, including 14 unresolved cases. An identifier can lead to a different edition from the one used in the historical assessment.

A separate sample of 100 public links used by the resources and methods pages returned 86 HTTP 200 responses on the initial pass. Other responses included delays, interstitials, rate limits and timeouts. The seven distinct DOI identifiers among those exceptions were checked separately with the registries. FHWA resource names, report numbers and alternate locators are included where possible. This pass is distinct from the 233 register endpoint checks. Neither an HTTP status nor a DOI establishes release identity, permission, complete retrieval or scientific adequacy.

The offline package reproduces the advertised calculations from compact inputs. A fresh audit of the upstream files still requires provider access. [Source terms](../research/SOURCES.md), [field definitions](../research/FIELDS.md) and [the correction guide](../research/protocol/review-guide.md) explain these boundaries.
