"""French text for the Lab 06 browser lab (DRC violation markers), except the strings module.

Every word the tool shows at run time lives in platform/tools/violation-markers/violation-markers-strings.js. Its French copy is
i18n/fr/violation-markers-strings.js: the build puts it in docs/fr/tools/violation-markers/ in place of the English file,
after checking that both have the same keys and functions.

What is left here are exact (file, English snippet, French text) replacements for the static page of the lab
(index.html). If a snippet is no longer found (the lab page changed in eda-learning), the build stops, so a
half-translated lab is never published.

Paths are relative to docs/fr/. Rule ids (W.M1, S.M1, E.VIA_M2, B.VIA_M1_not_M2), layer names (M1, M2, VIA),
shape ids, CSS classes, element ids and the "EDA Algorithms Platform" brand stay as they are.
Vocabulary: violation = violation, marker list = liste de marqueurs, record = enregistrement,
rule id = identifiant de règle, collect = collecte/collecter, width = width, space = space,
enclosure = enclosure, chip = puce, layer = couche, shape = forme, signoff = signoff.
"""

LAB = "tools/violation-markers/"

STRINGS = [
    # ---------------- page (index.html) ----------------
    (LAB + "index.html", '<html lang="en">', '<html lang="fr">'),
    (LAB + "index.html", "<title>DRC violations — EDA Algorithms Platform</title>",
     "<title>Violations DRC — EDA Algorithms Platform</title>"),
    (LAB + "index.html", ">Skip to content<", ">Aller au contenu<"),
    (LAB + "index.html", '<div class="eyebrow">Interactive tool</div>', '<div class="eyebrow">Outil interactif</div>'),
    (LAB + "index.html", '<h1 id="lab-title">DRC violations</h1>', '<h1 id="lab-title">Violations DRC</h1>'),
    (LAB + "index.html",
     '<p class="lead" id="lab-lead">Five progressive challenges on the tiny chip: collect the marker list, then clear the violations by hand.</p>',
     '<p class="lead" id="lab-lead">Cinq défis progressifs sur la petite puce : collectez la liste de marqueurs, puis effacez les violations à la main.</p>'),
]
