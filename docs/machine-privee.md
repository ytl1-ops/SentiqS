# Garder le dépôt privé : la machine Oracle exécute les tâches

Un dépôt privé gratuit a 2 000 minutes GitHub Actions par mois. Une machine à
soi (« self-hosted runner ») n'en consomme aucune.

1. Oracle Cloud > Compute > Instances > Create : image **Ubuntu 24.04**, forme
   **Ampere A1** (2 OCPU, 12 Go, offre « Always Free »). Garder la clé SSH.
2. Envoyer `outils/machine/installer-runner.sh` sur la machine.
3. GitHub > dépôt > Settings > Actions > Runners > New self-hosted runner :
   copier seulement le jeton.
4. Sur la machine : `sudo bash installer-runner.sh`, coller le jeton.
5. GitHub > Settings > Secrets and variables > Actions > Variables :
   créer `RUNNER` = `sentiqs`.

Retour aux machines de GitHub : supprimer la variable `RUNNER`. **La supprimer
aussi avant de rendre le dépôt public** : sur un dépôt public, un inconnu
pourrait faire exécuter son code sur la machine.

Restent sur GitHub (rares) : la construction Android et `@claude`.
Si la machine s'arrête, les tâches attendent : la surveiller.
