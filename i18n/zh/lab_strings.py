"""Chinese text for the Lab 06 browser lab (DRC violations), except the strings module.

Every word the tool shows lives in platform/tools/violation-markers/violation-markers-strings.js. Its Chinese copy is
i18n/zh/violation-markers-strings.js: build_site.py puts it in docs/zh/tools/violation-markers/ in place of the English
file, after checking that both have the same keys and {placeholders} (tools/strings_shape.mjs).

What is left here are exact (file, English snippet, Chinese text) replacements for the page of the lab
(index.html). If a snippet is no longer found (the lab changed in eda-learning), the build stops, so a
half-translated lab is never published.

Paths are relative to docs/zh/. Rule ids, field names, layer names, shape ids and file names stay as they are.
Vocabulary: violation = 违规, marker list = 标记列表, record = 记录, rule id = 规则 id, deck = 规则 deck,
collect = 收集, width = 宽度, space = 间距, enclosure = 包含, chip = 芯片, layer = 层, shape = 图形.
"""

LAB = "tools/violation-markers/"

STRINGS = [
    # ---------------- page (index.html) ----------------
    (LAB + "index.html", '<html lang="en">', '<html lang="zh">'),
    (LAB + "index.html", "<title>DRC violations — EDA Algorithms Platform</title>",
     "<title>DRC 违规 — EDA Algorithms Platform</title>"),
    (LAB + "index.html", ">Skip to content<", ">跳到内容<"),
    (LAB + "index.html", '<div class="eyebrow">Interactive tool</div>', '<div class="eyebrow">交互工具</div>'),
    (LAB + "index.html", '<h1 id="lab-title">DRC violations</h1>', '<h1 id="lab-title">DRC 违规</h1>'),
    (LAB + "index.html",
     '<p class="lead" id="lab-lead">Five progressive challenges on the tiny chip: collect the marker list, then clear the violations by hand.</p>',
     '<p class="lead" id="lab-lead">小芯片上的五个渐进挑战：收集标记列表，然后手动清除违规。</p>'),
]
