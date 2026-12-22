# Agent Skills du dépôt

Installés le 26/11/2026 à la demande de YORO, depuis
[anthropics/skills](https://github.com/anthropics/skills), commit
`e4bb5d960d87126ff3b3a8af1a104b7db67560ba` (16/11/2026). Licence Apache 2.0
(fichier `LICENSE.txt` de chaque skill). Copiés tels quels, sans modification :
pour les mettre à jour, recopier le dossier depuis un commit plus récent et
relire le `SKILL.md`.

| Skill | Pourquoi il est là |
|---|---|
| `pptx` | La Présentation 1 et les exports PowerPoint sont faits avec pptxgenjs ; le skill porte ses pièges (couleurs, `&` non échappé) et un validateur XML. |
| `docx` | Exports Word et version Word de la Présentation 1 (docx-js) : largeurs de tableau en DXA, rendu LibreOffice pour relire. |
| `pdf` | Lire, découper, vérifier les PDF produits (rapport mensuel, exports). |
| `webapp-testing` | Piloter la page dans Playwright pour vérifier une modification sur le DOM rendu. |
| `frontend-design` | Principes de mise en page pour l'accueil et l'interface. |

**Les règles du projet priment.** `CLAUDE.md` l'emporte sur un skill en cas
de désaccord : direction « Bleu nuit », couleurs de gravité intouchables,
rapports générés à la demande et jamais modifiés sans demande, Chromium
sans `playwright install`, vérification avant/après des exports.

**Écartés après lecture** : les skills communautaires « OSINT » et
« red team » trouvés sur GitHub (reconnaissance offensive, validateurs
d'identifiants) n'ont pas leur place dans un outil de veille ; `xlsx`,
`skill-creator` et les skills de création graphique n'apportent rien au
travail courant ici.

Relu avant installation : chaque `SKILL.md`, et les scripts (aucun appel
réseau ; `office/soffice.py` compile en local une petite cale C pour que
LibreOffice fonctionne quand les sockets Unix sont bloqués).

## Superpowers (16/12/2026)

Quatre skills de méthode tirés de [obra/superpowers](https://github.com/obra/superpowers),
version 7.1.0, commit `522986dabe61efd8bee711a6ffe30df679cf6195`, licence MIT. Markdown
seulement, copiés sans modification (provenance dans `SOURCE.md` de chacun).

| Skill | Pourquoi il est là |
|---|---|
| `verification-before-completion` | Rien n'est annoncé « fait » ou « vert » sans la commande relancée et sa sortie lue : la règle « mesurer, pas estimer » de CLAUDE.md. |
| `test-driven-development` | Un test neuf doit d'abord être vu échouer (piège n° 2 de « Vérifier une modification »). |
| `systematic-debugging` | Cause racine avant correctif ; utile pour les pannes silencieuses (source muette, date mal lue, tranche vide). |
| `receiving-code-review` | Vérifier une remarque de revue (CI, @claude) avant de l'appliquer. |

**Pas installé** : le greffon complet. Son hook de démarrage injecte
`using-superpowers` dans chaque session et impose un skill avant toute réponse ;
`brainstorming` impose des questions avant d'agir (le propriétaire délègue et
lit plus tard) ; worktrees et sous-agents en parallèle consomment le quota sans
gain ici. CLAUDE.md prime toujours.

## Skills propres à SentiqS (22/12/2026)

Écrits ici à la demande de YORO (« skills de veille et de traduction
efficaces »), pas copiés d'ailleurs.

| Skill | Pourquoi il est là |
|---|---|
| `audit-rapports` | Contrôle hebdomadaire et correction des rapports (pages, traduction, classement). |
| `veille-surete` | Collecte, recherche, tri, regroupement, fiche d'alerte : ce que font Dataminr et Crisis24, refait sur sources gratuites et légales. |
| `traduction-surete` | Moteur hors ligne, texte normalisé à l'envoi, contrôle de fidélité (chiffres, écriture, boucle, coupure), banc avec les vrais modèles. |
