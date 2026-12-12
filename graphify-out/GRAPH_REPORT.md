# Graph Report - Multi_Colinearity  (2026-12-12)

## Corpus Check
- 11 files · ~18,500 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 94 nodes · 144 edges · 12 communities (4 shown, 8 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.5)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `630197c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- 01_dummy_and_diagnostics.R
- load_stratified_helpsteer2
- data/real_clef_reward.csv
- extract_features.py
- run_clef_stage
- 03_beta_stability_bootstrap.R
- main
- load_dotenv_file
- free_gpu_memory
- assemble_and_export

## God Nodes (most connected - your core abstractions)
1. `run_clef_stage()` - 10 edges
2. `main()` - 8 edges
3. `load_stratified_helpsteer2()` - 7 edges
4. `assemble_and_export()` - 7 edges
5. `load_jsonl_checkpoint()` - 5 edges
6. `append_jsonl_checkpoint()` - 5 edges
7. `generate_mock_dataset()` - 5 edges
8. `GRPO / RLVR Reward Modeling` - 5 edges
9. `load_dotenv_file()` - 4 edges
10. `resolve_hf_token()` - 4 edges
11. `free_gpu_memory()` - 4 edges
12. `parse_args()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `RQ1: Dummy Trap & Domain Shift` --informs--> `GRPO / RLVR Reward Modeling`  [INFERRED]
  r_analysis/01_dummy_and_diagnostics.R → README.md
- `RQ3B: Pairs Bootstrap Weight Stability` --stabilizes--> `GRPO / RLVR Reward Modeling`  [INFERRED]
  r_analysis/03_beta_stability_bootstrap.R → README.md
- `RQ2: Natural vs. Judge-Induced Halo` --motivates--> `GRPO / RLVR Reward Modeling`  [INFERRED]
  r_analysis/01_dummy_and_diagnostics.R → README.md
- `nvidia/HelpSteer2 (N=2,000)` --scored_by--> `Cloudflare/clef (27B Flagship)`  [EXTRACTED]
  README.md → python_preprocess/extract_features.py
- `nvidia/HelpSteer2 (N=2,000)` --scored_by--> `Cloudflare/clef-flash (9B)`  [EXTRACTED]
  README.md → python_preprocess/extract_features.py
- `RQ4: 9B vs. 27B Scaling Paradox` --tests_scaling_of--> `RQ2: Natural vs. Judge-Induced Halo`  [INFERRED]
  r_analysis/04_scaling_halo_effect.R → r_analysis/01_dummy_and_diagnostics.R
- `RQ3A: 5-Model Remedies & PCR` --evaluated_by--> `RQ3B: Pairs Bootstrap Weight Stability`  [INFERRED]
  r_analysis/02_models_and_pcr.R → r_analysis/03_beta_stability_bootstrap.R

## Import Cycles
- None detected.

## Communities (12 total, 8 thin omitted)

### Community 0 - "01_dummy_and_diagnostics.R"
Cohesion: 0.12
Nodes (4): GRPO / RLVR Reward Modeling, RQ1: Dummy Trap & Domain Shift, RQ2: Natural vs. Judge-Induced Halo, RQ4: 9B vs. 27B Scaling Paradox

### Community 1 - "load_stratified_helpsteer2"
Cohesion: 0.21
Nodes (4): heuristic_domain_bucket(), load_stratified_helpsteer2(), generate_mock_dataset(), main()

### Community 2 - "data/real_clef_reward.csv"
Cohesion: 0.17
Nodes (4): nvidia/HelpSteer2 (N=2,000), Cloudflare/clef (27B Flagship), Cloudflare/clef-flash (9B), sync_drive.sh script

### Community 5 - "run_clef_stage"
Cohesion: 0.52
Nodes (3): append_jsonl_checkpoint(), load_jsonl_checkpoint(), run_clef_stage()

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assemble_and_export()` connect `assemble_and_export` to `load_stratified_helpsteer2`, `extract_features.py`, `run_clef_stage`, `main`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `01_dummy_and_diagnostics.R` be split into smaller, more focused modules?**
  _Cohesion score 0.11904761904761904 - nodes in this community are weakly interconnected._
- **Why does `run_clef_stage()` connect `run_clef_stage` to `free_gpu_memory`, `extract_features.py`, `main`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Why does `load_stratified_helpsteer2()` connect `load_stratified_helpsteer2` to `extract_features.py`, `run_clef_stage`, `main`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._