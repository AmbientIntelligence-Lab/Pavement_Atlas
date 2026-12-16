# Source attribution and reuse

Evidence freeze 16 December 2026 UTC. For a study, cite the edition of the Atlas, the repository commit, the upstream release and the exact distribution used. A reference to this kit cannot replace source attribution. [Source locators](reference/sources.csv) and [case-specific links](data/cases.csv) accompany the kit.

## Register and scenarios

The [source log](reference/source_checks.csv) preserves provider links, reported identifiers and metadata observations from 16 December. A review of the 14 initial exceptions supplied additional leads for 13 records. The original AEL link remained unresolved. [Amhaz and colleagues](https://doi.org/10.1109/TITS.2015.2477675) provide a related research reference for that search. Confirm any release, subset and distribution directly with its provider before use.

The 233 stable IDs, item definitions and historical states are from the [Ambient Intelligence Lab register and methodology](https://github.com/AmbientIntelligence-Lab/Pavement_Atlas/tree/main/data) (comparison workbook 4.0). The December evidence layer preserves the original states. The analyses, proposed profile and scenarios were developed with AI assistance. They have not undergone independent blinded verification. The downloadable material excludes reviewer identities and individual assessments. The public cases are provisional judgments for specified uses. They are open to correction.

## Provider material and derived counts

**PaveBench.** Dexiang Li, Zhenning Che, Haijun Zhang, Dongliang Zhou, Zhao Zhang and Yahong Han. [Study description, arXiv:2604.02804](https://arxiv.org/abs/2604.02804) and [MML-Group release at revision 7afe6072](https://huggingface.co/datasets/MML-Group/PaveBench/tree/7afe6072d79cff4c592318d99a01a1dad89f195f). The [provider card](https://huggingface.co/datasets/MML-Group/PaveBench) specifies [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Respect noncommercial and share-alike conditions for covered material. Changes in the PaveBench derivatives include grouping paths by digest, suppressing identifiers, assigning folds, replacing text by equality classes and adding provisional question codes. We calculated overlap, classification mix and image-blocked text statistics from these derivatives. This license notice applies to the PaveBench-derived material, including `task_counts.json.gz` and `question_groups.json.gz`. The companion software and other sources are separate works.

**Released prediction files.** Ali Abdulkadhim Taher, Suhad Malallah Kadhem and Ekhlas Falih Naser. [Leakage-Controlled Road Damage Classification Dataset and Code, v5](https://doi.org/10.5281/zenodo.24526637), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We connected the declared session pairs, joined manifest and prediction keys, aggregated true and predicted classes within linked groups and recomputed summaries and resampling ranges. `data/drive_blocks.json`, `protocol/example-drives.json` and `reference/drives.json` incorporate these transformations. No source crop, full prediction list or reader form is distributed here.

**RSCD.** Tong Zhao, Junxiang He, Jingcheng Lv, Delei Min and Yintao Wei. [Study](https://doi.org/10.1109/TITS.2023.3264588), [provider and terms](https://thu-rsxd.com/dxhdiefb/), [secondary inventory at 957b9dbb](https://huggingface.co/datasets/rezzzq/RSCD-1million/tree/957b9dbb25172d2b32bb7b853a671be8f2d5c69b). The provider specifies CC BY-NC. We compared JPEG inventories by relative path, size and a sample of hashes. Only statistical summaries are included. Do not use a different license field on a secondary listing as clearance for the underlying data.

**HRP4K.** [Dataset study](https://doi.org/10.1038/s41597-026-07317-w) and the metadata records for [1.0](https://doi.org/10.5281/zenodo.17522874) and [1.01](https://doi.org/10.5281/zenodo.21941931). The graph transcribes distribution identifiers, counts, observations and source credit for the purpose of comparing inventories. It includes no training images.

**Highway Performance Monitoring System.** U.S. Department of Transportation, Federal Highway Administration, Office of Highway Policy Information. [2024 Spatial All Sections](https://data.transportation.gov/d/42um-tgh5) and Roadway Events for [2021](https://data.transportation.gov/d/trfk-mhda), [2022](https://data.transportation.gov/d/fsfq-kawt), [2023](https://data.transportation.gov/d/8gz6-23ex) and [2024](https://data.transportation.gov/d/4wpf-u82y). The five U.S. DOT view records designated these sources “Public Domain U.S. Government” on the check date. The extract selects two event items in three route windows, retains native identifiers and units, and adds a separately computed comparison between adjacent years. See [the field manual](https://highways.fhwa.dot.gov/sites/fhwa.dot.gov/files/policy/policyinformation/hpms/fieldmanual/hpms_field_manual_dec2016.pdf). This is an independent analysis. No endorsement by any agency or provider is implied.

## Application profile

Consult the [crosswalk](protocol/crosswalk.md) for the exact correspondences with W3C DCAT, PROV-O, MLCommons Croissant and JSON Schema. Six synthetic examples use `example.org` and carry no evidence about a real system. The four records flagged as non-synthetic are bounded descriptions. A successful test provides no assurance about the rights, measurements or generalizability of any deployment.

The [repository](https://github.com/AmbientIntelligence-Lab/Pavement_Atlas) is the source of record for original-code licensing. No statement here changes a third party's terms.


## Model references

The [model and comparison guide](reference/models.json) identifies each candidate by project URL and, where available, a revision and immutable link. The task plans pair them with controls and specific failure cases. These references were reviewed on 16 December 2026. They are separate from the 21 release assessments. Cite the upstream study or repository and check code, weight, input and deployment permissions separately before running a model. No candidate downloads or model executions are part of this kit.
