# Fiche Play Store de SentiqS — à coller dans la Play Console

Mise à jour le 18/12/2026 (première version le 13/11/2026). Les champs entre
crochets n'existent qu'une fois le compte développeur créé ; le reste se copie
tel quel.

## Fiche principale (Croissance > Présence sur le Store > Fiche principale)

**Nom de l'application** (30 caractères max — 29 ici) :
SentiqS Veille sûreté Afrique

**Description courte** (80 caractères max — 79 ici) :
Niveaux d'alerte, faits recoupés et notes de risques sur les 54 pays d'Afrique.

**Description complète** (4 000 caractères max — 1418 ici ; copier le bloc tel quel, une ligne par paragraphe) :

```text
SentiqS est l'outil de veille de sûreté des entreprises qui opèrent en Afrique. Il lit en continu 376 sources ouvertes (presse nationale, agences de presse, organisations internationales, conseils aux voyageurs officiels) et en tire, pour chacun des 54 pays :

• un niveau d'alerte en cinq paliers, avec un indice de confiance qui dit sur quoi il repose et de quand date l'information ;
• les faits du jour classés par gravité, recoupés entre sources et cotés « Confirmé », « Probable » ou « Non confirmé » ;
• une note de risques sûreté à la demande : choisissez un pays, une région ou un sujet et une période, et obtenez les risques classés (probabilité, impact, effets possibles), ce qui est confirmé ou non, les signaux faibles et des recommandations, en PDF, Word ou PowerPoint ;
• une synthèse par zone, un agenda des échéances et un bulletin quotidien ;
• les pays sur lesquels l'outil voit mal, affichés plutôt que tus : un pays sans actualité n'est pas un pays sans risque.

Pensé pour les responsables sûreté, les directions des risques et les analystes, en français et en anglais. La Côte d'Ivoire est suivie en priorité.

SentiqS ne suit aucune personne : pas de localisation, pas de réseaux sociaux personnels, pas de profilage. Les articles restent chez leurs éditeurs ; SentiqS en donne le titre, un court extrait et le lien vers la source.

Un compte SentiqS est nécessaire. Essai gratuit de 72 heures.
```

**Catégorie** : Actualités et magazines
**Tags** : Actualités, Entreprise
**Adresse e-mail de contact** : [À COMPLÉTER — adresse que vous voulez rendre publique]
**Site web** : https://sentiqs-235ce.web.app
**Règles de confidentialité** : https://sentiqs-235ce.web.app/legal/confidentialite.html

Pas de mot « abonnement », de prix ni de lien d'achat dans la fiche : l'appli
Android ne vend rien (achat masqué dans l'appli, règles de paiement de Google
Play) ; l'abonnement se prend sur le site.

**Éléments graphiques** :
- Icône 512 × 512 : `store/play/icone-512.png`
- Image de présentation 1024 × 500 : `store/play/banniere-1024x500.png`
- Captures téléphone 1080 × 1920, dans cet ordre (`store/play/captures/`) :
  1. `1-dashboard.png` — tableau de bord (pays en tension, actus graves)
  2. `2-alertes.png` — niveaux d'alerte par pays
  3. `3-analyse.png` — synthèse et « ce que nous ne savons pas »
  4. `4-rapports.png` — formulaire de la note de risques
  Refaites le 18/12/2026 sur le cache du jour, sans photos des sources. Le
  Flux n'est plus pris : ses premières actus nomment des victimes réelles.

## Contenu de l'application (Règles > Contenu de l'application)

**Accès à l'application** : toutes les fonctionnalités demandent un compte.
Fournir aux examinateurs un compte de test : [À COMPLÉTER — e-mail et mot de
passe d'un compte créé pour Google, au forfait payant, sans validation par
e-mail à faire].

**Annonces** : non, l'application ne contient pas d'annonces.

**Classification du contenu** : questionnaire IARC, catégorie « Référence,
actualités ou éducation ». Répondre : violence évoquée dans des actualités
(titres et extraits), sans image violente produite par l'application ; pas de
jeu d'argent, pas d'achat dans l'application, pas d'échange entre
utilisateurs.

**Public cible** : 18 ans et plus. Ne s'adresse pas aux enfants.

**Application d'actualités** : oui (déclaration « Actualités » : éditeur,
coordonnées, et préciser que les articles sont ceux de sources tierces, cités
par titre, extrait et lien).

**Applications gouvernementales / financières / santé** : non.

**Sécurité des données** :

| Question | Réponse |
|---|---|
| Collecte ou partage de données | Oui, collecte ; aucun partage avec des tiers |
| Chiffrement en transit | Oui (HTTPS) |
| Suppression des données sur demande | Oui — dans l'app (Paramètres > Supprimer mon compte) et https://sentiqs-235ce.web.app/legal/suppression-compte.html |
| Informations personnelles : adresse e-mail | Collectée — gestion du compte, obligatoire |
| Informations personnelles : nom | Collecté — gestion du compte, facultatif |
| Activité dans l'application : interactions | Collectées — journal des connexions, quota d'exports (sécurité, fonctionnement) |
| Localisation, contacts, photos, identifiants publicitaires | Non collectés |

**Suppression du compte (URL)** :
https://sentiqs-235ce.web.app/legal/suppression-compte.html

## Publication

1. Créer l'application, nom de paquet `com.sentiqs.veille`, langue par défaut
   français, type « Application », gratuite.
2. Clé d'envoi (une seule fois) : créer le fichier `.jks` sur votre ordinateur
   et le mettre dans les secrets du dépôt `ANDROID_KEYSTORE_BASE64`,
   `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
   Le dépôt étant public, la clé ne doit jamais être produite par une action
   GitHub ni déposée dans le dépôt.
3. Actions GitHub > « Application Android » > Run workflow (numéro de version
   1 la première fois, puis +1 à chaque envoi) : l'AAB signé est dans les
   artefacts.
4. Play Console > Tests > Test fermé : créer la piste, ajouter la liste de
   12 testeurs (adresses Gmail), téléverser l'AAB, envoyer pour examen.
5. Activer la signature d'applications Google Play (par défaut), puis copier
   l'empreinte SHA-256 de la clé de signature (Intégrité de l'application >
   Signature d'application) dans la variable de dépôt `TWA_SHA256` ; la
   prochaine publication du site la met dans `assetlinks.json` et l'app
   s'ouvre sans barre d'adresse.
6. Compte personnel créé après le 13/11/2023 : 12 testeurs qui gardent l'app
   installée pendant 14 jours de suite en test fermé, puis demande d'accès à la
   production (questionnaire sur le test).
