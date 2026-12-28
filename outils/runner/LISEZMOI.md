# Passer le dépôt en privé sans coût

Mesure du 21 au 24/12/2026 : environ 70 000 minutes GitHub Actions par mois.
Un dépôt privé gratuit en inclut 2 000. Les passages doivent donc tourner sur une
machine à soi (runner auto-hébergé, non décompté).

Ordre :
1. Créer la machine (Ubuntu), y lancer `sudo bash installer.sh`.
2. Settings > Secrets and variables > Actions > Variables : `RUNNER` = `sentiqs`.
   Vérifier un passage complet de la collecte, de la traduction et de l'agent.
3. Publier `outils/redirection-github-io/` dans un dépôt public
   `ytl1-ops.github.io` (garde les anciens liens).
4. Passer SentiqS en privé (le job GitHub Pages se saute déjà de lui-même sur main).

Retour arrière : supprimer la variable `RUNNER` et repasser le dépôt en public.
`android.yml` reste sur les machines GitHub (outils Android absents sur ARM).
