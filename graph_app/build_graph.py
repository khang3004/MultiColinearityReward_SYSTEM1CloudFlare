#!/usr/bin/env python3
"""
Deterministic Knowledge Graph builder for the Multi_Colinearity core research repo.

Uses the official `graphify` library (AST extraction, NetworkX graph build,
Leiden community detection, god-node & surprise analysis, GRAPH_REPORT.md)
augmented with a lightweight deterministic parser for R scripts, Quarto (.qmd),
Jupyter notebooks (.ipynb), and core research provenance.

Zero LLM API keys required — safe to run in <2s on every `git push`.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

import networkx as nx
from graphify import analyze, build as gbuild, cluster as gcluster, export as gexport, report as greport
from graphify.extract import collect_files, extract as gextract

REPO_ROOT = Path(__file__).resolve().parent.parent
GRAPHIFY_OUT = REPO_ROOT / "graphify-out"
APP_DATA_OUT = REPO_ROOT / "graph_app" / "data" / "graph-data.js"


def git_meta() -> dict[str, str]:
    def _run(args: list[str]) -> str:
        try:
            return subprocess.check_output(args, cwd=REPO_ROOT, text=True, stderr=subprocess.DEVNULL).strip()
        except Exception:
            return "unknown"

    return {
        "commit": _run(["git", "rev-parse", "--short", "HEAD"]),
        "branch": _run(["git", "rev-parse", "--abbrev-ref", "HEAD"]),
        "built_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    }


def make_node(
    nid: str,
    label: str,
    file_type: str,
    source_file: str,
    *,
    source_line: int | None = None,
    summary: str = "",
    category: str = "code",
    confidence: str = "EXTRACTED",
) -> dict:
    node = {
        "id": nid,
        "label": label,
        "file_type": file_type,
        "source_file": source_file,
        "category": category,
        "confidence": confidence,
    }
    if source_line is not None:
        node["source_line"] = source_line
    if summary:
        node["summary"] = summary
    return node


def make_edge(
    source: str,
    target: str,
    relation: str,
    *,
    confidence: str = "EXTRACTED",
    source_file: str = "",
    weight: float = 1.0,
) -> dict:
    return {
        "source": source,
        "target": target,
        "relation": relation,
        "confidence": confidence,
        "source_file": source_file,
        "weight": weight,
    }


def extract_r_and_research(root: Path) -> tuple[list[dict], list[dict]]:
    nodes: list[dict] = []
    edges: list[dict] = []
    seen_nodes: set[str] = set()

    def add_node(n: dict) -> None:
        if n["id"] not in seen_nodes:
            seen_nodes.add(n["id"])
            nodes.append(n)

    # 1. Core External / Data / Research Concept Anchors
    anchors = [
        make_node(
            "dataset_helpsteer2",
            "nvidia/HelpSteer2 (N=2,000)",
            "dataset",
            "README.md",
            category="data",
            summary="Human-rated LLM responses with helpfulness (Y_true) and 4 auxiliary human labels.",
        ),
        make_node(
            "model_clef_9b",
            "Cloudflare/clef-flash (9B)",
            "model",
            "python_preprocess/extract_features.py",
            category="model",
            summary="Stage 1 System One 9B judge scoring 10 rubric dimensions (X1..X10).",
        ),
        make_node(
            "model_clef_27b",
            "Cloudflare/clef (27B Flagship)",
            "model",
            "python_preprocess/extract_features.py",
            category="model",
            summary="Stage 2 System One 27B flagship judge scoring clef27b_X1..X10 for RQ4 scaling audit.",
        ),
        make_node(
            "artifact_real_csv",
            "data/real_clef_reward.csv",
            "dataset",
            "data/real_clef_reward.csv",
            category="data",
            summary="Tidy 2,000 × 29 real dataset (0 NaNs): Y_true, 4 human labels, 10 Clef-9B & 10 Clef-27B rubrics.",
        ),
        make_node(
            "concept_grpo",
            "GRPO / RLVR Reward Modeling",
            "concept",
            "README.md",
            category="research",
            summary="Group-relative Advantage A_i = (R_i - mu_R)/(sigma_R + eps); sign flips reorder winners.",
        ),
        make_node(
            "rq1_dummy_bias",
            "RQ1: Dummy Trap & Domain Shift",
            "research_question",
            "r_analysis/01_dummy_and_diagnostics.R",
            category="research",
            summary="Dummy Variable Trap, Partial F-test (Task_Domain F=10.45, p=8.3e-7), Type I vs III SS, mean-centering.",
        ),
        make_node(
            "rq2_halo_effect",
            "RQ2: Natural vs. Judge-Induced Halo",
            "research_question",
            "r_analysis/01_dummy_and_diagnostics.R",
            category="research",
            summary="Human Max VIF 1.34 vs. Matched Clef-9B Max VIF 7.34 (5.5x); 4x4 Discriminant Validity matrix.",
        ),
        make_node(
            "rq3a_remedies",
            "RQ3A: 5-Model Remedies & PCR",
            "research_question",
            "r_analysis/02_models_and_pcr.R",
            category="research",
            summary="Shared 10-Fold CV comparing OLS, Ridge, Lasso, Elastic Net, and back-projected PCR (PC1-PC3).",
        ),
        make_node(
            "rq3b_bootstrap",
            "RQ3B: Pairs Bootstrap Weight Stability",
            "research_question",
            "r_analysis/03_beta_stability_bootstrap.R",
            category="research",
            summary="Non-parametric Pairs Bootstrap (R=1,000): Ridge cuts CI width -41.2%, Lasso cuts sign flips 36.4% -> 4.62%.",
        ),
        make_node(
            "rq4_scaling",
            "RQ4: 9B vs. 27B Scaling Paradox",
            "research_question",
            "r_analysis/04_scaling_halo_effect.R",
            category="research",
            summary="3x judge scaling lifts R2 (+34.5%) & validity (+41.4%) but leaves Halo collinearity (GVIF 4.13) intact.",
        ),
    ]
    for a in anchors:
        add_node(a)

    # 2. Parse R scripts deterministically
    r_dir = root / "r_analysis"
    r_files = sorted(p for p in r_dir.glob("*.R") if p.is_file())
    r_script_ids: dict[str, str] = {}

    for rf in r_files:
        rel = str(rf.relative_to(root))
        nid = f"r_script_{rf.stem}"
        r_script_ids[rf.name] = nid
        text = rf.read_text(encoding="utf-8", errors="ignore")
        lines = text.splitlines()
        # First header comment lines as summary
        header_comments = [
            ln.lstrip("# ").strip()
            for ln in lines[:12]
            if ln.strip().startswith("#") and not set(ln.strip()) <= {"#", "=", "-"}
        ]
        summary = " ".join(header_comments[:2])[:180] or f"R analysis module ({len(lines)} lines)."
        add_node(make_node(nid, rf.name, "r", rel, source_line=1, summary=summary, category="r_analysis"))

        # Functions in R
        for idx, line in enumerate(lines, 1):
            m_fn = re.match(r"^\s*([A-Za-z0-9_.]+)\s*<-\s*function\s*\(", line)
            if m_fn:
                fn_name = m_fn.group(1)
                fn_id = f"{nid}_fn_{fn_name}"
                add_node(
                    make_node(
                        fn_id,
                        f"{fn_name}()",
                        "r",
                        rel,
                        source_line=idx,
                        summary=f"R helper function defined in {rf.name}:{idx}.",
                        category="r_analysis",
                    )
                )
                edges.append(make_edge(nid, fn_id, "defines", source_file=rel))

        # source(...) dependencies
        for m_src in re.finditer(r'source\(\s*["\']([^"\']+)["\']', text):
            target_name = Path(m_src.group(1)).name
            target_id = f"r_script_{Path(target_name).stem}"
            edges.append(make_edge(nid, target_id, "sources", source_file=rel))

        # Dataset read
        if "real_clef_reward.csv" in text or "load_reward_data" in text:
            edges.append(make_edge(nid, "artifact_real_csv", "consumes", source_file=rel))

        # Output figures generated
        for m_fig in re.finditer(r'fig0[1-7]_[A-Za-z0-9_]+\.png', text):
            fig_name = m_fig.group(0)
            fig_id = f"fig_{Path(fig_name).stem}"
            add_node(
                make_node(
                    fig_id,
                    fig_name,
                    "figure",
                    f"r_analysis/outputs/{fig_name}",
                    category="output",
                    summary=f"Publication figure generated by {rf.name}.",
                )
            )
            edges.append(make_edge(nid, fig_id, "generates", source_file=rel))

    # 3. Parse Quarto report
    qmd = r_dir / "final_report.qmd"
    if qmd.exists():
        rel = str(qmd.relative_to(root))
        q_text = qmd.read_text(encoding="utf-8", errors="ignore")
        add_node(
            make_node(
                "quarto_final_report",
                "final_report.qmd",
                "quarto",
                rel,
                source_line=1,
                summary="Publication-grade Quarto report (HTML + XeLaTeX PDF) synthesizing RQ1–RQ4 with inline R values.",
                category="report",
            )
        )
        for m_fig in set(re.findall(r'fig0[1-7]_[A-Za-z0-9_]+\.png', q_text)):
            fig_id = f"fig_{Path(m_fig).stem}"
            if fig_id in seen_nodes:
                edges.append(make_edge("quarto_final_report", fig_id, "embeds", source_file=rel))
        for rf_name, rf_id in r_script_ids.items():
            if rf_name != "install_packages.R":
                edges.append(make_edge("quarto_final_report", rf_id, "synthesizes", confidence="INFERRED", source_file=rel))

    # 4. Parse Colab notebook & README
    nb = root / "python_preprocess" / "colab_runner.ipynb"
    if nb.exists():
        rel = str(nb.relative_to(root))
        add_node(
            make_node(
                "nb_colab_runner",
                "colab_runner.ipynb",
                "notebook",
                rel,
                source_line=1,
                summary="5-cell Google Drive-synced Colab A100/L4 runner with CCU auto-kill.",
                category="python_preprocess",
            )
        )
        edges.append(make_edge("nb_colab_runner", "artifact_real_csv", "orchestrates", source_file=rel))

    readme = root / "README.md"
    if readme.exists():
        add_node(
            make_node(
                "doc_readme",
                "README.md",
                "markdown",
                "README.md",
                source_line=1,
                summary="Project overview, benchmark tables, animated seminar previews, and 30-second quickstart.",
                category="report",
            )
        )
        edges.append(make_edge("doc_readme", "concept_grpo", "documents", source_file="README.md"))
        edges.append(make_edge("doc_readme", "quarto_final_report", "links_to", source_file="README.md"))

    # 5. Cross-layer Research Provenance Edges (honest INFERRED / EXTRACTED links)
    provenance_edges = [
        ("dataset_helpsteer2", "model_clef_9b", "scored_by", "EXTRACTED", "python_preprocess/extract_features.py"),
        ("dataset_helpsteer2", "model_clef_27b", "scored_by", "EXTRACTED", "python_preprocess/extract_features.py"),
        ("model_clef_9b", "artifact_real_csv", "populates", "EXTRACTED", "python_preprocess/extract_features.py"),
        ("model_clef_27b", "artifact_real_csv", "populates", "EXTRACTED", "python_preprocess/extract_features.py"),
        ("r_script_01_dummy_and_diagnostics", "rq1_dummy_bias", "answers", "EXTRACTED", "r_analysis/01_dummy_and_diagnostics.R"),
        ("r_script_01_dummy_and_diagnostics", "rq2_halo_effect", "answers", "EXTRACTED", "r_analysis/01_dummy_and_diagnostics.R"),
        ("r_script_02_models_and_pcr", "rq3a_remedies", "answers", "EXTRACTED", "r_analysis/02_models_and_pcr.R"),
        ("r_script_03_beta_stability_bootstrap", "rq3b_bootstrap", "answers", "EXTRACTED", "r_analysis/03_beta_stability_bootstrap.R"),
        ("r_script_04_scaling_halo_effect", "rq4_scaling", "answers", "EXTRACTED", "r_analysis/04_scaling_halo_effect.R"),
        ("rq1_dummy_bias", "concept_grpo", "informs", "INFERRED", "r_analysis/final_report.qmd"),
        ("rq2_halo_effect", "concept_grpo", "motivates", "INFERRED", "r_analysis/final_report.qmd"),
        ("rq3a_remedies", "rq3b_bootstrap", "evaluated_by", "INFERRED", "r_analysis/03_beta_stability_bootstrap.R"),
        ("rq3b_bootstrap", "concept_grpo", "stabilizes", "INFERRED", "r_analysis/03_beta_stability_bootstrap.R"),
        ("rq4_scaling", "rq2_halo_effect", "tests_scaling_of", "INFERRED", "r_analysis/04_scaling_halo_effect.R"),
        ("quarto_final_report", "concept_grpo", "reports_on", "INFERRED", "r_analysis/final_report.qmd"),
    ]
    for src, tgt, rel_name, conf, sfile in provenance_edges:
        edges.append(make_edge(src, tgt, rel_name, confidence=conf, source_file=sfile))

    return nodes, edges


def main() -> None:
    GRAPHIFY_OUT.mkdir(parents=True, exist_ok=True)
    APP_DATA_OUT.parent.mkdir(parents=True, exist_ok=True)

    # 1. Run official graphify AST extraction on python_preprocess/
    py_dir = REPO_ROOT / "python_preprocess"
    code_files = [p for p in collect_files(py_dir) if p.suffix in (".py", ".sh")]
    ast_result = gextract(code_files, cache_root=REPO_ROOT, root=REPO_ROOT)

    # Tag AST nodes with category="python_preprocess"
    py_entry_id = None
    for n in ast_result.get("nodes", []):
        n["category"] = "python_preprocess"
        n.setdefault("confidence", "EXTRACTED")
        if n.get("label") in ("main", "run_extraction", "extract_features.py") and "extract_features.py" in n.get("source_file", ""):
            if py_entry_id is None or n.get("label") == "main":
                py_entry_id = n["id"]

    # 2. Extract R scripts, Quarto report, Notebook & Research Concepts
    r_nodes, r_edges = extract_r_and_research(REPO_ROOT)

    # Bridge Python AST entrypoints to notebook, models & real CSV
    if py_entry_id:
        r_edges.append(make_edge("nb_colab_runner", py_entry_id, "invokes", source_file="python_preprocess/colab_runner.ipynb"))
        r_edges.append(make_edge(py_entry_id, "model_clef_9b", "runs_stage1", source_file="python_preprocess/extract_features.py"))
        r_edges.append(make_edge(py_entry_id, "model_clef_27b", "runs_stage2", source_file="python_preprocess/extract_features.py"))
        r_edges.append(make_edge(py_entry_id, "artifact_real_csv", "exports", source_file="python_preprocess/extract_features.py"))

    # Link sync_drive.sh AST node if present
    for n in ast_result.get("nodes", []):
        if "sync_drive.sh" in n.get("source_file", ""):
            r_edges.append(make_edge("nb_colab_runner", n["id"], "synced_via", confidence="INFERRED", source_file="python_preprocess/sync_drive.sh"))
            break

    semantic_chunk = {"nodes": r_nodes, "edges": r_edges, "hyperedges": [], "input_tokens": 0, "output_tokens": 0}

    # 3. Build unified NetworkX graph via official graphify.build
    G = gbuild.build([ast_result, semantic_chunk], root=REPO_ROOT, dedup=True)

    # 4. Community detection, cohesion, god nodes, surprising bridges & questions
    communities = gcluster.cluster(G, resolution=1.0)
    cohesion = gcluster.score_all(G, communities)
    raw_labels = gcluster.label_communities_by_hub(G, communities)
    gods = analyze.god_nodes(G, top_n=12)
    surprises = analyze.surprising_connections(G, communities, top_n=8)
    questions = analyze.suggest_questions(G, communities, raw_labels, top_n=6)

    meta = git_meta()

    # 5. Export official graphify-out/graph.json & GRAPH_REPORT.md
    gexport.to_json(
        G,
        communities,
        str(GRAPHIFY_OUT / "graph.json"),
        force=True,
        built_at_commit=meta["commit"],
        community_labels=raw_labels,
    )

    detect_stub = {
        "total_files": len(code_files) + 8,
        "total_words": 18500,
        "files": {"code": [str(p.relative_to(REPO_ROOT)) for p in code_files]},
    }
    report_md = greport.generate(
        G,
        communities,
        cohesion,
        raw_labels,
        gods,
        surprises,
        detect_stub,
        {"input": 0, "output": 0},
        str(REPO_ROOT),
        suggested_questions=questions,
        built_at_commit=meta["commit"],
    )
    (GRAPHIFY_OUT / "GRAPH_REPORT.md").write_text(report_md, encoding="utf-8")

    # 6. Prepare clean web payload for graph_app/data/graph-data.js
    node_to_comm: dict[str, int] = {}
    for cid, members in communities.items():
        for m in members:
            node_to_comm[m] = int(cid)

    betweenness = nx.betweenness_centrality(G) if G.number_of_nodes() > 0 else {}

    web_nodes = []
    for nid, attrs in G.nodes(data=True):
        deg = G.degree(nid)
        web_nodes.append(
            {
                "id": nid,
                "label": attrs.get("label", nid),
                "file_type": attrs.get("file_type", "code"),
                "source_file": attrs.get("source_file", ""),
                "source_line": attrs.get("source_line"),
                "category": attrs.get("category", "python_preprocess" if str(attrs.get("source_file", "")).startswith("python_preprocess") else "r_analysis"),
                "summary": attrs.get("summary", ""),
                "community": node_to_comm.get(nid, 0),
                "degree": deg,
                "centrality": round(float(betweenness.get(nid, 0.0)), 4),
            }
        )

    web_edges = []
    for u, v, attrs in G.edges(data=True):
        web_edges.append(
            {
                "source": u,
                "target": v,
                "relation": attrs.get("relation", "relates_to"),
                "confidence": attrs.get("confidence", "EXTRACTED"),
                "source_file": attrs.get("source_file", ""),
                "weight": float(attrs.get("weight", 1.0)),
            }
        )

    # Human-friendly community summary
    web_communities = []
    for cid, members in sorted(communities.items(), key=lambda kv: -len(kv[1])):
        cats = Counter(G.nodes[m].get("category", "code") for m in members if m in G.nodes)
        hub = max(members, key=lambda m: G.degree(m) if m in G.nodes else 0)
        web_communities.append(
            {
                "id": int(cid),
                "label": raw_labels.get(cid, f"Cluster {cid}"),
                "size": len(members),
                "cohesion": round(float(cohesion.get(cid, 0.0)), 3),
                "dominant_category": cats.most_common(1)[0][0] if cats else "code",
                "hub_id": hub,
                "hub_label": G.nodes[hub].get("label", hub) if hub in G.nodes else hub,
            }
        )

    conf_counts = Counter(e["confidence"] for e in web_edges)
    payload = {
        "meta": {
            "project": "Multi_Colinearity — GRPO Reward Halo Effect",
            "subtitle": "Core Research Knowledge Graph (Python Extraction → R Statistical Modeling → Quarto Report)",
            "corpus": "python_preprocess/, r_analysis/, README.md",
            "commit": meta["commit"],
            "branch": meta["branch"],
            "built_at": meta["built_at"],
            "node_count": len(web_nodes),
            "edge_count": len(web_edges),
            "community_count": len(web_communities),
            "extracted_edges": conf_counts.get("EXTRACTED", 0),
            "inferred_edges": conf_counts.get("INFERRED", 0),
        },
        "nodes": web_nodes,
        "edges": web_edges,
        "communities": web_communities,
        "godNodes": [
            {
                "id": g.get("id", ""),
                "label": g.get("label", ""),
                "degree": g.get("edges", g.get("degree", 0)),
                "source_file": G.nodes[g["id"]].get("source_file", "") if g.get("id") in G.nodes else "",
            }
            for g in gods
        ],
        "surprises": [
            {
                "source": s.get("source", ""),
                "target": s.get("target", ""),
                "relation": s.get("relation", ""),
                "why": s.get("why", ""),
            }
            for s in surprises
        ],
        "questions": [q.get("question", str(q)) if isinstance(q, dict) else str(q) for q in questions],
    }

    js_text = "window.GRAPH_APP_DATA = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n"
    APP_DATA_OUT.write_text(js_text, encoding="utf-8")

    print(
        f"[graph_app] Built knowledge graph: {len(web_nodes)} nodes, {len(web_edges)} edges, "
        f"{len(web_communities)} communities (commit {meta['commit']})"
    )
    print(f"  -> {GRAPHIFY_OUT / 'graph.json'}")
    print(f"  -> {GRAPHIFY_OUT / 'GRAPH_REPORT.md'}")
    print(f"  -> {APP_DATA_OUT}")


if __name__ == "__main__":
    main()
