# Journal SentiqS

Lu par chaque conversation (PC ou téléphone) avant d'agir, mis à jour avant de répondre à YORO.
Entrées courtes, la plus récente en haut ; garder une vingtaine de lignes au plus.

## Attend le oui de YORO (branches d'essai, pas en ligne)

- 30/12 : branche `claude/sources-muettes`, demande « Réparer ». La collecte expirait sur une bonne partie des flux (lots de 30 à 60 demandes, abandon à 7 s) ; ils sont maintenant lus avant, un par site, douze sites de front. Mesuré à blanc sur GitHub : 86-87 % de sources lues (68 % au même moment sans la correction, 44 % sur la dernière collecte en ligne), 0 niveau d'alerte changé sur 54. The Voice et Sunday Standard refusent la lecture (403), Mmegi ne publie pas de flux : laissés de côté.

## En ligne (main)

- 29/12 (19 h 10), avec son « Mettre en ligne » : retrait de l'en-tête Cross-Origin-Opener-Policy après « connexion Google bloquée » signalée par YORO. Cause non prouvée : attendre son nouvel essai. Si toujours bloquée, remettre l'en-tête et chercher côté appareil (code entre parenthèses).
- 29/12 (11 h 40), avec son « Mettre en ligne » : usage en entreprises et institutions (en-têtes, security.txt, polices et bibliothèques hébergées, fiche réseau, message si la connexion est bloquée), anciens iPhone/Mac, analyses et titres jamais coupés. Bouton « Continuer avec Microsoft » caché (CONNEXION_MICROSOFT=false) : avant de l'activer, app Entra + fournisseur dans Firebase (secret jamais dans le dépôt ni le chat) + Microsoft sur la page confidentialité.
- 28/12 (16 h) : sentiqs.com adresse officielle ; fiche pays refaite (« Statistiques » et « Tendances » retirées, niveau expliqué et récurrence, zones d'accidents, évènements récents sous la carte de l'année, carte filtrable et zoomable).
- 28/12 : fiches pays gardées sur l'appareil ; « Mes pays » lié au compte ; code d'erreur affiché si Google échoue.

## À suivre

- 28/12 : sentiqs.com bloqué sur le réseau d'entreprise (classé « domaine stationné ») : ticket SecOps à envoyer par YORO. Ne pas contourner le filtre.
- Échec de connexion Google : attendre le code d'erreur.
