# MaTrust — Documentation Technique du Projet

> Application mobile de transfert et d'épargne programmée en Bitcoin pour l'Afrique de l'Ouest

---

## Table des matières

1. [Vue d'ensemble](#1-vue-densemble)
2. [Problèmes résolus](#2-problèmes-résolus)
3. [Fonctionnalités](#3-fonctionnalités)
4. [Architecture globale](#4-architecture-globale)
5. [Stack technique complète](#5-stack-technique-complète)
6. [Services externes](#6-services-externes)
7. [Structure des écrans](#7-structure-des-écrans)
8. [Modèle de données](#8-modèle-de-données)
9. [Flux d'authentification](#9-flux-dauthentification)
10. [API Backend](#10-api-backend)
11. [Déploiement](#11-déploiement)
12. [Variables d'environnement](#12-variables-denvironnement)

---

## 1. Vue d'ensemble

**MaTrust** est une application mobile (iOS & Android) construite sur le **Lightning Network** qui permet à des utilisateurs en Afrique de l'Ouest de :

- **Envoyer et recevoir des sats** instantanément via Lightning
- **Épargner en Bitcoin** avec des objectifs bloqués dans le temps
- **Convertir** entre Bitcoin et XOF (Franc CFA) via Flash / CoinGecko
- **Recevoir des paiements hors-ligne** via des vouchers Cashu (eCash)

Chaque utilisateur dispose d'**un seul wallet LNbits** qui sert de base aux deux usages (transferts + épargne). Les objectifs d'épargne sont des wallets secondaires isolés, inaccessibles avant la date choisie.

---

## 2. Problèmes résolus

| Problème | Solution MaTrust |
|---|---|
| Transferts traditionnels chers et lents | Lightning Network — instantané, frais quasi nuls |
| Difficulté à épargner (argent trop accessible) | Épargne bloquée à objectif — fonds inaccessibles jusqu'à la date choisie |
| Dépréciation de l'épargne en FCFA | Épargne en Bitcoin — réserve de valeur alternative |
| Connectivité internet instable | Réception hors-ligne via vouchers Cashu (eCash) |

---

## 3. Fonctionnalités

### 3.1 Wallet Principal
- Affichage du solde en **sats** et en **XOF** (conversion temps réel via `/api/exchange/rate`)
- Envoi de sats via invoice Lightning (bolt11)
- Réception via QR code généré automatiquement
- Historique des transactions

### 3.2 Transferts
- Envoi vers une **invoice bolt11**
- Scanner de QR code pour les invoices (`expo-camera` — intégration à venir)
- Mémo facultatif sur chaque transfert

### 3.3 Épargne Programmée
- Création d'un **objectif d'épargne** (nom, emoji, montant cible en sats, date de déblocage)
- Chaque objectif = un wallet LNbits secondaire isolé
- Dépôt progressif vers l'objectif
- Barre de progression visuelle
- Fonds **strictement inaccessibles** avant la date de déblocage

**Mécanisme de blocage :** Le retrait d'un objectif passe obligatoirement par la route `POST /api/savings/:id/unlock` qui vérifie `lockedUntil <= new Date()` avant d'autoriser le transfert vers le wallet principal. Si la date n'est pas atteinte, le backend retourne une erreur **403 Forbidden** — les fonds restent dans le wallet LNbits secondaire sans aucune possibilité de contournement côté mobile.

### 3.4 Réception Hors-ligne (Cashu)
- Génération de **vouchers eCash** (tokens Cashu) depuis le wallet principal via `@cashu/cashu-ts`
- Voucher affiché en QR code — transmissible sans connexion internet
- Rachat du voucher par le destinataire quand il est de retour en ligne
- Idéal pour les zones à connectivité instable

---

## 4. Architecture globale

```
┌──────────────────────────────────────┐
│         APPLICATION MOBILE           │
│       React Native + Expo SDK 54     │
│         (iOS & Android)              │
└──────────────┬───────────────────────┘
               │ HTTPS + JWT Clerk
┌──────────────▼───────────────────────┐
│         BACKEND API — Hono           │
│      déployé sur Vercel              │
│  Clerk Auth · Drizzle ORM · Neon     │
└──────┬───────────────────────────────┘
       │
┌──────▼───────────────────────────────┐
│          SERVICES EXTERNES           │
│   LNbits · Flash / CoinGecko · Cashu │
└──────────────────────────────────────┘
```

**Pas de Supabase.** Toute la logique métier vit dans un serveur **Hono** (TypeScript) déployé sur **Vercel**. La base de données est **Neon** (PostgreSQL serverless). L'authentification est gérée par **Clerk**.

---

## 5. Stack technique complète

### 5.1 Application Mobile

| Rôle | Technologie | Version |
|---|---|---|
| Framework | **React Native** | 0.81.5 |
| Outillage mobile | **Expo** (SDK 54) | ~54.0.0 |
| Langage | **TypeScript** | 5.9.x |
| Navigation | **Expo Router** | v6 (~6.0.24) |
| UI — styles | **NativeWind** (Tailwind pour RN) | v4 |
| UI — composants | **React Native Paper** | v5 |
| Animations | **React Native Reanimated** | v3 |

### 5.2 Gestion d'état et données

| Rôle | Technologie |
|---|---|
| État global (client) | **Zustand** v5 |
| Requêtes API & cache | **TanStack Query** (React Query v5) |
| Client HTTP | **Axios** |

### 5.3 Stockage local

| Rôle | Technologie | Usage |
|---|---|---|
| Données sensibles (token JWT) | **Expo SecureStore** | Token Clerk |
| Données non sensibles | **AsyncStorage** | Préférences, cache offline |

### 5.4 Fonctionnalités natives Expo

| Fonctionnalité | Package |
|---|---|
| Scanner QR code (invoices + vouchers) | `expo-camera` |
| Génération QR code | `react-native-qrcode-svg` |
| Authentification biométrique | `expo-local-authentication` |
| Notifications push | `expo-notifications` |
| Retour haptique | `expo-haptics` |

### 5.5 Backend — Hono + Vercel

| Rôle | Technologie |
|---|---|
| Framework API | **Hono** (TypeScript) |
| Hébergement | **Vercel** (serverless functions) |
| Base de données | **Neon** (PostgreSQL serverless) |
| ORM | **Drizzle ORM** |
| Authentification (JWT) | **Clerk** (`@hono/clerk-auth`) |

### 5.6 Services externes

| Rôle | Technologie |
|---|---|
| Wallets Lightning | **LNbits** (`legend.lnbits.com`) |
| Taux de change BTC/XOF | **Flash Sandbox** + fallback **CoinGecko** |
| Vouchers eCash hors-ligne | **Cashu** (`@cashu/cashu-ts`) |

---

## 6. Services externes

### 6.1 LNbits — Wallets Lightning

- **Rôle :** Création et gestion des wallets Bitcoin Lightning
- **URL :** `https://legend.lnbits.com`
- **Usage :**
  - Un wallet principal par utilisateur (créé à l'inscription via `POST /api/users`)
  - Un wallet secondaire par objectif d'épargne (créé via `POST /api/savings`)
  - Génération d'invoices bolt11 pour recevoir des sats
  - Paiement d'invoices pour envoyer des sats
  - Transferts internes entre wallet principal et wallets d'épargne

```
Utilisateur
  └── Wallet Principal (LNbits)
        ├── Objectif "Voyage" (wallet LNbits isolé)
        ├── Objectif "Téléphone" (wallet LNbits isolé)
        └── Objectif "Urgence" (wallet LNbits isolé)
```

> **Sécurité :** Les clés API LNbits (invoice key) ne transitent jamais par le client mobile. Elles sont stockées en base (Neon) et utilisées uniquement côté serveur dans les routes Hono.

### 6.2 Flash / CoinGecko — Conversion XOF ↔ BTC

- **Rôle :** Taux de change Bitcoin / Franc CFA en temps réel
- **Source primaire :** Flash Sandbox API
- **Fallback :** CoinGecko (`/api/v3/simple/price?ids=bitcoin&vs_currencies=xof`)
- **Cache :** 60 secondes côté serveur
- **Endpoint :** `GET /api/exchange/rate`

### 6.3 Cashu — Réception hors-ligne

- **Package :** `@cashu/cashu-ts`
- **Mint :** LNbits Cashu extension (ou mint public `minibits.cash`)
- **Rôle :** Génération et rachat de vouchers eCash
- **Usage :**
  - L'expéditeur génère un voucher depuis son wallet principal
  - Le voucher est encodé en QR code (ou texte)
  - Le destinataire scanne le QR code et rachète le voucher quand il est en ligne
  - Aucune connexion internet requise pour transmettre le voucher

---

## 7. Structure des écrans

```
app/
├── (auth)/
│   ├── _layout.tsx
│   ├── login.tsx           → Connexion (email + mot de passe via Clerk)
│   └── register.tsx        → Inscription + création wallet LNbits
│
├── (tabs)/
│   ├── _layout.tsx         → Tab bar (Dashboard / Transferts / Épargne / Cashu)
│   ├── dashboard.tsx       → Solde (sats + XOF), raccourcis, historique
│   ├── transfer.tsx        → Envoyer (bolt11) / Recevoir (QR invoice)
│   ├── savings.tsx         → Liste des objectifs d'épargne
│   └── cashu.tsx           → Générer / Racheter un voucher hors-ligne
│
├── savings/
│   ├── new.tsx             → Créer un objectif (nom, emoji, montant, date)
│   └── [id].tsx            → Détail d'un objectif (progression, dépôt, retrait)
│
└── _layout.tsx             → Layout racine (ClerkProvider, QueryClient, AuthGuard)
```

---

## 8. Modèle de données

Schéma défini dans [`db/schema.ts`](db/schema.ts) avec **Drizzle ORM**.

### Table `users`
```
id                TEXT (PK)   ← Clerk user ID (ex: "user_2abc...")
email             TEXT UNIQUE
name              TEXT
phone             TEXT
lnbits_wallet_id  TEXT        ← ID du wallet principal LNbits
lnbits_vault_key  TEXT        ← Invoice key LNbits (stockée serveur uniquement)
lnurl_address     TEXT        ← prenom@matrust.app
created_at        TIMESTAMP
```

### Table `savings`
```
id                    UUID (PK)
user_id               TEXT (FK → users)
name                  TEXT       ← Nom de l'objectif
emoji                 TEXT       ← Icône (ex: ✈️)
target_amount_sats    INT        ← Montant cible en sats
current_amount_sats   INT        ← Montant accumulé
locked_until          TIMESTAMP  ← Date de déblocage
lnbits_wallet_id      TEXT       ← Wallet LNbits isolé pour cet objectif
lnbits_vault_key      TEXT       ← Invoice key du wallet épargne
status                TEXT       ← ACTIVE | UNLOCKED | COMPLETED
created_at            TIMESTAMP
```

### Table `transactions`
```
id            UUID (PK)
user_id       TEXT (FK → users)
type          TEXT        ← SEND | RECEIVE | DEPOSIT_SAVING | CASHU_OUT | CASHU_IN
amount_sats   INT
memo          TEXT
bolt11        TEXT
status        TEXT        ← PENDING | COMPLETED | FAILED
created_at    TIMESTAMP
```

---

## 9. Flux d'authentification

```
Inscription
  1. L'utilisateur soumet nom + email + téléphone + mot de passe
  2. Clerk crée le compte → retourne un JWT + session
  3. Le mobile appelle POST /api/users avec { clerkId, email, name, phone }
  4. Le serveur Hono appelle LNbits → crée un wallet principal
  5. La lnbits_vault_key (invoice key) est stockée dans Neon (table users)
  6. L'utilisateur est connecté — JWT Clerk stocké dans Expo SecureStore

Connexion
  1. Clerk vérifie email + mot de passe
  2. Retourne un JWT valide
  3. Le JWT est stocké dans Expo SecureStore (via tokenCache Clerk)
  4. useAppAuth() injecte le token dans les headers Axios (Bearer)
  5. fetchAppUser() charge le profil depuis GET /api/users/me
```

---

## 10. API Backend

Base URL : `EXPO_PUBLIC_API_URL` (ex: `https://api.matrust.vercel.app`)

Toutes les routes (sauf `POST /api/users` et `GET /health`) nécessitent un header `Authorization: Bearer <clerk_jwt>`.

### Users
| Méthode | Route | Description |
|---|---|---|
| POST | `/api/users` | Créer un user + wallet LNbits (appelé après signup Clerk) |
| GET | `/api/users/me` | Profil de l'user connecté |

### Wallet
| Méthode | Route | Description |
|---|---|---|
| GET | `/api/wallet/balance` | Solde en sats (depuis LNbits) |
| GET | `/api/wallet/transactions` | Historique des paiements Lightning |
| POST | `/api/wallet/invoice` | Créer une invoice pour recevoir — body: `{ amountSats, memo }` |
| POST | `/api/wallet/pay` | Payer une invoice bolt11 — body: `{ bolt11 }` |

### Épargne
| Méthode | Route | Description |
|---|---|---|
| GET | `/api/savings` | Liste des objectifs de l'user |
| POST | `/api/savings` | Créer un objectif + wallet LNbits secondaire |
| POST | `/api/savings/:id/deposit` | Déposer des sats vers un objectif |
| POST | `/api/savings/:id/unlock` | Retirer les fonds (403 si date pas atteinte) |

### Exchange
| Méthode | Route | Description |
|---|---|---|
| GET | `/api/exchange/rate` | Taux BTC/XOF en temps réel (cache 60s) |

### Paiements
| Méthode | Route | Description |
|---|---|---|
| GET | `/api/payments` | Endpoint Mobile Money (à implémenter) |

---

## 11. Déploiement

| Composant | Plateforme | Coût |
|---|---|---|
| App mobile (test & démo jury) | **Expo Go** — scan QR, app instantanée | Gratuit |
| App mobile (build APK final) | **EAS Build** (Expo) — build cloud | Gratuit |
| Backend API (Hono) | **Vercel** — serverless functions | Gratuit |
| Base de données PostgreSQL | **Neon** — serverless | Gratuit |
| Authentification | **Clerk** — free tier | Gratuit |
| Wallets Lightning | **LNbits** (`legend.lnbits.com`) | Gratuit |
| Conversion XOF | **Flash Sandbox** + CoinGecko | Gratuit |

> **Coût total infrastructure : 0 €** — Stack entièrement gratuite pour le hackathon.

---

## 12. Variables d'environnement

### Mobile (préfixe `EXPO_PUBLIC_`)

```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
EXPO_PUBLIC_API_URL=https://api.matrust.vercel.app
EXPO_PUBLIC_LNBITS_URL=https://legend.lnbits.com
EXPO_PUBLIC_CASHU_MINT_URL=https://legend.lnbits.com/cashu/api/v1/...
EXPO_PUBLIC_FLASH_API_URL=https://api.flashapp.me/sandbox
```

### Serveur (variables Vercel — jamais côté client)

```env
DATABASE_URL=postgresql://...@ep-xxx.us-east-2.aws.neon.tech/matrust?sslmode=require
CLERK_SECRET_KEY=sk_test_...
LNBITS_URL=https://legend.lnbits.com
LNBITS_ADMIN_KEY=...    ← Admin key LNbits (User Manager)
```

> ⚠️ Les clés API LNbits (invoice key des wallets) sont stockées en base Neon et ne transitent **jamais** par le client mobile.

---

*Document mis à jour — Bitcoin Hackathon MaTrust 2026*
