# MaTrust — Wallet Bitcoin Lightning pour l'Afrique de l'Ouest

> **Slogan :** *Votre coffre Bitcoin. Simple, sécurisé, ancré dans votre monnaie locale.*

MaTrust est une application mobile Bitcoin / Lightning Network conçue pour les utilisateurs d'Afrique de l'Ouest (UEMOA / CEMAC). Elle permet de stocker, envoyer, recevoir et convertir des satoshis (sats) depuis et vers du Mobile Money (FCFA/XOF/XAF) sans avoir besoin de comprendre l'infrastructure Bitcoin sous-jacente.

---

## 🌍 Problème résolu

Les solutions Bitcoin existantes sont pensées pour des marchés occidentaux bancarisés. En Afrique de l'Ouest :

- Les utilisateurs n'ont pas de carte bancaire pour acheter du BTC sur des exchanges classiques.
- Les frais de virement SWIFT sont prohibitifs.
- Le Mobile Money (Wave, Orange Money, MTN MoMo, Moov) est **le** mode de paiement dominant.
- La volatilité du Bitcoin est un frein psychologique à l'épargne.

MaTrust répond à ces besoins en construisant un pont direct entre **Mobile Money (XOF)** et **Bitcoin Lightning** — avec une interface en français, des montants affichés en FCFA, et un flux d'achat en quelques clics.

---

## ✨ Fonctionnalités principales

### ⚡ Wallet Lightning (LNbits)
- Chaque utilisateur dispose d'un **wallet Lightning personnel** créé automatiquement à l'inscription.
- **Affichage du solde** en sats et en FCFA (conversion temps réel via CoinGecko).
- **Générer une invoice** (QR code) pour recevoir des sats de n'importe qui sur Lightning.
- **Payer une invoice bolt11** en collant ou en scannant un QR code.
- **Payer une adresse Lightning** (`user@domaine.com`) ou une URL LNURL directement.
- **Historique complet** des transactions (envoi/réception/épargne).

### 💸 Mobile Money → Bitcoin (K-Pay)
- Dépôt en FCFA via **K-Pay**, une passerelle de paiement Mobile Money (Wave, Orange, MTN, Moov).
- L'utilisateur choisit un montant en FCFA, est redirigé vers le checkout K-Pay, paie depuis son téléphone.
- Un webhook K-Pay notifie le backend → les sats équivalents sont **automatiquement crédités** sur le wallet Lightning via un transfert interne LNbits (trésorerie → wallet user).
- Lien de paiement **statique de fallback** disponible si les clés API K-Pay ne sont pas configurées.

### 🔄 Bitcoin → Mobile Money (IziChangePay)
- **Retrait en MoMo** : l'utilisateur saisit un montant en sats et son numéro de téléphone.
- Le backend crée un ordre de retrait chez **IziChangePay**, reçoit une invoice Lightning, la paie depuis le wallet LNbits de l'utilisateur → les FCFA arrivent sur le numéro Mobile Money indiqué.
- Opérateurs supportés : Wave, Orange Money, MTN MoMo, Moov Money.
- Montant minimum : 1 000 sats.

### 🏦 Épargne Programmée (Savings Goals)
- Création d'**objectifs d'épargne** nommés (emoji, nom, montant cible, date de déblocage).
- Chaque objectif possède son **propre wallet LNbits isolé** : les fonds sont physiquement séparés du wallet principal.
- **Dépôt** vers un objectif : transfert interne du wallet principal vers le wallet de l'objectif.
- **Verrouillage temporel** : impossible de retirer avant la date de déblocage (vérifié côté serveur).
- **Progression** affichée en pourcentage du montant cible.
- **Déblocage** : après échéance, les fonds reviennent au wallet principal.

### 🪙 Cashu — eCash Bitcoin hors-ligne
- **Générer un voucher Cashu** : le backend paie une invoice Lightning vers la mint Cashu (`mint.minibits.cash`), et l'app reçoit un token eCash affichable en QR code ou partageable par texte (SMS, WhatsApp…).
- **Racheter un voucher Cashu** : collez ou scannez le token, l'app crée une invoice Lightning et demande à la mint de payer cette invoice → les sats arrivent sur le wallet.
- Cas d'usage : envoyer des sats à quelqu'un **sans connexion internet** (couper le token, l'envoyer par SMS).

---

## 🏗️ Architecture technique

### Vue d'ensemble

```
┌─────────────────────────────────────┐
│       App Mobile (Expo / RN)        │
│  iOS · Android · (Web)              │
│                                     │
│  Expo Router v6    Zustand          │
│  TanStack Query    NativeWind v4    │
│  @cashu/cashu-ts   Clerk Expo       │
└──────────────┬──────────────────────┘
               │ HTTPS (Axios)
               ▼
┌─────────────────────────────────────┐
│    Backend API (Hono sur Vercel)    │
│    server/  — TypeScript            │
│                                     │
│  /api/users      /api/wallet        │
│  /api/savings    /api/payments      │
│  /api/kpay       /api/exchange      │
│  /api/webhooks/* (K-Pay)            │
└──────┬───────────────────┬──────────┘
       │                   │
       ▼                   ▼
┌────────────┐    ┌────────────────────┐
│ Neon (PG)  │    │   LNbits           │
│ PostgreSQL  │    │ legend.lnbits.com  │
│ via Drizzle │    │ (Wallet + Payments)│
└────────────┘    └────────────────────┘
       │
  ┌────┴────┐
  │ Clerk   │ Auth JWT
  └─────────┘
```

### Stack côté mobile (`/`)

| Technologie | Rôle |
|---|---|
| **Expo ~54** / React Native 0.81 | Base de l'application mobile cross-platform |
| **Expo Router v6** | Navigation file-based (tabs, auth guards, deep links) |
| **Clerk (`@clerk/clerk-expo`)** | Authentification (JWT, session, OAuth) |
| **Zustand v5** | State management global (wallet, auth, savings) |
| **TanStack Query v5** | Cache et synchronisation des données serveur |
| **NativeWind v4** / Tailwind v3 | Styling (utilitaires CSS en React Native) |
| **@cashu/cashu-ts v4** | SDK Cashu eCash (mint, melt, tokens) |
| **react-native-qrcode-svg** | Affichage QR codes (invoices, tokens Cashu) |
| **expo-camera** | Scanner QR codes (invoices, tokens Cashu) |
| **expo-secure-store** | Stockage sécurisé des tokens Clerk |
| **react-native-reanimated v4** | Animations performantes (shimmer, bounce) |
| **Axios** | Client HTTP vers le backend |

### Stack côté serveur (`/server`)

| Technologie | Rôle |
|---|---|
| **Hono** | Framework HTTP léger, 100% TypeScript, Edge-ready |
| **Vercel** | Hébergement serverless du backend |
| **Drizzle ORM** | ORM TypeScript type-safe pour PostgreSQL |
| **Neon** | PostgreSQL serverless (base de données) |
| **Clerk (JWT)** | Vérification des tokens d'authentification |
| **Node.js `crypto`** | Vérification HMAC des signatures webhook K-Pay |

### Services externes

| Service | Rôle | Statut |
|---|---|---|
| **LNbits** (`legend.lnbits.com`) | Infrastructure Lightning (wallets, paiements, invoices) | ✅ Configuré |
| **CoinGecko API** | Taux de change BTC/XOF en temps réel | ✅ Avec cache 60s |
| **K-Pay** (`admin.kpay.site`) | Passerelle de paiement Mobile Money (dépôt XOF→sats) | ✅ Webhook intégré |
| **IziChangePay** | Retrait sats→XOF via Mobile Money | ✅ Route implémentée |
| **Cashu Mint** (`mint.minibits.cash`) | Mint eCash publique pour les vouchers | ✅ Utilisé |
| **Clerk** | Authentification utilisateurs | ✅ Configuré |

---

## 📁 Structure du projet

```
projet-forge/
├── src/                          # Code source de l'app mobile
│   ├── app/                      # Routes Expo Router
│   │   ├── _layout.tsx           # Layout racine (Clerk, QueryClient, AuthGuard)
│   │   ├── index.tsx             # Écran de landing (accueil)
│   │   ├── (auth)/               # Écrans d'authentification
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   ├── (tabs)/               # Navigation principale par onglets
│   │   │   ├── _layout.tsx
│   │   │   ├── dashboard.tsx     # Solde + historique + raccourcis
│   │   │   ├── transfer.tsx      # Envoyer / Recevoir Lightning
│   │   │   ├── momo.tsx          # Mobile Money (K-Pay + IziChangePay)
│   │   │   ├── cashu.tsx         # Vouchers eCash Cashu
│   │   │   ├── savings.tsx       # Liste des objectifs d'épargne
│   │   │   └── settings.tsx      # Paramètres utilisateur
│   │   └── savings/              # Écrans d'épargne détaillés
│   │       ├── new.tsx           # Créer un objectif
│   │       └── [id].tsx          # Détail / dépôt / retrait d'un objectif
│   ├── components/               # Composants UI réutilisables
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── Icons.tsx             # Icônes SVG custom
│   │   ├── Input.tsx
│   │   ├── ScreenHeader.tsx
│   │   ├── StepIndicator.tsx
│   │   └── VaultCard.tsx
│   ├── store/                    # Stores Zustand
│   │   ├── authStore.ts
│   │   ├── walletStore.ts
│   │   └── savingsStore.ts
│   ├── hooks/                    # Hooks React custom
│   ├── lib/                      # Utilitaires
│   │   ├── api.ts                # Client Axios configuré
│   │   └── lnbits.ts             # Helper LNbits mobile
│   ├── constants/
│   │   └── theme.ts              # Design system (couleurs, typo, spacing)
│   └── types/                    # Types TypeScript partagés
│
├── server/                       # Backend API
│   ├── index.ts                  # Point d'entrée Hono + routes
│   ├── routes/
│   │   ├── users.ts              # Création profil + provisioning wallet
│   │   ├── wallet.ts             # Solde, historique, invoice, pay, LNURL
│   │   ├── savings.ts            # CRUD objectifs d'épargne
│   │   ├── payments.ts           # Retrait MoMo (IziChangePay)
│   │   ├── exchange.ts           # Taux BTC/XOF
│   │   └── kpay.ts               # Checkout + webhooks K-Pay
│   ├── db/
│   │   ├── schema.ts             # Tables Drizzle (users, savings, transactions)
│   │   └── index.ts              # Connexion Neon
│   ├── lib/
│   │   ├── config.ts             # Variables d'environnement centralisées
│   │   ├── exchange.ts           # Fetch taux CoinGecko (cache 60s)
│   │   └── lnbits.ts             # Helpers LNbits (transfert interne, trésor)
│   ├── middleware/
│   │   └── auth.ts               # Middleware Clerk JWT
│   └── types/
│       └── index.ts              # Enums TransactionType, TransactionStatus
│
├── .env.example                  # Variables d'environnement à configurer
├── .env                          # Valeurs locales (non committé)
├── package.json                  # Dépendances app mobile
├── app.json                      # Configuration Expo
└── tsconfig.json                 # TypeScript strict
```

---

## 🚀 Installation et lancement

### Prérequis
- Node.js ≥ 20
- npm ≥ 10
- Expo Go (iOS / Android) ou un émulateur
- Comptes : Clerk, Neon, LNbits

### 1. Variables d'environnement

**App mobile (`/.env`) :**
```bash
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_LNBITS_URL=https://legend.lnbits.com
EXPO_PUBLIC_CASHU_MINT_URL=https://mint.minibits.cash/Bitcoin
KPAY_WEBHOOK_SECRET=...
```

**Backend (`/server/.env`) :**
```bash
DATABASE_URL=postgresql://...@neon.tech/...
CLERK_SECRET_KEY=sk_test_...
LNBITS_URL=https://legend.lnbits.com
LNBITS_ADMIN_KEY=...
LNBITS_TREASURY_KEY=...
IZICHANGE_URL=https://api.izichangepay.com
IZICHANGE_API_KEY=...
KPAY_API_KEY=...
KPAY_SECRET_KEY=...
KPAY_WEBHOOK_SECRET=...
API_BASE_URL=https://matrust.vercel.app
```

### 2. Lancer l'app mobile
```bash
npm install
npm start           # Expo (scan QR avec Expo Go)
npm run android     # Android direct
npm run ios         # iOS direct
```

### 3. Lancer le backend (développement local)
```bash
cd server
npm install
npm run dev         # Hono en local sur http://localhost:3000
```

---

## 🗄️ Schéma de base de données

| Table | Colonnes clés |
|---|---|
| `users` | `id` (Clerk ID), `email`, `name`, `phone`, `lnbits_wallet_id`, `lnbits_vault_key`, `lnurl_address` |
| `savings` | `id` (UUID), `user_id`, `name`, `emoji`, `target_amount_sats`, `current_amount_sats`, `locked_until`, `lnbits_vault_key`, `status` |
| `transactions` | `id` (UUID), `user_id`, `type`, `amount_sats`, `memo`, `bolt11`, `status`, `created_at` |

---

## 🔐 Sécurité

- **Auth** : tous les endpoints protégés vérifient le JWT Clerk côté serveur (middleware Hono).
- **Wallets LNbits** : la clé `adminKey` de chaque wallet est stockée en base et **jamais exposée au client mobile** — toutes les opérations Lightning passent par le backend.
- **Webhooks K-Pay** : signature HMAC-SHA256 vérifiée avant tout traitement.
- **Idempotence** : le webhook K-Pay vérifie si la référence a déjà été traitée avant de créditer.
- **Secrets** : stockés uniquement côté serveur via variables d'environnement Vercel.

---

## 📊 Écrans de l'application

| Écran | Accès | Description |
|---|---|---|
| Landing | Public | Présentation du produit, boutons connexion/inscription |
| Login | Public | Email / OAuth via Clerk |
| Register | Public | Email + nom + téléphone → création profil + wallet |
| **Dashboard** | Auth | Solde sats + FCFA, raccourcis, 5 dernières transactions |
| **Transfer** | Auth | Envoyer (bolt11, LNURL, adresse LN) / Recevoir (invoice QR) |
| **MoMo** | Auth | Acheter des sats (K-Pay) / Retirer en XOF (IziChangePay) |
| **Cashu** | Auth | Créer et racheter des vouchers eCash |
| **Savings** | Auth | Liste des objectifs d'épargne |
| Savings New | Auth | Créer un objectif (nom, emoji, cible, date) |
| Savings [id] | Auth | Détail, dépôt, retrait d'un objectif |
| Settings | Auth | Informations du compte |

---

## 🗺️ Feuille de route

- [ ] Déploiement backend Vercel (production)
- [ ] Build Expo EAS (APK de démo)
- [ ] Finalisation payout Lightning K-Pay (provider réel)
- [ ] Notifications push (paiement reçu)
- [ ] Tests d'intégration automatisés
- [ ] Vidéo démo + pitch deck

---

## 📜 Licence

MIT — voir [LICENSE](./LICENSE)
