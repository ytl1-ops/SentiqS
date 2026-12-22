---
name: traduction-surete
description: Traduire les actus de SentiqS (FR ⇄ EN, et depuis le portugais, l'espagnol, l'arabe) avec le moteur gratuit hors ligne, sans jamais afficher un chiffre faux, un titre coupé ou une langue mêlée. À utiliser pour un titre mal traduit, à moitié anglais ou masqué, pour ajouter un terme au glossaire, changer de modèle ou mesurer la qualité de traduction.
---

# Traduction sûre SentiqS

Règle de YORO : **jamais une actu dans une autre langue que celle de l'appli ;
traduction impossible = ne pas afficher.** Pour la sûreté, un bilan faux est
pire qu'une actu absente.

## 1. Où vit quoi

| Étape | Fichier |
|---|---|
| Job (collecte 30 min + passage horaire) | `scripts/collecte-planifiee.js`, `scripts/traduire-cache.js`, `.github/workflows/traduction-actus.yml` |
| Choix des textes, mémoire, contrôle | `scripts/lib/traduction-actus.js` |
| Modèles hors ligne | `scripts/traducteur-local.py` : OPUS-MT tc-big en→fr et pt/es→fr (CC-BY 4.0, crédité dans les mentions légales), Argos (OPUS-MT) fr→en, pt/ar/es→en |
| Règles pures (testées) | `web/js/noyau.js` : `texteATraduire`, `traductionInfidele`, `traductionInachevee`, `titreLuUtilisable` |
| Affichage | la page lit `a.tr = { fr: {t, s}, en: {t, s} }` ; rien n'est traduit dans le navigateur |

Services en ligne coupés par défaut (`TRADUCTION_EN_LIGNE=1` pour un essai
seulement). Un service payant (DeepL, Google Cloud) = accord écrit de YORO.

## 2. Avant le modèle : le texte envoyé (`texteATraduire`)

Mesuré le 22/12/2026 : le modèle fr→en coupe ou abîme un titre à
l'apostrophe et au guillemet typographiques (« Rap’Adio… » → « Rap »,
« N’Djaména » → « N的Djamena ») et à la barre « | » ; un titre tout en
capitales ressort en charabia ou sans accents (« FRONTIRE »). Vers l'anglais,
on envoie apostrophes et guillemets droits (le modèle tc-big vers le
français les gère et garde ’ et « ») ; partout « : » pour « | » et les
suites de mots en capitales en casse de titre (« Storm Kills Child », mots
de deux lettres comme VP gardés). Le texte affiché d'origine ne change pas.
Banc du 22/12/2026 : 30 infidèles → 6 sur 33 signalées, 200 témoins
identiques.

## 3. Après le modèle : le contrôle (`traductionInfidele`)

Refusée, jamais rangée, retirée du cache si déjà là, refaite au passage
suivant :
- **chiffres** : un nombre de la traduction absent de l'original (titre et
  chapô), ou un nombre de l'original perdu (titre seulement, le chapô envoyé
  peut être borné). Admis : nombres en lettres (FR/EN/PT/ES, « dix-huit »,
  « cinquantaine »), chiffres romains, ×1 000 / ×1 000 000 (« 30 mil »,
  « R108m »), heure 24 h ↔ 12 h, unités (m², CO₂), « 24 heures sur 24 ».
  Non contrôlé pour un original arabe (nombres en lettres pas encore lus) ;
- **ecriture** : caractère chinois, cyrillique, arabe… absent de l'original ;
- **boucle** : même groupe de 4 mots 3 fois (sauf si l'original se répète) ;
- **coupee** : titre de 40 signes rendu en moins du tiers.

Et `traductionInachevee` : traduction française qui garde des mots anglais.

## 3 bis. La langue d'origine

Sans langue connue, le traducteur hors ligne ne fait rien (services en ligne
coupés). La page (`detectLangue`) marque « other » la plupart des titres
courts : le job relit la langue avec `langueSure` puis `langueProbable`
(noyau, job seulement, ne devine jamais sans avance nette). Une demande des
navigateurs déjà dans la langue voulue est effacée. Le 22/12/2026, 0 → 90
traductions sur 300 demandes bloquées depuis le 18/12.
Lire au journal du job « Traduction des actus » la ligne « Demandes de
traduction des navigateurs » : « 0 traduite » sur des centaines = panne.

## 4. Corriger un défaut vu par YORO

1. Retrouver l'actu dans un cache figé
   (`git show origin/claude/audit-rendus-banc:cache.json`) : original + `a.tr`.
2. Nommer la cause : texte envoyé (§2), modèle (terme mal rendu), contrôle
   trop lâche (§3), ou affichage.
3. Terme mal rendu de façon répétée : glossaire de sortie `GLOSSAIRE_FR`
   (`traducteur-local.py`), motif strict à mots entiers, jamais un nom propre.
4. Test d'abord, vu échouer : `scripts/test/traduction-surete.test.js`.
5. Banc avec les vrais modèles (le bac à sable n'atteint pas leurs serveurs) :
   workflow temporaire sur la branche, modèles relus du cache Actions
   (`argos-modeles-…`, `tcbig-ct2-int8-v2`), AVANT/APRÈS imprimés au journal.
   Modèle : banc du 22/12/2026 (`banc-traduction-surete`).
6. Compter ce qui se masque en plus : un contrôle plus strict cache des actus ;
   le dire à YORO avec le chiffre.

## 5. Limites connues (22/12/2026)

- Note de risques et Présentation 1 n'existent qu'en français (gabarits, pas
  traduction d'actus) : chantier à part.
- Noms propres parfois déformés (« Cafunfo » → « Cafulf ») : non détecté.
- Moteur gratuit un peu en dessous de DeepL ; YORO a choisi le gratuit.

## 6. Économie

Ne jamais traduire dans la page. Mémoire : une traduction rangée est reprise
(clé = langue + texte d'origine) ; seuls les nouveaux textes coûtent.
