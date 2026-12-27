"""French page text for the Lab 06 site landing page (mechanical translation of strings.py EN).

Same keys, same value types, same list lengths as EN in i18n/strings.py — loaded there and
shape-checked against EN. Identifiers, file paths, HTML tags, the course URL and the
"EDA Algorithms Platform" / "DRC for EDA" brands stay untranslated; "{n}" in quiz_intro is kept.
"""
from __future__ import annotations

COURSE_URL = "https://github.com/yongfu-li/eda-learning"

FR = {
    "lang": "fr",
    "title": "Lab 06 — Violations DRC · DRC for EDA",
    "description": "Lab 06 du cours DRC for EDA : un run signoff collecte tout le deck de règles en une seule liste de marqueurs, raconté en cinq courtes leçons animées, avec un lab interactif dans le navigateur, un vérificateur Python et un quiz.",
    "crumb": "DRC for EDA · <strong>Lab 06</strong>",
    "toc_label": "Sur cette page",
    "langs_aria": "Langue",
    "nav_lessons": "Leçons",
    "nav_lab": "Lab interactif",
    "nav_implement": "Implémenter",
    "nav_quiz": "Quiz",
    "nav_transcript": "Transcription",
    "theme_dark": "Sombre",
    "theme_light": "Clair",
    "theme_label": "Changer le thème clair / sombre",
    "theme_toggle_title": "Thème clair / sombre (mémorié ; s'applique aussi aux leçons et au lab)",
    "eyebrow": "Lab 06 · Marqueurs de violation",
    "h1": "Violations DRC",
    "lead": "Un vrai run signoff exécute tout le deck de règles en une passe et rapporte chaque violation dans une seule liste. Ce lab construit cette liste : d'abord les enregistrements width, puis space, puis enclosure, chacun portant l'identifiant de règle du deck qui l'a produit — et les déclenchements booléens du deck restent dehors. Cinq courtes leçons racontent l'histoire, puis le lab dans le navigateur vous laisse faire la collecte vous-même.",
    "lessons_h2": "Leçons animées",
    "lessons_intro": "Cinq courtes leçons, dessinées en direct dans le navigateur et racontées par une voix. La suivante démarre toute seule ; faites une pause et devinez quand une question apparaît. La voix suit la langue de cette page, et le menu de sous-titres sous chaque leçon propose aussi les autres langues.",
    "lessons_title": "Leçon animée",
    "part_titles": ["Une exécution, une liste", "Le pipeline de collecte", "L'identifiant de règle", "Une liste, trois enregistrements", "Le piège du booléen, et ensuite"],
    "lab_h2": "Lab interactif",
    "lab_img_alt": "Le lab violations DRC dans le navigateur : la petite puce avec ses cinq formes, le tableau des marqueurs avec sa colonne d'identifiant de règle et le badge de comptage",
    "lab_intro": "Lancez-le et jouez avec, directement dans le navigateur :",
    "lab_items": [
        "Choisissez une étape sur la barre de difficulté (1 Échauffement → 5 Sign-off) : sa puce de départ se charge immédiatement.",
        "Cliquez une forme pour la sélectionner, faites-la glisser pour la déplacer, faites glisser une poignée carrée pour la redimensionner — ou poussez-la avec les flèches (Maj+Flèche la redimensionne).",
        "Appuyez sur Collect : le pipeline s'exécute et le défi actif est vérifié aussitôt — la table des marqueurs se remplit et le badge de compte se met à jour.",
        "Bloqué ? L'indice affiche une ligne. Le mode Bac à sable débloque le menu déroulant des préréglages et la Révélation d'étude pour jouer librement.",
    ],
    "lab_outro": "Cinq défis progressifs vérifient ce que vous avez construit, pas le bouton que vous avez appuyé. Rien ne passe au chargement, à la Réinitialisation, depuis un préréglage du Bac à sable ou depuis la Révélation d'étude, et une modification après un run annule ce run.",
    "lab_btn": "Ouvrir le lab",
    "impl_h2": "Implémenter (piste A)",
    "impl_intro": f'Écrivez vous-même <code>collect_violations</code>, à partir des règles écrites, et vérifiez-le contre les goldens. Les commandes ci-dessous s\'exécutent dans le <a href="{COURSE_URL}">dépôt du cours</a>, depuis <code>courses/learn_drc/module02-03-violation-markers/</code>.',
    "files": [
        ("examples/tiny_drc.json", "Les cinq formes, trois couches et le deck de huit règles (canonique)"),
        ("examples/violation_markers_check.py", "Auto-vérification golden ; --impl vérifie votre code, --vs-node compare avec JavaScript, --json émet les données de leçon"),
        ("examples/ex_boolean_excluded.json", "Déclenchement booléen présent, zéro violation de géométrie : collect rapporte 0"),
        ("examples/ex_collect_order.json", "Le deck liste la règle space en premier : la liste commence quand même par width"),
        ("examples/ex_equal_limit.json", "Les trois types exactement à la limit : 0 violation (l'égalité passe)"),
        ("examples/ex_enclosure_detail.json", "Any-pass-wins, detail du premier outer en échec, detail null"),
        ("examples/ex_touching.json", "Le x-touching viole (gap 0) ; le y-touching ne forme aucune paire"),
    ],
    "quiz_h2": "Quiz",
    "quiz_intro": "{n} questions rapides sur ce lab. Choisissez une réponse pour chacune, puis vérifiez.",
    "quiz_check": "Vérifier mes réponses",
    "quiz_reset": "Réinitialiser",
    "quiz_pass": "réussi",
    "quiz_fail": "réessayez",
    "quiz_true": "Vrai",
    "quiz_false": "Faux",
    "transcript_summary": "Transcription complète de la narration",
    "footer": f'Lab 06 du cours DRC for EDA, depuis la <a href="{COURSE_URL}">EDA Algorithms Platform</a> (CC BY 4.0). Build de révision, pas encore fusionné dans le dépôt du cours.',
    # lab page header (the lab itself is translated with i18n/<lang>/lab_strings.py and i18n/<lang>/violation-markers-strings.js)
    "lab_brand": "DRC for EDA · Lab 06",
    "lab_nav_home": "Accueil Lab 06",
    "lab_nav_lessons": "Leçons animées",
    "lab_footer": f'Lab 06 · Violations DRC — fait partie du cours DRC de la <a href="{COURSE_URL}">EDA Algorithms Platform</a> (CC BY 4.0).',
}
