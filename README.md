# ZEUS DIGITAL

Boutique e-commerce de produits numériques, en français, conçue pour le mobile et les clients du Burkina Faso et d'ailleurs. Interface Next.js responsive avec thème clair/sombre, base de données réelle, comptes, panier, commandes, administration protégée et stockage privé.

> **État important avant la mise en ligne :** les produits et illustrations initiaux sont des **exemples de démonstration**. Les moyens de paiement sont **désactivés** : une commande est enregistrée en attente, sans débit ni livraison. Aucun fichier payant n'est accessible avant la confirmation d'un paiement réel, vérifié côté serveur. Aucun compte administrateur ni mot de passe par défaut n'est créé.

## Aperçu visuel

[Voir la capture de l'accueil sur mobile](docs/apercu-mobile.webp). Cette image est statique ; pour utiliser les fonctions, démarrez le site ou suivez les instructions de déploiement ci-dessous.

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
- Administration : produits, images, fichiers privés (4 Mo par fichier sur Netlify ; 20 Mo en hébergement local), catégories, commandes en attente, clients, codes promo, statistiques (chiffre d'affaires confirmé seulement), messages, abonnés et paramètres.
- Formulaire de contact et inscriptions newsletter enregistrés en base. L'envoi de campagnes newsletter n'est pas activé ; il nécessite un service externe.
- Pages À propos, FAQ, contact et textes juridiques **modèles à personnaliser et faire valider avant toute vente**.

## Variables d'environnement

Copiez `.env.example` dans `.env` pour le développement. En production, saisissez ces valeurs dans l'interface sécurisée de l'hébergeur. **Ne jamais committer `.env`, des identifiants, la base ou les fichiers privés.**

| Variable | Utilité |
| --- | --- |
| `DATABASE_URL` | `file:./zeus.db` en local, URL `libsql://...` ou URL `postgresql://...` distante. C'est un secret si elle contient un mot de passe. |
| `DATABASE_AUTH_TOKEN` | Jeton serveur pour une base libSQL distante ; non utilisé avec PostgreSQL. |
| `DATABASE_CA_CERT` | Facultatif : certificat PEM de l'autorité PostgreSQL si elle n'est pas déjà reconnue. Les connexions distantes vérifient toujours certificat et nom d'hôte. |
| `DATABASE_SSL` | `disable` uniquement pour un test PostgreSQL local jetable hors production ; ne pas définir sur Netlify. |
| `NEXT_PUBLIC_SITE_URL` | URL publique HTTPS principale complète, sans slash final, pour les liens d'email et le contrôle d'origine. Ce n'est pas un secret. |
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

### Solution gratuite avec données persistantes : Netlify + Supabase

Cette configuration vise une **adresse publique Netlify stable** et une base PostgreSQL + un stockage privé Supabase, séparés du serveur : les données ne dépendent pas du système de fichiers éphémère des fonctions. L'adaptateur Netlify a été construit et son parcours testé localement avec une base et un stockage simulés ; un déploiement réel, l'accès S3 et les limites restent à vérifier sur les comptes choisis. Le dépôt ne crée ni site hébergé, ni URL automatiquement.

Vérifiez les conditions avant confirmation : [Netlify Free](https://www.netlify.com/pricing/) autorise l'usage commercial, avec des crédits limités ; [Supabase Free](https://supabase.com/pricing) comprend notamment 500 Mo de base par projet et 1 Go de stockage. Un projet Supabase Free peu actif peut être [mis en pause](https://supabase.com/docs/guides/platform/free-project-pausing), et une limite atteinte peut interrompre le service. Ce n'est ni une garantie de disponibilité permanente ni une sauvegarde : exportez régulièrement la base **et** les objets du bucket séparément, puis testez la restauration. Ne renseignez pas de vraies données client avant les vérifications de sécurité et de confidentialité.

1. Dans [Supabase](https://supabase.com/dashboard), créez un projet vierge `ZEUS DIGITAL` dans une organisation dont la facturation indique **Free**. Choisissez une région et un mot de passe de base fort, que vous conservez en privé. Ne sélectionnez pas d'option payante. Le forfait s'applique à l'organisation entière ; ne supposez pas qu'un projet dans une organisation Pro sera gratuit.
2. Dans **SQL Editor**, exécutez une seule fois le contenu de [`supabase/bootstrap.sql`](supabase/bootstrap.sql) sur ce projet vierge. Il crée le schéma, active RLS, retire l'accès aux rôles publics et ajoute le catalogue d'exemple ; aucun administrateur, secret ni paiement n'est créé. Il refuse de s'exécuter si les schémas `zeus` ou `drizzle` existent déjà. Ne l'utilisez pas sur une base existante, et ne réexécutez pas le seed sur une boutique réelle sans vérifier les conséquences : il pourrait réintroduire des exemples supprimés.
3. Dans **Storage**, créez un bucket nommé `zeus-private` en laissant **Public** désactivé. Dans **Storage > Configuration > S3**, activez le protocole si nécessaire et créez des clés S3. Conservez l'endpoint, la région, l'access key et la secret key : ces clés serveur donnent accès aux objets du projet et contournent les politiques RLS. Ne les envoyez pas dans une conversation ou un dépôt Git.
4. Dans [Netlify](https://app.netlify.com/start), choisissez le forfait Free, **Add new project > Import an existing project > GitHub**, puis ce dépôt et la branche contenant `netlify.toml` comme **branche de production**. Le build initial sans configuration peut échouer : c'est normal. Sous **Project configuration > Developer settings > Continuous deployment > Branches and deploy contexts**, désactivez les **Deploy Previews** et choisissez **None** pour les **Branch deploys** avant d'ajouter les secrets. Laissez également l'approbation des déploiements non fiables activée ; n'approuvez jamais du code non vérifié. Les variables peuvent autrement être exposées au code d'une PR d'un dépôt public.
5. Dans **Project configuration > Environment variables**, saisissez les valeurs ci-dessous directement et marquez les variables sensibles comme **Contains secret values** si l'interface le propose. Si le choix des scopes est disponible, incluez **Builds** et **Functions** ; les variables placées dans `netlify.toml` ne sont pas accessibles aux fonctions. Ne mettez aucun secret dans une variable commençant par `NEXT_PUBLIC_`.

| Variable Netlify | Valeur à saisir |
| --- | --- |
| `DATABASE_URL` | Dans Supabase, **Connect > Transaction pooler** : copiez l'URL complète, port `6543`, et remplacez le mot de passe par le vôtre. Encodez les caractères réservés du mot de passe dans l'URL. Ne devinez pas l'hôte du pooler. Secret. |
| `DATABASE_CA_CERT` | Facultatif : si nécessaire, certificat PEM fourni par les paramètres SSL Supabase. Ne désactivez jamais la vérification TLS. |
| `STORAGE_DRIVER` | `s3` |
| `S3_ENDPOINT` | Endpoint S3 complet indiqué par Supabase, terminant par `/storage/v1/s3`. |
| `S3_REGION` | Région S3 affichée par Supabase. |
| `S3_BUCKET` | `zeus-private` |
| `S3_ACCESS_KEY_ID` et `S3_SECRET_ACCESS_KEY` | Les deux clés S3 de l'étape 3. Secrets. |
| `S3_FORCE_PATH_STYLE` | `true` |
| `NEXT_PUBLIC_SITE_URL` | Adresse HTTPS **principale** fournie par Netlify, sans barre finale ; après ajout d'un domaine, la mettre à jour. |

6. Dans **Deploys > Trigger deploy**, relancez le déploiement. Ouvrez l'adresse principale Netlify, vérifiez le catalogue, créez un compte de test, déconnectez-vous/reconnectez-vous et vérifiez les formulaires, le panier et l'administration. Après configuration d'un administrateur, testez le téléversement et la confidentialité des fichiers. Sur Netlify, images et fichiers sont limités à **4 Mo** chacun. Les URL d'aperçu et alias qui ne correspondent pas à l'adresse principale sont volontairement refusés pour les écritures. Le code utilise l'IP du contexte Netlify ; si ce contexte n'est pas disponible, tous les visiteurs partagent une limite de tentatives : vérifiez son fonctionnement sur le déploiement réel. Chaque modification de variable nécessite un redéploiement.
7. Configurez SMTP et vérifiez les emails, sauvegardez et remplacez les exemples et textes juridiques, puis faites auditer la sécurité. Les paiements restent désactivés jusqu'à l'intégration et la vérification d'un prestataire réel.

**Premier administrateur sur Netlify :** une option est d'exécuter `npm run admin:create` depuis un ordinateur ou environnement de confiance ayant accès à la même base et aux variables requises, sans mettre le mot de passe dans Git. Autre possibilité : inscrivez **vous-même** un compte sur le site et vérifiez que vous pouvez vous y reconnecter. Dans le SQL Editor du projet Supabase uniquement, remplacez l'adresse de l'exemple ci-dessous par l'adresse exacte de ce compte, puis exécutez :

```sql
UPDATE zeus.users
SET role = 'ADMIN', updated_at = now()
WHERE email = lower(trim('vous@example.com')) AND role = 'CUSTOMER'
  AND NOT EXISTS (SELECT 1 FROM zeus.users WHERE role = 'ADMIN')
RETURNING email, role;
```

Une ligne avec `ADMIN` doit être retournée. Ne promouvez jamais un compte déjà existant que vous n'avez pas personnellement créé : les adresses email ne sont pas encore vérifiées. Reconnectez-vous et ouvrez `/admin`. Cet accès reste sous votre responsabilité ; aucun mot de passe ne doit être envoyé dans une conversation.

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

**Autres hébergements serverless / plusieurs instances :** une base libSQL distante (par exemple Turso) ou PostgreSQL et un bucket S3 **privé** sont nécessaires. Exécutez les migrations depuis un environnement de confiance disposant des variables de la base ; le seed de démonstration est facultatif. Vérifiez les conditions commerciales de l'hébergeur et ses limites avant de choisir (notamment, Vercel Hobby est réservé à un usage personnel/non commercial).

Commandes utiles :

```bash
npm run db:generate     # migration SQLite après modification du schéma correspondant
npm run db:generate:pg  # migration PostgreSQL après modification du schéma correspondant
npm run db:migrate      # applique les migrations du dialecte sélectionné par DATABASE_URL
npm run db:seed         # exemples manquants ; attention avant de l'exécuter sur une boutique réelle
npm run lint
npm run typecheck
npm run test:smoke      # serveur lancé + base locale jetable ; crée et supprime des données de test
npm run test:persistent # Linux avec /dev/shm ; contrôle du volume Render
npm run test:bootstrap  # installation PostgreSQL simulée avec PGlite
npm run test:postgres-transactions  # concurrence et rollback local
npm run test:postgres-tls # nécessite openssl ; TLS local avec CA et nom vérifiés
npm run test:deployment # origine, IP, TLS et limites serverless
npm run test:s3-config  # requêtes S3 simulées, sans contacter de service distant
npm run test:netlify-adapter # après le build Netlify hors ligne décrit ci-dessous
npm run build
npm run start -- --hostname 0.0.0.0 --port 3000
```

Le test facultatif de l'adaptateur Netlify nécessite Node 22, `openssl` et un build local hors ligne avec des valeurs fictives ; il ne contacte aucune base ni aucun bucket cloud :

```bash
NETLIFY_TELEMETRY_DISABLED=1 NETLIFY=true SITE_ID=test-local \
DATABASE_URL='postgresql://test:test@db.example.test:6543/postgres' \
NEXT_PUBLIC_SITE_URL='https://example.netlify.app' \
npx --yes netlify-cli@27.22.0 build --offline
npm run test:netlify-adapter
```

Pour un domaine professionnel, ajoutez votre domaine dans l'hébergeur, configurez les enregistrements DNS demandés et HTTPS, puis définissez `NEXT_PUBLIC_SITE_URL` avec l'URL finale. Pour une gestion depuis Android, le dépôt GitHub, l'éditeur de variables et la console de l'hébergeur sont accessibles depuis le navigateur mobile ; l'interface d'administration est responsive.

### Liste de contrôle avant ouverture

- Remplacer les produits de démonstration, descriptions, tarifs et fichiers ; désactiver l'avertissement de démonstration depuis les paramètres seulement après vérification.
- Créer un administrateur, utiliser un mot de passe fort, restreindre les accès au tableau de bord d'hébergement et sauvegarder régulièrement base et stockage privé.
- Configurer SMTP, vérifier les liens sur le domaine HTTPS et tester les réinitialisations ; ajouter un service d'email/newsletter si nécessaire.
- Intégrer et auditer un prestataire de paiement réel ; tester tous les cas (montants, signatures, doublons, échecs, remboursements, limites) avant activation.
- Compléter les informations légales, la politique de remboursement et la confidentialité avec un professionnel compétent. Vérifier les obligations locales et internationales.
- Configurer une base et un stockage persistants, les sauvegardes, la surveillance, HTTPS, les mises à jour et les secrets. Sur Netlify, vérifier l'origine principale et le contexte d'IP ; sur les autres hôtes, utiliser un proxy de confiance qui remplace les en-têtes `X-Forwarded-Host` et `X-Real-IP`.
- Faire un audit de sécurité indépendant avant production ; envisager vérification d'email, MFA administrateur, mécanisme de désinscription automatisé et protection anti-abus additionnelle.

## Architecture

- `src/app` : pages et routes API Next.js App Router.
- `src/components` : interface et formulaires interactifs.
- `src/lib/schema.sqlite.ts`, `schema.pg.ts`, `schema.ts`, `db.ts`, `catalog.ts` : schémas Drizzle SQLite/PostgreSQL, sélection de la base et catalogue.
- `src/lib/auth.ts`, `security.ts`, `request-ip.ts`, `request-origin.ts` : sessions, mots de passe, contrôle d'origine et limites.
- `src/lib/payments.ts`, `storage.ts` : point d'intégration des paiements vérifiés et stockage privé.
- `drizzle/`, `drizzle-pg/` : migrations versionnées ; `supabase/bootstrap.sql` : installation atomique d'une base vierge. `scripts/` : initialisation, données d'exemple et tests.

Le projet ne contient aucune clé secrète ni aucun compte administrateur préconfiguré.
