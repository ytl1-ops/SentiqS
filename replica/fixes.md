# Audit de SentiqS d'après les avis d'utilisateurs d'applis du même genre

19/12/2026. Demande de YORO : « Audite l'appli avec une compétence Claude ou
GitHub pour te servir des avis des utilisateurs d'appli de ce type (genre,
collecte d'info...) pour améliorer l'appli. » Compétence suivie :
replica-finish, volet avis (phase 2). Rien n'est mis en ligne par cet audit.

## Corpus

`replica/reviews.csv` : **119 avis publics**, copiés mot pour mot (extraits),
sur **4 sites** (G2 et sa reprise sur AWS Marketplace, Capterra, App Store
avec justuseapp, Trustpilot) et **7 produits** : Dataminr, Seerist, Crisis24
Horizon Mobile, International SOS Assistance (veille sûreté et alertes),
Citizen (alertes de proximité), Ground News et Feedly (collecte
d'information). Pages lues le 19/12/2026, colonne `url`.

Limites honnêtes : G2 ne montre que 10 à 11 avis lisibles par produit ;
Ground News pèse lourd dans les éloges (38 avis Trustpilot, presque tous à
5 étoiles) ; aucun avis d'un utilisateur africain identifié. Reddit et
Google Play n'ont rien donné d'exploitable.

## Ce qu'ils reprochent (hors éloges)

| Thème | Avis | Produits | Mince ? |
|---|---|---|---|
| Trop d'alertes, surcharge | 11 | Dataminr, Seerist, ISOS, Feedly, Ground News | non |
| Offre et prix peu clairs, fonctions payantes « arbitraires » | 8 | Feedly, Ground News | un seul type de produit |
| Filtres absents ou trop fins à régler | 5 | Dataminr, Seerist, Ground News, Feedly | non |
| Réglage long avant d'en tirer parti | 5 | Dataminr, Seerist, Feedly | non |
| Alertes hors de ma zone / pas près de moi | 5 | ISOS, Citizen, Dataminr | non |
| Interface peu intuitive | 4 | Dataminr, ISOS, Feedly | non |
| Bugs, anciens articles qui reviennent | 4 | Ground News, Feedly, Dataminr | non |
| Couverture : sources manquantes | 4 | Feedly | oui (1 produit) |
| Pas trié par pertinence | 3 | Dataminr, Ground News | non |
| Pas vérifié, « critique sans suite » | 3 | Dataminr, Citizen | non |
| L'info fiable seulement en payant | 3 | Citizen | oui (1 produit) |
| Confiance, biais | 3 | Ground News | oui (1 produit) |
| Appli mobile appauvrie, déconnexions | 4 | Crisis24, ISOS | oui (2 avis chacun) |

## Ce qu'ils aiment

Qualité et biais de chaque source affichés (6), équilibre et plusieurs
sources sur un même fait (8), prix juste (4), support qui répond (4),
simplicité (3), alertes rapides (2), local (2).

## Où en est SentiqS

Déjà là : cotation Confirmé / Probable / Non confirmé et source sous chaque
fait ; regroupement d'un même fait ; fenêtres limitées à 3, le reste en
synthèse ; fermeture en glissant ; même page sur téléphone et ordinateur ;
prix en FCFA, bien sous Dataminr (15 000 USD affichés sur G2).
Absent : choix des pays qui déclenchent les fenêtres (la « zone
prioritaire » ne sert qu'à la collecte), retour « pas pertinent »,
masquage d'une source, page qui compare les offres dans l'appli, suite
donnée à un fait.

## Plan d'améliorations, par priorité

1. **Profil à l'ouverture (Sûreté, Finance, Autres)** — S. Répond au bruit
   et au réglage long. *Fait sur la version d'essai, en attente du oui.*
2. **Mes pays pour les alertes** — M. Choisir les pays (ou la zone) qui
   ouvrent les fenêtres et les notifications ; les autres faits restent dans
   le Flux. Répond à « alertes hors de ma zone » (5).
3. **« Pas pertinent pour moi » et « Masquer cette source » sur une carte
   du Flux** — S. Répond aux filtres (5) et au tri par pertinence (3). Aucun
   fait ni niveau ne change : seul l'affichage du compte.
4. **Suite d'un fait** — M. Quand un fait passe de Non confirmé à Confirmé
   (ou est démenti), le dire sur la carte et dans une fenêtre « mise à jour ».
   Répond à « critique sans suite » (3).
5. **Offres lisibles dans l'appli** — S. Un tableau des 4 offres (ce que
   chacune donne, prix, échéance, comment arrêter) dans Mon abonnement, et
   renommer « Professionnel Sûreté » puisque l'offre sert aussi la Finance.
   Répond à l'offre peu claire (8). *Touche aux libellés commerciaux :
   décision de YORO.*
6. **Résumé groupé à heure fixe** — M. Pour Finance et Autres : un résumé
   matin et soir au lieu des fenêtres ALERTE une à une. Répond à la
   surcharge (11).
7. **Fraîcheur visible** — S. « Mis à jour il y a N min » en tête du Flux et
   sur la fiche pays. Répond à « anciens articles » (4).

## Positionnement (pour qui, contre quoi)

- A. « Pour les responsables sûreté qui reçoivent trop d'alertes : SentiqS ne
  vous montre que ce qui compte dans vos pays, coté et sourcé. »
- B. « Pour les entreprises en Afrique qui ne peuvent pas payer Dataminr :
  la même veille sur 54 pays, en FCFA et par Mobile Money. »
- C. « Pour la finance et l'assurance : le risque pays africain au jour le
  jour, chaque fait avec sa source. »

**Recommandation : A**, avec B comme argument de prix. A s'appuie sur le
reproche le plus fréquent (bruit) et sur ce que SentiqS fait déjà
(cotation, source, fenêtres limitées).
