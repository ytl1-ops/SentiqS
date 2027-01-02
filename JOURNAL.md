# Journal SentiqS

Lu par chaque conversation (PC ou téléphone) avant d'agir, mis à jour avant de répondre à YORO.
Entrées courtes, la plus récente en haut ; garder une vingtaine de lignes au plus.

## Attend le oui de YORO (branches d'essai, pas en ligne)

- 02/01 (17 h 30) : branche `essai/juridique` (contient `accueil` et `ville`) — CGU et confidentialité (personnes citées, prix et traductions indicatifs, pas un service d’urgence) ; accueil « Décider » + pays sans actu, aussi dans l’envoi à l’équipe. Aperçu « juridique ». PAS en ligne.
- 02/01 (16 h 20) : branche `essai/accueil` (contient `essai/ville`) — accueil FR/EN : « corrélations » (fonction disparue) remplacé par « Chaque matin », rapports actuels, pays du fait, Afrique/International. Aperçu « accueil ». PAS en ligne.
- 02/01 (16 h) : branche `essai/ville` — « Ville introuvable » : second essai de position, région ou pays à défaut de ville, dernier lieu gardé, choix manuel du pays ; prix à la pompe vérifiés (CI, Gabon ; `historique/prix-pompe.json`, à revoir chaque mois). Aperçu « ville ». PAS en ligne.
- 02/01 (13 h 30) : « Met en ligne » (15 h 35) : pays du fait (titres « Pays : … », pays seul, titres arabes, crédits photo) et qualité des rendus (âge/bétail/cumuls hors bilans, fausses localités, querelle politique hors incidents, message du Bulletin = PDF, tableurs en clair, accents). Contrôle des rendus sans défaut. MIS EN LIGNE. Reste : traductions automatiques maladroites, événements d'agenda qui n'en sont pas.
- 02/01 (12 h 45) : « Met en ligne » : Flux : onglets Afrique (défaut) / International ; Flash info, tableau de bord et actus à traiter séparés ; les actus hors d'Afrique ne s'affichaient pas dans le Flux « Tous les pays » (corrigé). Documents inchangés. MIS EN LIGNE.
- 02/01 (12 h 12), « Met en ligne » : identités d’envoi — partages = Paramètres (module, sinon identité active ; le dernier partage ne les remplace plus), « Alertes pays » a son « Signé par », « Rapport complet » renommé « Présentation 1 et note de risques », composeurs et bulletins programmés alignés, « Autre nom » synchronisé sur le compte. MIS EN LIGNE.
- 02/01 (11 h 55), « Continue et met en ligne » : six modules rarement ouverts chargés à la demande (`chargerModule`), scripts d’ouverture 262 → 196 Ko compressés. MIS EN LIGNE. Nouveau module rare = même chemin, plus `A_LA_DEMANDE` (hors ligne) et `MODULES_A_DEMANDE` (version).
- 02/01 (11 h 30) : purge des rendus, fiche pays allégée et « Média national » MIS EN LIGNE (« met en ligne »). Plafond de poids : `scripts/test/poids-appli.test.js` (ne fait que descendre). Suite possible : découper la page principale.
- 02/01 (11 h 10) : branche `essai/purge-rendus` — un seul bulletin par pays (2 600 copies datées supprimées, 25 Mo → 1 Mo) ; rapports PowerPoint/Word/PDF en release, à télécharger (transfert fait par la collecte après la mise en ligne).
- 02/01 (9 h 45) : Google « bloqué » après la mise en ligne — la CSP `frame-src` n'avait pas `'self'`, la fenêtre de connexion web.app était refusée. Corrigé et MIS EN LIGNE. Reste : essai de YORO sur son téléphone.
- 02/01 (9 h 35) : branche `essai/etiquette-media` — « Agence nationale » réservé aux agences de presse ; les autres médias : « Média national ».
- 02/01 (9 h 30) : connexion Google — URI web.app ajoutée au client OAuth (compte a3fyee, seul à avoir accès au projet ; yorot225 ne l'a pas), `DOMAINE_AUTH_HOSTING = true`. MIS EN LIGNE. Reste : essai réel sur le téléphone de YORO.
- 02/01 (9 h 30) : branche `essai/sans-reprise` — un fait = une carte dans tous les modules et documents, tous les médias cités avec leur lien (1 054 actus → environ 920 cartes). Cotation inchangée. MIS EN LIGNE (« met en ligne »).
- 02/01 (8 h 45) : branche `essai/suite-flux` — Flux : « Afficher 40 actus de plus » les ajoute sous celles déjà affichées (« Suite · 41 – 80 »). Vérifié sur écran de téléphone. MIS EN LIGNE (« Met en ligne »).
- 02/01 (8 h 25) : `essai/bruit` (seules les actus pouvant toucher la sûreté d'un pays ; Agenda sans filtre) et `essai/envois-fiables` (e-mails et partages de fichiers) : MIS EN LIGNE le 02/01 (« Met en ligne »). Restent à tester : tri des actus à l'usage, réception réelle sur téléphone.

- 02/01 (7 h 30) : branche `essai/identite-envoi` — image partagée signée « Direction de la Sûreté » (identités pré-remplies restées sur l'appareil) : écartées ; tête de l'image = « Envoyé par » ; tableur et texte d'image signés. Partages vérifiés. MIS EN LIGNE le 02/01 (« Met à jour sur GitHub »).

- 01/01 (23 h) : branche `essai/ooda-modules` — OODA sur Tableau de bord, Flux (filtre « Incidents de terrain »), Agenda, Présentation 1 ; doublon et anglais des pop-up corrigés. Synthèse et Géopolitique : déjà hors navigation depuis le 25/12 (rien à retirer à l'écran). Finitions faites (carte Alertes pays, message Agenda avec « Agir », faux FLASH théâtre). Contrôle hebdo des rendus réparé : aucun défaut le 01/01 à 23 h 36 ; Telegram, mauvais document envoyé et e-mail corrigés. MIS EN LIGNE le 02/01 (« met en ligne »). Conditions de DW, Jeune Afrique et autres éditeurs : pas lues. Connexion Microsoft abandonnée (code jamais reçu).

## En ligne (main)

- 01/01 (22 h 30), « Ok je valide » : Note de risques, Bulletin, Alertes pays et messages partagés en ISO 31000/31030 + OODA ; BBC, RFI et France 24 retirées (376 sources).

- 01/01, avec son « Ok go » : protections de la vidéo « 5 documents » (écran administrateur : saisies affichées en texte seul ; suppression de compte complète, purge de nuit des restes). Sources inchangées.
- 30/12 (22 h), avec son « Ajouter » : chaque collecte note pourquoi des flux manquent (journal GitHub, lignes « Flux manquants »). Collectes réelles après la réparation : 88, 87, 62, 87 % de sources lues (avant : 38 à 86 %) ; gain pas encore prouvé.
- 30/12 (20 h 45), avec son « Mettre en ligne » : collecte réparée (flux lus avant, un par site, douze sites de front ; ils expiraient à 7 s). Mesuré à blanc : 86-87 % de sources lues contre 68 % sans, 0 niveau changé sur 54. The Voice et Sunday Standard refusent la lecture (403), Mmegi sans flux : laissés de côté.
- 29/12 (19 h 10), avec son « Mettre en ligne » : retrait de l'en-tête Cross-Origin-Opener-Policy après « connexion Google bloquée » signalée par YORO. Confirmé le 30/12 par YORO : la connexion Google marche. Ne pas remettre cet en-tête.
- 29/12 (11 h 40), avec son « Mettre en ligne » : usage en entreprises et institutions (en-têtes, security.txt, polices et bibliothèques hébergées, fiche réseau, message si la connexion est bloquée), anciens iPhone/Mac, analyses et titres jamais coupés. Bouton « Continuer avec Microsoft » caché (CONNEXION_MICROSOFT=false) : avant de l'activer, app Entra + fournisseur dans Firebase (secret jamais dans le dépôt ni le chat) + Microsoft sur la page confidentialité.
- 28/12 (16 h) : sentiqs.com adresse officielle ; fiche pays refaite (« Statistiques » et « Tendances » retirées, niveau expliqué et récurrence, zones d'accidents, évènements récents sous la carte de l'année, carte filtrable et zoomable).
- 28/12 : fiches pays gardées sur l'appareil ; « Mes pays » lié au compte ; code d'erreur affiché si Google échoue.

## À suivre

- 28/12 : sentiqs.com bloqué sur le réseau d'entreprise (classé « domaine stationné ») : ticket SecOps à envoyer par YORO. Ne pas contourner le filtre.
- Échec de connexion Google : attendre le code d'erreur.
