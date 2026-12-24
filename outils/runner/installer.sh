#!/usr/bin/env bash
# Machine gratuite qui fait tourner les collectes une fois le dépôt privé.
# Ubuntu 22.04 ou 24.04 (ARM ou x86), à lancer : sudo bash installer.sh
# Le jeton d'enregistrement se prend sur GitHub : Settings > Actions > Runners >
# New self-hosted runner (valable 1 h). Donné par la variable JETON (script de
# démarrage de la machine, sans connexion SSH), sinon demandé sans s'afficher.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Lancer avec sudo." >&2; exit 1; }
DEPOT=https://github.com/ytl1-ops/SentiqS
NB=${NB:-3}   # la relance attend entre deux passages : il faut plusieurs places

# Au premier démarrage, les mises à jour automatiques tiennent parfois apt.
echo 'DPkg::Lock::Timeout "600";' > /etc/apt/apt.conf.d/99attente-verrou
apt-get update
apt-get install -y curl jq git zip unzip gh ca-certificates
id runner >/dev/null 2>&1 || useradd -m -s /bin/bash runner
# Les workflows installent des paquets (LibreOffice, navigateur) avec sudo.
echo 'runner ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/runner
chmod 440 /etc/sudoers.d/runner

case "$(uname -m)" in aarch64) ARCH=arm64 ;; x86_64) ARCH=x64 ;; *) echo "Machine non prise en charge." >&2; exit 1 ;; esac
V=$(curl -fsSL https://api.github.com/repos/actions/runner/releases/latest | jq -r .tag_name | sed 's/^v//')
curl -fsSL -o /tmp/runner.tgz "https://github.com/actions/runner/releases/download/v$V/actions-runner-linux-$ARCH-$V.tar.gz"

if [ -z "${JETON:-}" ]; then read -rsp "Jeton d'enregistrement GitHub : " JETON; echo; fi
for i in $(seq 1 "$NB"); do
  D=/home/runner/sentiqs-$i
  [ -f "$D/.runner" ] && { echo "Place $i déjà enregistrée."; continue; }
  install -d -o runner -g runner "$D"
  tar -xzf /tmp/runner.tgz -C "$D"
  chown -R runner:runner "$D"
  "$D/bin/installdependencies.sh"
  ( cd "$D" && sudo -u runner ./config.sh --unattended --url "$DEPOT" --token "$JETON" \
      --name "$(hostname)-$i" --labels sentiqs --replace && ./svc.sh install runner && ./svc.sh start )
done
rm -f /tmp/runner.tgz
echo "Terminé : $NB places « sentiqs » en ligne."
