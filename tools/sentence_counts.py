#!/usr/bin/env python3
"""Print the spoken-sentence count of every slide of one transcript (lesson-animator's splitter).

    python3 tools/sentence_counts.py <transcript.md> [--teacher ../eda-learning-lab06-drc]

Used to check a FR/ZH translation against the English per-slide counts before running the full
tools/check_sentences.py (which needs all three languages present).
"""
from __future__ import annotations

import argparse
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, "/home/capeur/.vibe/skills/lesson-animator/scripts")
import lessonlib  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("transcript", type=Path)
ap.add_argument("--teacher", type=Path, default=HERE.parent / "eda-learning-lab06-drc")
args = ap.parse_args()

path = args.transcript.expanduser().resolve()
teacher = args.teacher.expanduser().resolve()
import re
nums = [int(n) for n in re.findall(r"^##\s+Slide\s+(\d+)\s*[—–-]", path.read_text(encoding="utf-8"), flags=re.M)]
sents = lessonlib.slide_sentences(path, 1, max(nums), teacher)
c = Counter(s["slide"] for s in sents)
print(f"{path.name}: {len(sents)} sentences over {len(nums)} slides")
print(" ".join(f"{n}:{c.get(n, 0)}" for n in nums))
