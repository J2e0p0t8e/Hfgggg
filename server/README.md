# MaTrust Backend API

Backend Hono pour l'application MaTrust, déployé sur Vercel.

## Stack

- **Framework** : Hono (TypeScript)
- **Base de données** : Neon PostgreSQL (serverless)
- **ORM** : Drizzle ORM
- **Authentification** : Clerk (JWT verification)
- **Déploiement** : Vercel (serverless functions)

## Développement local

```bash
# Installer les dépendances
npm install

# Copier .env.example vers .env
cp .env.example .env

# Remplir les variables d'environnement (voir ci-dessous)

# Lancer en développement
npm run dev
```

Le serveur sera accessible sur `http://localhost:3000`

# Production

Le backend est déployé sur Vercel : https://matrust.vercel.app

## Variables d'environnement

Créer un fichier `.env` à partir de `.env.example` :

```env
DATABASE_URL=postgresql://user:password@ep-xxx.region.aws.neon.tech/matrust?sslmode=require
CLERK_SECRET_KEY=sk_test_...
LNBITS_URL=https://culturedlollies2.lnbits.com
LNBITS_ADMIN_KEY=...
LNBITS_TREASURY_KEY=...
KPAY_WEBHOOK_SECRET=...
IZICHANGE_API_KEY=...
```

## Déploiement sur Vercel

### 1. Installer Vercel CLI

```bash
npm install -g vercel
```

### 2. Se connecter à Vercel

```bash
vercel login
```

### 3. Déployer le backend

```bash
# Depuis la racine du projet
cd server
vercel
```

Suivez les instructions :
- Sélectionnez le projet existant ou créez-en un nouveau
- Vercel détectera automatiquement la configuration

### 4. Configurer les variables d'environnement sur Vercel

Après le premier déploiement :

1. Allez sur le dashboard Vercel : https://vercel.com/dashboard
2. Sélectionnez votre projet `matrust-server`
3. Allez dans **Settings → Environment Variables**
4. Ajoutez toutes les variables du fichier `.env.example` :
   - `DATABASE_URL`
   - `CLERK_SECRET_KEY`
   - `LNBITS_URL`
   - `LNBITS_ADMIN_KEY`
   - `LNBITS_TREASURY_KEY`
   - `KPAY_WEBHOOK_SECRET`
   - `IZICHANGE_API_KEY`

**Important** : Ne préfixez JAMAIS ces variables avec `EXPO_PUBLIC_` - elles sont côté serveur uniquement.

### 5. Redéployer après configuration des env vars

```bash
vercel --prod
```

### 6. Copier l'URL de production

Après le déploiement, Vercel vous donnera une URL :
```
https://matrust.vercel.app
```

Copiez cette URL et mettez-la dans le `.env` de l'application mobile :

```env
EXPO_PUBLIC_API_URL=https://matrust.vercel.app
```

## Structure des routes

```
/api/users        - Création et récupération des utilisateurs
/api/wallet       - Solde, transactions, invoices, paiements Lightning
/api/savings      - CRUD objectifs d'épargne
/api/payments     - Retrait Mobile Money
/api/exchange     - Taux de change BTC/XOF
/api/kpay         - Checkout K-Pay et webhooks
/health           - Health check
```

## Base de données

### Schéma

Le schéma Drizzle est défini dans `../db/schema.ts` :

- `users` - Utilisateurs et wallets LNbits
- `savings` - Objectifs d'épargne
- `transactions` - Historique des transactions

### Migrations

```bash
# Générer une migration
npm run db:generate

# Pousser le schéma vers la base (dev)
npm run db:push

# Appliquer les migrations (prod)
npm run db:migrate
```

## Tests

```bash
# Health check
curl https://your-domain.vercel.app/health
```

## Dépannage

### Erreur "DATABASE_URL not found"

Assurez-vous que `DATABASE_URL` est configurée dans les Environment Variables Vercel, pas dans le code.

### Erreur Clerk JWT

Vérifiez que `CLERK_SECRET_KEY` est correctement configurée dans Vercel.

### Erreur LNbits

Vérifiez que `LNBITS_URL` et `LNBITS_ADMIN_KEY` sont corrects et que l'instance LNbits est accessible.
