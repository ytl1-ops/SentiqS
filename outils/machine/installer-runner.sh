#!/usr/bin/env bash
# Fait de cette machine (Ubuntu 22.04 ou 24.04, ARM ou x86, 8 Go conseillés)
# l'exécutant des tâches automatiques SentiqS : le dépôt privé ne consomme alors
# plus de minutes GitHub. À lancer UNE fois : sudo bash installer-runner.sh
# Le jeton demandé est celui de GitHub > Settings > Actions > Runners >
# « New self-hosted runner » (valable 1 h). Il n'est écrit nulle part.
# Machine réservée à cet usage : le compte « runner » a les droits administrateur.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Relancez avec : sudo bash $0"; exit 1; }
DEPOT=https://github.com/ytl1-ops/SentiqS
NOMBRE=4   # la relance attend jusqu'à 30 min : il faut plusieurs exécutants
case "$(uname -m)" in aarch64) ARCH=arm64;; x86_64) ARCH=x64;; *) echo "Processeur non pris en charge"; exit 1;; esac

apt-get update -q
apt-get install -y -q curl git jq zip unzip python3 python3-venv python3-pip
if ! command -v gh >/dev/null; then
  curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /usr/share/keyrings/githubcli.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli.gpg] https://cli.github.com/packages stable main" > /etc/apt/sources.list.d/github-cli.list
  apt-get update -q && apt-get install -y -q gh
fi
id runner >/dev/null 2>&1 || useradd -m -s /bin/bash runner
echo 'runner ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/runner && chmod 440 /etc/sudoers.d/runner

VERSION=$(curl -fsSI https://github.com/actions/runner/releases/latest | tr -d '\r' | sed -n 's#^location:.*/tag/v##Ip')
[ -n "$VERSION" ] || { echo "Version de l'exécutant introuvable"; exit 1; }
curl -fsSL -o /tmp/runner.tar.gz "https://github.com/actions/runner/releases/download/v$VERSION/actions-runner-linux-$ARCH-$VERSION.tar.gz"

read -rsp "Collez le jeton GitHub puis Entrée : " JETON; echo
for i in $(seq 1 $NOMBRE); do
  D=/home/runner/sentiqs-$i
  mkdir -p "$D" && tar -xzf /tmp/runner.tar.gz -C "$D" && chown -R runner:runner "$D"
  "$D/bin/installdependencies.sh" >/dev/null
  (cd "$D" && sudo -u runner ./config.sh --unattended --replace --url "$DEPOT" --token "$JETON" --name "$(hostname)-$i" --labels sentiqs)
  (cd "$D" && ./svc.sh install runner)
  service=$(cat "$D/.service")
  # Un /tmp par exécutant : deux tâches en parallèle ne s'écrasent pas.
  mkdir -p "/etc/systemd/system/$service.d" && printf '[Service]\nPrivateTmp=true\n' > "/etc/systemd/system/$service.d/tmp.conf"
  systemctl daemon-reload
  (cd "$D" && ./svc.sh start)
done
echo "Terminé : $NOMBRE exécutants actifs. Dernière étape sur GitHub :"
echo "Settings > Secrets and variables > Actions > Variables > RUNNER = sentiqs"
