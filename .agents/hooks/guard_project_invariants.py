#!/usr/bin/env python3
"""Workspace PreToolUse hook enforcing Multi_Colinearity project invariants.

Enforces three non-negotiable rules from AGENTS.md:
1. Python/R Boundary: blocks statistical modeling imports inside python_preprocess/.
2. Anti-Leakage: blocks placing human_* labels inside RUBRIC_VARS / CLEF27B_VARS.
3. Typography: blocks 'Times New Roman' inside r_analysis/final_report.qmd.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

PY_FORBIDDEN_RE = re.compile(
    r"\b(statsmodels|variance_inflation_factor|sklearn\.linear_model|sklearn\.decomposition|"
    r"scipy\.stats\.(linregress|f_oneway|ttest))\b"
)
TNR_RE = re.compile(r"times\s+new\s+roman", re.IGNORECASE)
HUMAN_IN_RUBRIC_RE = re.compile(
    r"(RUBRIC_VARS|CLEF27B_VARS)\s*<-\s*c\([^)]*human_(correctness|coherence|complexity|verbosity)",
    re.DOTALL,
)


def extract_written_text(args: dict) -> str:
    parts: list[str] = []
    if isinstance(args.get("Content"), str):
        parts.append(args["Content"])
    if isinstance(args.get("Replacement"), str):
        parts.append(args["Replacement"])
    for edit in args.get("Edits") or []:
        if isinstance(edit, dict) and isinstance(edit.get("Replacement"), str):
            parts.append(edit["Replacement"])
    return "\n".join(parts)


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        print(json.dumps({"decision": "allow"}))
        return 0

    tool_call = payload.get("toolCall") or {}
    args = tool_call.get("args") or {}
    raw_path = args.get("Path") or ""
    norm_path = Path(raw_path).as_posix()
    text = extract_written_text(args)

    # Guard 1: Python/R language boundary
    if "python_preprocess/" in norm_path and norm_path.endswith(".py"):
        m = PY_FORBIDDEN_RE.search(text)
        if m:
            print(
                json.dumps(
                    {
                        "decision": "deny",
                        "reason": (
                            f"[AGENTS.md Boundary] Statistical modeling import '{m.group(0)}' "
                            "is forbidden inside python_preprocess/. Keep 100% of modeling in r_analysis/."
                        ),
                    }
                )
            )
            return 0

    # Guard 2: Anti-leakage in 00_data_prep.R
    if norm_path.endswith("r_analysis/00_data_prep.R") and HUMAN_IN_RUBRIC_RE.search(text):
        print(
            json.dumps(
                {
                    "decision": "deny",
                    "reason": (
                        "[AGENTS.md Anti-Leakage] human_* labels must NEVER be added to "
                        "RUBRIC_VARS or CLEF27B_VARS."
                    ),
                }
            )
        )
        return 0

    # Guard 3: Typography (no Times New Roman in final_report.qmd)
    if norm_path.endswith("r_analysis/final_report.qmd") and TNR_RE.search(text):
        print(
            json.dumps(
                {
                    "decision": "deny",
                    "reason": (
                        "[Typography Guard] 'Times New Roman' is forbidden in final_report.qmd. "
                        "Use CMU Serif (cmunrm.otf) body + bold Avenir Next headings."
                    ),
                }
            )
        )
        return 0

    print(json.dumps({"decision": "allow"}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
