# ₿ MaTrust

![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?style=flat-square&logo=react)
![Expo](https://img.shields.io/badge/Expo-SDK_54-000020?style=flat-square&logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)
![Lightning Network](https://img.shields.io/badge/Lightning_Network-enabled-F7931A?style=flat-square)
![Backend](https://img.shields.io/badge/Backend-Hono_%2B_Neon-3ECF8E?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

> MaTrust est un wallet Bitcoin / Lightning pensé pour l’Afrique francophone. L’app réunit un wallet Lightning, l’épargne programmée, les paiements Mobile Money via K-Pay et la réception hors-ligne via Cashu.

## Ce que fait le projet

L’application permet déjà de naviguer dans un flux complet orienté produit:

- se connecter avec Clerk;
- consulter le dashboard wallet;
- envoyer des sats en bolt11 ou LNURL;
- générer une invoice de réception;
- piloter des objectifs d’épargne;
- acheter des sats via un checkout K-Pay;
- gérer Cashu pour des flux hors-ligne.

Le projet est structuré pour un usage mobile en premier, avec un backend Hono séparé pour la persistance, les webhooks et les appels LNbits.

## Architecture actuelle

```mermaid
flowchart TB
  Mobile[App Expo / React Native]
  Backend[Backend Hono + Drizzle + Neon]
  Clerk[Clerk Auth]
  Lnbits[LNbits]
  Kpay[K-Pay]
  Cashu[Cashu Mint]

  Mobile --> Clerk
  Mobile --> Backend
  Backend --> Neon[(Neon PostgreSQL)]
  Backend --> Lnbits
  Backend --> Kpay
  Mobile --> Cashu
```

## Stack

Le repo utilise actuellement React Native 0.81, Expo SDK 54, Expo Router, Clerk Expo, Zustand, TanStack Query, Hono, Drizzle, Neon et LNbits.

## Où on en est

Le projet a dépassé la phase d’initialisation: la base technique est en place, la navigation mobile est organisée, les écrans principaux existent, les routes backend sont en place, et les flux K-Pay / Cashu / LNbits sont déjà raccordés ou préparés.

Ce qui a été clarifié récemment:

- le wallet Lightning repose sur LNbits (un wallet par utilisateur, géré via le backend);
- le flux K-Pay côté serveur doit rester transparent sur ce qu’il sait réellement faire;
- les variables d’environnement ont été réalignées sur le stack réel du repo.

## Ce qui est déjà en place

- Auth mobile avec Clerk.
- Layout Expo Router dans `src/app`.
- Dashboard wallet, transferts, épargne et Cashu.
- Backend Hono avec routes users, wallet, savings, payments, kpay et webhooks.
- Intégration K-Pay pour le checkout dépôt XOF vers sats.

## Ce qu’il reste à faire

Les points encore ouverts sont les suivants:

1. Déployer le backend sur Vercel et remplacer l’URL locale dans les envs.
2. Alimenter le wallet trésor LNbits et configurer `LNBITS_TREASURY_KEY` sur Vercel.
3. Faire les tests end-to-end sur les flux les plus sensibles: login, checkout K-Pay, envoi Lightning, Cashu et épargne.

## Variables d’environnement

Créer un fichier `.env` à la racine du projet à partir de `.env.example`.

Variables mobile principales:

```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
EXPO_PUBLIC_API_URL=https://matrust.vercel.app
EXPO_PUBLIC_LNBITS_URL=https://culturedlollies2.lnbits.com
EXPO_PUBLIC_CASHU_MINT_URL=https://mint.minibits.cash/Bitcoin
```

Variables serveur principales:

```env
DATABASE_URL=postgresql://...
CLERK_SECRET_KEY=sk_test_...
LNBITS_URL=https://culturedlollies2.lnbits.com
LNBITS_ADMIN_KEY=...
LNBITS_TREASURY_KEY=...
KPAY_WEBHOOK_SECRET=...
IZICHANGE_API_KEY=...
```

## Démarrage local

```bash
npm install
cp .env.example .env
npx expo start
```

Le dossier `server/` peut être lancé et déployé séparément pour l’API Hono.

## Déploiement du backend sur Vercel

### Prérequis

- Compte Vercel (gratuit sur vercel.com)
- Compte Neon (base de données PostgreSQL)
- Compte Clerk (authentification)
- Instance LNbits configurée

### Étape 1 : Configurer les services externes

1. **Neon** : Créer un projet sur neon.tech et copier la connection string
2. **Clerk** : Créer une application et récupérer la Secret key
3. **LNbits** : Créer un wallet sur legend.lnbits.com et récupérer l'Admin key

### Étape 2 : Déployer le backend

```bash
# Installer Vercel CLI
npm install -g vercel

# Se connecter
vercel login

# Déployer depuis le dossier server
cd server
vercel
```

Suivez les instructions pour créer ou sélectionner un projet Vercel.

### Étape 3 : Configurer les variables d'environnement Vercel

Allez sur le dashboard Vercel → votre projet → Settings → Environment Variables et ajoutez :

```env
DATABASE_URL=postgresql://user:password@ep-xxx.region.aws.neon.tech/matrust?sslmode=require
CLERK_SECRET_KEY=sk_test_...
LNBITS_URL=https://culturedlollies2.lnbits.com
LNBITS_ADMIN_KEY=...
KPAY_WEBHOOK_SECRET=...
KPAY_CHECKOUT_BASE_URL=https://monsite.com/checkout
IZICHANGE_URL=https://api.izichangepay.com
IZICHANGE_API_KEY=...
```

### Étape 4 : Redéployer avec les env vars

```bash
vercel --prod
```

### Étape 5 : Mettre à jour l'URL de production dans le mobile

Copiez l'URL Vercel et mettez-la dans `.env` à la racine :

```env
EXPO_PUBLIC_API_URL=https://matrust.vercel.app
```

### Étape 6 : Initialiser la base de données

```bash
cd server
npm install
npm run db:push
```

Cela poussera le schéma Drizzle vers Neon.

## Structure utile

```text
src/app/          routes Expo Router de l’app mobile
src/lib/          helpers API et SDK
src/store/        états globaux Zustand
server/routes/    routes backend Hono
db/               schéma Drizzle
```

## Résumé de l’état du projet

MaTrust est déjà un vrai squelette produit, pas un prototype vide: l’app mobile, l’API backend et les intégrations de paiement existent. Le travail restant concerne surtout la robustesse de production, le déploiement backend, et les tests de bout en bout.

## License

MIT © 2026 MaTrust
