// Copie du cache d'actus gardée d'un passage à l'autre par les jobs GitHub
// (actions/cache, ~/.cache/sentiqs-actus) : chaque passage le relisait en
// entier (3,3 Mo, deux fois par collecte, toutes les 16 min), soit à lui seul
// plus que la sortie gratuite de Firestore (10 Go par mois).
// Chiffrée avec la clé du compte de service : le dépôt est public, et un
// cache GitHub peut être relu par une PR, alors que les actus sont réservées
// aux comptes.
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function copieCache(compte, dossier) {
  const d = dossier || path.join(os.homedir(), '.cache', 'sentiqs-actus');
  const fichier = path.join(d, 'global.bin');
  const cle = crypto.createHash('sha256').update('copie-cache\n' + compte.private_key).digest();
  return {
    lire() {
      try {
        const b = fs.readFileSync(fichier);
        const dec = crypto.createDecipheriv('aes-256-gcm', cle, b.subarray(0, 12));
        dec.setAuthTag(b.subarray(12, 28));
        return JSON.parse(Buffer.concat([dec.update(b.subarray(28)), dec.final()]).toString('utf8'));
      } catch (_) { return null; }
    },
    garder(objet) {
      try {
        const iv = crypto.randomBytes(12);
        const c = crypto.createCipheriv('aes-256-gcm', cle, iv);
        const corps = Buffer.concat([c.update(JSON.stringify(objet), 'utf8'), c.final()]);
        fs.mkdirSync(d, { recursive: true });
        fs.writeFileSync(fichier, Buffer.concat([iv, c.getAuthTag(), corps]));
      } catch (e) { console.warn('::warning::Copie du cache non gardée : ' + e.message); }
    },
  };
}

module.exports = { copieCache };
