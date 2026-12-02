# ZEUS DIGITAL

Boutique e-commerce de produits numériques, en français, conçue pour le mobile et les clients du Burkina Faso et d'ailleurs. Interface Next.js responsive avec thème clair/sombre, base de données réelle, comptes, panier, commandes, administration protégée et stockage privé.

> **État important avant la mise en ligne :** les produits et illustrations initiaux sont des **exemples de démonstration**. Les moyens de paiement sont **désactivés** : une commande est enregistrée en attente, sans débit ni livraison. Aucun fichier payant n'est accessible avant la confirmation d'un paiement réel, vérifié côté serveur. Aucun compte administrateur ni mot de passe par défaut n'est créé.

## Aperçu visuel

[Voir la capture de l'accueil sur mobile](docs/apercu-mobile.webp). Cette image est statique ; pour utiliser les fonctions, démarrez le site ou créez l'aperçu Render décrit ci-dessous.

## Démarrage local

Prérequis : Node.js 20.9 ou supérieur (22 conseillé), npm et Git.

```bash
git clone <URL-DU-DÉPÔT>
cd Zeus-Digital-
cp .env.example .env
npm install
npm run db:setup       # migrations + catégories et catalogue d'exemple
npm run dev
```

Ouvrez `http://localhost:3000`. Le fichier SQLite `zeus.db` est créé dans le dossier du projet ; il est ignoré par Git. `npm run db:seed` est réexécutable sans écraser les produits existants. Un compte client se crée depuis `/inscription`.

### Créer le premier administrateur

1. Modifiez **localement** `.env` : renseignez `ADMIN_NAME`, `ADMIN_EMAIL` et un `ADMIN_PASSWORD` unique d'au moins 12 caractères (72 octets maximum).
2. Exécutez `npm run admin:create` après `npm run db:setup`.
3. Supprimez `ADMIN_PASSWORD` de `.env` après la création.
4. Connectez-vous avec ce compte, puis ouvrez `/admin`. L'inscription publique ne peut créer que des comptes clients. La création échoue si l'adresse est déjà utilisée ; le script ne promeut pas un compte existant.

L'administrateur est vérifié **sur le serveur, en base, à chaque requête** de l'espace et de ses API. Les produits et catégories désactivés restent dans l'historique ; ils ne sont pas supprimés physiquement.

## Fonctionnalités

- Accueil, boutique, huit catégories, recherche, filtres, tri, promotions, pagination, détails et produits similaires.
- Panier persistant dans le navigateur. Les produits, prix, quantités maximales et réductions sont toujours recalculés en base côté serveur avant création d'une commande.
- Inscription, connexion, déconnexion, profil, changement de mot de passe, historique de commandes, page « Mes achats », avis réservés aux achats vérifiés.
- Session aléatoire en cookie HttpOnly/SameSite et Secure en production (partitionné pour les aperçus HTTPS intégrés) ; seul le **hachage** du jeton est stocké en base. Mots de passe hachés avec bcrypt. Protection d'origine sur les mutations et limites de tentatives persistantes.
- Administration : produits, images, fichiers privés (20 Mo maximum), catégories, commandes en attente, clients, codes promo, statistiques (chiffre d'affaires confirmé seulement), messages, abonnés et paramètres.
- Formulaire de contact et inscriptions newsletter enregistrés en base. L'envoi de campagnes newsletter n'est pas activé ; il nécessite un service externe.
- Pages À propos, FAQ, contact et textes juridiques **modèles à personnaliser et faire valider avant toute vente**.

## Variables d'environnement

Copiez `.env.example` dans `.env` pour le développement. En production, saisissez ces valeurs dans l'interface sécurisée de l'hébergeur. **Ne jamais committer `.env`, des identifiants, la base ou les fichiers privés.**

| Variable | Utilité |
| --- | --- |
| `DATABASE_URL` | `file:./zeus.db` en local ou URL `libsql://...` d'une base Turso distante. |
| `DATABASE_AUTH_TOKEN` | Jeton serveur pour la base libSQL distante ; vide en SQLite local. |
| `NEXT_PUBLIC_SITE_URL` | URL publique HTTPS complète, sans slash final, utilisée pour les liens d'email. Ce n'est pas un secret. |
| `TEMPORARY_DEMO` | `true` pour afficher un avertissement lorsque les données de l'aperçu sont éphémères. Ne suffit pas à sécuriser un environnement de production. |
| `PERSISTENT_DATA_DIR` | Point de montage absolu du disque pour `npm run db:prepare-persistent`, par exemple `/var/data`. La base et le stockage local doivent se trouver dessous. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Envoi des liens de réinitialisation (optionnel). Sans SMTP, l'interface indique que le service est non configuré. Les jetons sont à usage unique et expirent après 30 minutes. |
| `STORAGE_DRIVER` | `local` ou `s3`. Les fichiers sont privés dans les deux cas. |
| `PRIVATE_STORAGE_PATH` | Répertoire local persistant, hors de `public/` (défaut `./private-uploads`). |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE` | Stockage S3 compatible privé (par exemple Cloudflare R2, S3 ou équivalent). Ne jamais rendre le bucket public. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Uniquement pour `npm run admin:create` ; retirer le mot de passe après création. |

Les images téléversées sont converties en WebP et servies via `/api/media/…` depuis le stockage. Les fichiers numériques utilisent une autre clé privée et ne sont **jamais** servis par cette route. Téléversez vos vrais fichiers dans l'éditeur de produit administrateur.

## Paiements et livraison : intégration future obligatoire

Il n'y a **ni simulation de paiement réussi, ni fournisseur activé par une simple variable**, ni bouton administrateur « marquer payée ». Le webhook `/api/payments/[provider]/webhook` répond 503. Les choix Mobile Money/carte au checkout servent uniquement à enregistrer une préférence : aucun prélèvement n'est effectué.

Pour intégrer Orange Money, Moov Money, Wave ou carte bancaire, choisissez un agrégateur disponible dans votre pays (par exemple un prestataire compatible), vérifiez ses conditions et ses moyens réellement supportés, puis développez et auditez un adaptateur serveur dans `src/lib/payments.ts` :

1. Créer une transaction `INITIATED` liée à la commande, au montant entier XOF et au prestataire, et rediriger vers l'URL sécurisée de ce dernier.
2. Vérifier l'authenticité du webhook selon la documentation du fournisseur **et** interroger son API serveur-à-serveur pour confirmer la transaction réelle. Ne jamais faire confiance au navigateur ni au corps du webhook seul. Prévoir la gestion des rejets, annulations, remboursements, rejeux et appels concurrents.
3. Vérifier l'identifiant unique, la commande, le montant exact, la devise, le statut final et l'environnement réel. Appeler ensuite `settleVerifiedPayment` uniquement avec le résultat vérifié. Le service est transactionnel et idempotent pour une même transaction ; il crée les droits de téléchargement après paiement réel.
4. Implémenter une politique de réservation/concurrence pour les codes promotionnels limités, des webhooks de remboursement qui révoquent les droits, et des tests d'intégration avec le prestataire avant d'activer la vente. Ne jamais activer les paiements uniquement en changeant une variable.
5. Le téléchargement `/api/download/[id]` vérifie la session, le propriétaire, la commande payée, un paiement réussi, la limite et l'expiration. La limite est incrémentée atomiquement. Le fichier est lu depuis le stockage privé, jamais depuis une URL publique.

## Base de données et déploiement

### Aperçu temporaire sur Render

Le fichier `render.yaml` prépare un **service web Node.js Free** ; aucun prestataire de paiement n'est activé dans la boutique. Pour créer l'aperçu, ouvrez Render, connectez votre compte GitHub, créez un **Blueprint** et sélectionnez ce dépôt ainsi que la branche contenant le fichier. Vérifiez le forfait proposé et ses conditions avant d'approuver. Render fournira ensuite une adresse `onrender.com` ; l'ouverture initiale peut être lente après une période d'inactivité.

**Cet aperçu n'est pas une boutique de production :** sa base SQLite et son stockage sont éphémères. Comptes, commandes, messages et fichiers peuvent disparaître au redémarrage ou au déploiement. N'y saisissez aucune donnée personnelle réelle. Une bannière est affichée grâce à `TEMPORARY_DEMO=true`. Aucun administrateur n'est créé automatiquement, les paiements et les emails restent désactivés. Pour ouvrir une vraie boutique, il faut une base et un stockage persistants, une configuration SMTP et un prestataire de paiement vérifié, ainsi qu'une validation juridique et de sécurité.

La configuration de démonstration initialise le catalogue d'exemple au démarrage et désactive les déploiements automatiques. Si vous l'adaptez pour la production, remplacez la commande de démarrage par une migration adaptée, configurez les services persistants et retirez `TEMPORARY_DEMO` après les vérifications nécessaires. Les offres gratuites et leurs limites sont susceptibles d'évoluer.

### Hébergement durable sur Render avec disque persistant

Le fichier **`render.durable.yaml`** prépare un service web payant à une seule instance, avec un disque de 1 Go pour la base SQLite et les fichiers privés. À la date de rédaction, le tarif affiché par Render est de **7 $ US/mois** pour l'instance `0.5c-512mb`, plus **0,25 $ US/Go/mois** de disque : environ **7,25 $ US/mois**, hors taxes, domaine et éventuels dépassements de ressources. Vérifiez le prix et les limites dans le tableau de bord avant de confirmer : [tarifs Render](https://render.com/pricing). Le compte Render et son moyen de paiement restent sous votre contrôle ; aucun achat n'est effectué par le dépôt.

1. Ouvrez le [tableau de bord Render](https://dashboard.render.com/) et connectez-vous avec votre compte. Connectez GitHub si nécessaire.
2. Choisissez **New → Blueprint**, puis le dépôt `mohamedsimpore81/Zeus-Digital-` et la branche contenant les modifications.
3. Dans **Blueprint Path**, entrez exactement **`render.durable.yaml`**. Ne sélectionnez pas le fichier `render.yaml` : il correspond à l'aperçu gratuit éphémère.
4. Vérifiez l'instance payante, le disque de 1 Go et le coût proposé, puis confirmez uniquement si cela vous convient. Render fournira une adresse HTTPS `onrender.com` après déploiement ; un domaine personnel peut être ajouté ensuite.
5. Une fois le site démarré, créez l'administrateur depuis le **Shell** du service en suivant l'exemple ci-dessous. Ne partagez jamais le mot de passe dans une conversation ni dans Git.
6. Configurez l'URL HTTPS et SMTP pour la réinitialisation des mots de passe, personnalisez les produits et les textes légaux, puis effectuez les contrôles de sécurité et de paiement décrits ci-dessous.

Dans le Shell du **service web actif** (pas une tâche ponctuelle ou un shell éphémère), remplacez l'adresse d'exemple par la vôtre et saisissez un mot de passe unique de 12 caractères minimum lorsqu'il est demandé :

```bash
export ADMIN_NAME="Administrateur"
export ADMIN_EMAIL="vous@example.com"
read -r -s -p "Mot de passe administrateur : " ADMIN_PASSWORD; echo
export ADMIN_PASSWORD
npm run admin:create
unset ADMIN_PASSWORD
```

La saisie du mot de passe reste masquée. La création échoue si cette adresse possède déjà un compte ; utilisez une adresse différente. La commande n'enregistre pas le mot de passe dans le dépôt et le compte administrateur n'est jamais créé automatiquement.

Ce Blueprint crée un **service distinct** : il ne transfère pas automatiquement les données éventuelles de l'aperçu gratuit. À chaque démarrage, les migrations sont appliquées sur le disque ; le catalogue d'exemple n'est ajouté qu'une seule fois sur une base vierge. Si le disque n'est pas monté, le serveur refuse de démarrer plutôt que d'utiliser silencieusement une base éphémère. Le build utilise une base temporaire séparée, car Render ne monte pas le disque pendant le build.

Le disque persistant garde les données lors des redémarrages, mais n'est pas une garantie de disponibilité éternelle ni une sauvegarde indépendante. Prévoyez des sauvegardes SQLite **cohérentes** et chiffrées, ainsi qu'une copie séparée des fichiers privés, puis testez leur restauration. Les snapshots de volume ne doivent pas remplacer une sauvegarde cohérente de la base. Avec un seul disque, le service ne peut pas être multiplié sur plusieurs instances et peut connaître une interruption au redéploiement. La surveillance, les renouvellements et la facturation restent nécessaires. Les paiements demeurent désactivés jusqu'à l'intégration vérifiée d'un fournisseur ; aucun compte administrateur n'est créé par défaut.

**Développement / VPS persistant :** SQLite fonctionne avec `DATABASE_URL=file:./zeus.db`. Sauvegardez régulièrement la base **et** le dossier privé ; sur un conteneur, montez un volume persistant. SQLite local ne convient pas à plusieurs instances indépendantes ni à un système de fichiers éphémère.

**Hébergement serverless / plusieurs instances :** créez une base libSQL distante (par exemple Turso) et configurez `DATABASE_URL` et `DATABASE_AUTH_TOKEN`. Utilisez un bucket S3 compatible **privé** pour les fichiers et images. Exécutez `npm run db:migrate` contre la base distante depuis un environnement disposant des variables, puis éventuellement `npm run db:seed` pour le catalogue de démonstration. Configurez toutes les variables sur Vercel, Render, Railway ou un autre hébergeur compatible Node.js. Les offres gratuites et leurs limites peuvent évoluer ; vérifiez-les avant de choisir.

Commandes utiles :

```bash
npm run db:generate  # après modification du schéma Drizzle, crée une migration SQL à versionner
npm run db:migrate   # applique les migrations versionnées
npm run db:seed      # ajoute uniquement les exemples manquants
npm run lint
npm run typecheck
npm run test:smoke   # serveur local lancé + base locale ; crée et supprime des données de test
npm run test:persistent # Linux avec /dev/shm ; teste l'initialisation et le contrôle du volume
npm run build
npm run start -- --hostname 0.0.0.0 --port 3000
```

Pour un domaine professionnel, ajoutez votre domaine dans l'hébergeur, configurez les enregistrements DNS demandés et HTTPS, puis définissez `NEXT_PUBLIC_SITE_URL` avec l'URL finale. Pour une gestion depuis Android, le dépôt GitHub, l'éditeur de variables et la console de l'hébergeur sont accessibles depuis le navigateur mobile ; l'interface d'administration est responsive.

### Liste de contrôle avant ouverture

- Remplacer les produits de démonstration, descriptions, tarifs et fichiers ; désactiver l'avertissement de démonstration depuis les paramètres seulement après vérification.
- Créer un administrateur, utiliser un mot de passe fort, restreindre les accès au tableau de bord d'hébergement et sauvegarder régulièrement base et stockage privé.
- Configurer SMTP, vérifier les liens sur le domaine HTTPS et tester les réinitialisations ; ajouter un service d'email/newsletter si nécessaire.
- Intégrer et auditer un prestataire de paiement réel ; tester tous les cas (montants, signatures, doublons, échecs, remboursements, limites) avant activation.
- Compléter les informations légales, la politique de remboursement et la confidentialité avec un professionnel compétent. Vérifier les obligations locales et internationales.
- Configurer une base et un stockage persistants, les sauvegardes, la surveillance, HTTPS, les mises à jour et les secrets. Utiliser un proxy de confiance qui remplace les en-têtes `X-Forwarded-Host` et `X-Real-IP` pour les contrôles d'origine et la limitation des tentatives.
- Faire un audit de sécurité indépendant avant production ; envisager vérification d'email, MFA administrateur, mécanisme de désinscription automatisé et protection anti-abus additionnelle.

## Architecture

- `src/app` : pages et routes API Next.js App Router.
- `src/components` : interface et formulaires interactifs.
- `src/lib/schema.ts`, `db.ts`, `catalog.ts` : schéma Drizzle, base libSQL et catalogue.
- `src/lib/auth.ts`, `security.ts` : sessions, mots de passe, contrôle d'origine et limites.
- `src/lib/payments.ts`, `storage.ts` : point d'intégration des paiements vérifiés et stockage privé.
- `drizzle/` : migrations SQL versionnées. `scripts/` : migration, données d'exemple et création initiale de l'administrateur.

Le projet ne contient aucune clé secrète ni aucun compte administrateur préconfiguré.
