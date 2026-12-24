# Accès automatique après paiement

Tant que ces étapes ne sont pas faites, rien ne change pour les clients : le
bouton « Payer maintenant » reste absent.

## Ce que le propriétaire fait lui-même
1. Compte Paystack (Côte d'Ivoire, « Starter business ») : pièce d'identité,
   justificatif d'adresse de moins de 6 mois, compte bancaire à son nom.
   Il accepte les conditions de Paystack. Plafond total : 3 000 000 FCFA, puis
   immatriculation (RCCM) nécessaire.
2. Compte Cloudflare gratuit, avec un jeton API « Modifier les Workers ».
3. Dans GitHub > Settings > Secrets and variables > Actions, ajouter :
   PAYSTACK_SECRET_KEY (clé de test d'abord), PAYSTACK_WEBHOOK_SECRET,
   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, EMAILS_ESSAI (adresses qui
   peuvent essayer). FIREBASE_SERVICE_ACCOUNT existe déjà.

## Ensuite
1. Actions > « Serveur de paiement » > Run workflow : donne l'adresse du serveur.
2. Dans Paystack > Settings > API : Webhook URL = adresse + /webhook.
3. web/js/paiement-auto.js : mettre l'adresse dans CONFIG.url, l'ajouter au
   connect-src de la CSP ; `essai: true` (administrateur seul).
4. Essai complet avec la clé de test, puis clé réelle et `essai: false`, après
   l'accord du propriétaire. Mettre à jour la politique de confidentialité
   (Paystack et Cloudflare sous-traitants) et les CGV avant l'ouverture.
