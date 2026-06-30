# MaTrust — Services externes, APIs & Clés requises

> Ce fichier liste **tous les services** qu'on utilise dans le projet,
> ce qu'il faut récupérer sur chaque plateforme, et où ça va dans le code.
>
> ⚠️ **Règle d'or de sécurité :**
> - Variables préfixées `EXPO_PUBLIC_` → **publiques**, dans `.env`, visibles dans le bundle mobile
> - Variables **sans** `EXPO_PUBLIC_` → **secrètes**, uniquement dans les env vars Vercel (jamais dans `.env`, jamais dans git)
> - `DATABASE_URL` (Neon) ne doit **jamais** avoir le préfixe `EXPO_PUBLIC_` — elle contient le mot de passe de la base de données

---

## Résumé — Ce que tu dois me fournir

| Service | Ce qu'il faut | Statut |
|---|---|---|
| **Neon** | Connection string PostgreSQL | ⬜ À récupérer |
| **Clerk** | Publishable key + Secret key | ⬜ À récupérer |
| **Vercel** | Compte créé + URL de déploiement du backend | ⬜ À configurer |
| **LNbits** | URL de l'instance + Admin key | ⬜ À récupérer |
| **Flash Sandbox** | URL de l'API + clé API (si requise) | ⬜ À clarifier |
| **Cashu / Mint** | URL du mint (via LNbits) | ⬜ Dépend de LNbits |
| **Expo** | Compte Expo créé | ⬜ À créer si pas fait |
| **Domaine LNURL** | `matrust.app` ou autre domaine | ⬜ Optionnel MVP |

---

## 1. Neon ⭐ (base de données PostgreSQL)

### C'est quoi
Neon est une base de données **PostgreSQL serverless**. Elle remplace Supabase PostgreSQL. Avantages clés : plan gratuit très généreux (0,5 GB storage), **branchement par feature** (comme Git pour la DB), et connexion native avec Drizzle ORM.

### Où s'inscrire
👉 https://neon.tech → **Sign Up** → créer un projet (région `us-east-2` ou la plus proche)

### Ce que tu dois récupérer

Après création du projet → onglet **"Connection Details"** → copier la **Connection string** :

| Clé | Où la trouver | Où ça va |
|---|---|---|
| Connection string complète | Dashboard Neon → Connection Details → "Connection string" | Secrets Vercel → `DATABASE_URL` |

> Format de la connection string :
> ```
> postgresql://user:password@ep-xxx.region.aws.neon.tech/dbname?sslmode=require
> ```

### Ce qui va dans `.env`
```env
# ⛔ Rien — DATABASE_URL ne va JAMAIS dans .env (contient le mot de passe DB)
```

### Ce qui va dans les secrets serveur (Vercel env vars)
```
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/matrust?sslmode=require
```

---

## 2. Clerk ⭐ (authentification)

### C'est quoi
Clerk est un service d'**authentification clé en main**. Il remplace Supabase Auth. Il gère les comptes utilisateurs, les sessions JWT, et s'intègre nativement avec Expo via le SDK `@clerk/clerk-expo` v2. Plan gratuit : **10 000 MAUs**.

### Où s'inscrire
👉 https://clerk.com → **Start building for free** → créer une application (nom : `MaTrust`)

### Ce que tu dois récupérer

Dans le Dashboard Clerk → **API Keys** :

| Clé | Où la trouver | Où ça va |
|---|---|---|
| Publishable key | Dashboard → API Keys → "Publishable key" (`pk_test_...`) | `.env` → `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` |
| Secret key | Dashboard → API Keys → "Secret keys" → Show (`sk_test_...`) | Secrets Vercel → `CLERK_SECRET_KEY` |

> **Configuration recommandée pour le MVP hackathon :**
> - Activer **Email/Password** auth (User & Authentication → Email, Phone, Username → Email address)
> - **Désactiver la vérification email** pour le MVP (Email address → Verification → off)
>   _Cela évite d'avoir à configurer un serveur SMTP pendant le hackathon._

### Ce qui va dans `.env`
```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
```

### Ce qui va dans les secrets serveur (Vercel env vars)
```
CLERK_SECRET_KEY=sk_test_...
```

---

## 3. Hono.js sur Vercel ⭐ (backend API)

### C'est quoi
**Hono.js** est un framework web ultra-léger qui tourne sur les **Vercel Edge Functions**. Il remplace les Supabase Edge Functions. Le backend MaTrust sera dans le dossier `server/` du même repo. C'est lui qui fait le lien entre l'app mobile, Neon (via Drizzle), Clerk (vérification des JWT), et LNbits.

### Où s'inscrire
👉 https://vercel.com → **Sign Up** (gratuit, connecter avec GitHub recommandé)

### Ce que tu dois récupérer

| Élément | Où le trouver | Où ça va |
|---|---|---|
| URL de déploiement | Dashboard Vercel → projet backend → domaine assigné | `.env` → `EXPO_PUBLIC_API_URL` |

> Le backend sera déployé via :
> ```sh
> vercel --cwd server
> ```
> Vercel assigne automatiquement une URL de type `https://api-matrust-xxx.vercel.app`.
> Cette URL est ensuite mise dans `EXPO_PUBLIC_API_URL` côté mobile.

### Ce qui va dans `.env`
```env
EXPO_PUBLIC_API_URL=https://api.matrust.vercel.app
```

### Ce qui va dans les secrets serveur (Vercel env vars)
```
# (Toutes les variables secrètes des autres services — voir sections 1, 2, 4, 5)
```

> Les variables secrètes sont configurées dans Vercel → projet → **Settings → Environment Variables**.

---

## 4. LNbits ⭐ (wallets Bitcoin Lightning)

### C'est quoi
Le serveur qui gère les wallets Lightning Network. Chaque utilisateur MaTrust a un wallet LNbits. Chaque objectif d'épargne a son propre wallet LNbits isolé. On utilise l'instance publique `legend.lnbits.com` pour le hackathon.

### Où s'inscrire
👉 https://legend.lnbits.com → **"Create a new wallet"** → donner un nom (`MaTrust Admin`)

Aucun compte nécessaire. Le wallet est créé directement.

### Ce que tu dois récupérer

Sur legend.lnbits.com → ton wallet → **"API info"** :

| Clé | Où la trouver | Où ça va |
|---|---|---|
| Admin key | API info → Admin key | Secrets Vercel → `LNBITS_ADMIN_KEY` |
| URL de l'instance | `https://legend.lnbits.com` | `.env` → `EXPO_PUBLIC_LNBITS_URL` + Secrets Vercel → `LNBITS_URL` |

> ```
> Admin key   → Peut tout faire (créer wallets, envoyer, recevoir)
>               ⚠️ JAMAIS exposé côté mobile — uniquement dans Vercel env vars
>
> Invoice key → Lecture seule (solde, invoices)
>               Peut être utilisé côté mobile si besoin
> ```

### Ce qui va dans `.env`
```env
EXPO_PUBLIC_LNBITS_URL=https://legend.lnbits.com
```

### Ce qui va dans les secrets serveur (Vercel env vars)
```
LNBITS_ADMIN_KEY=xxxxxxxxxxxxx
LNBITS_URL=https://legend.lnbits.com
```

---

## 5. Flash Sandbox (taux XOF ↔ BTC)

### C'est quoi
Flash est une application Lightning Network très utilisée en Afrique. La **Flash Sandbox** est une API de test qui fournit le taux de change Bitcoin / Franc CFA (XOF) en temps réel. C'est le service utilisé pour convertir et afficher les montants en FCFA dans l'app.

### Où s'inscrire / documenter
👉 https://www.flashapp.me
👉 API Sandbox : https://api.flashapp.me/sandbox _(accès à confirmer)_

### Ce que tu dois récupérer

| Clé | Où la trouver | Où ça va |
|---|---|---|
| URL de l'API | Documentation Flash | `.env` → `EXPO_PUBLIC_FLASH_API_URL` |
| Clé API (si requise) | Portail développeur Flash | Secrets Vercel → `FLASH_API_KEY` |

> **Alternative si Flash API n'est pas accessible :**
>
> | Service | URL | Clé requise |
> |---|---|---|
> | CoinGecko (gratuit) | `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=xof` | ❌ Non |
> | Coinbase API | `https://api.coinbase.com/v2/prices/BTC-XOF/spot` | ❌ Non |

### Ce qui va dans `.env`
```env
EXPO_PUBLIC_FLASH_API_URL=https://api.flashapp.me/sandbox
```

### Ce qui va dans les secrets serveur (Vercel env vars)
```
FLASH_API_KEY=xxxx
```

---

## 6. Cashu — Mint eCash hors-ligne

### C'est quoi
Cashu est un protocole eCash (argent liquide numérique). Un **Mint** est un serveur qui émet les tokens Cashu. Pour MaTrust, on utilise le **Mint Cashu intégré à LNbits** (extension Cashu de LNbits). Le SDK utilisé est `@cashu/cashu-ts`.

### Comment l'activer
Sur legend.lnbits.com → ton wallet → **Extensions** → chercher **"Cashu"** → Enable

Ça te donne une URL de mint du type :
```
https://legend.lnbits.com/cashu/api/v1/<MINT_ID>
```

### Ce que tu dois récupérer

| Élément | Où le trouver | Où ça va |
|---|---|---|
| URL du Mint Cashu | LNbits → Extensions → Cashu → copier l'URL du mint | `.env` → `EXPO_PUBLIC_CASHU_MINT_URL` |

> Le protocole Cashu est ouvert — aucune clé API requise pour interagir avec un mint. La sécurité vient du protocole cryptographique lui-même.

### Ce qui va dans `.env`
```env
EXPO_PUBLIC_CASHU_MINT_URL=https://legend.lnbits.com/cashu/api/v1/xxxxxxxx
```

### Ce qui va dans les secrets serveur (Vercel env vars)
```
# Rien — Cashu Mint est public
```

---

## 7. Expo / EAS (build & déploiement)

### C'est quoi
- **Expo Go** : l'app sur ton téléphone pour tester pendant le développement (scan QR → app instantanée)
- **EAS Build** : build cloud d'Expo pour générer un APK/IPA sans avoir Android Studio / Xcode

### Où s'inscrire
👉 https://expo.dev → **Create account** (gratuit)

### Ce que tu dois récupérer

| Élément | Où le trouver | Usage |
|---|---|---|
| Compte Expo | expo.dev | Pour `expo login` en terminal |
| Expo Go (app) | App Store / Play Store | Pour tester l'app sur ton téléphone |

### Commandes à connaître
```sh
# Connexion
npx expo login

# Lancer l'app en dev (scan QR avec Expo Go)
npm start

# Build APK Android cloud (pour démo hackathon)
npx eas build --platform android --profile preview
```

### Ce qui va dans `.env`
```env
# Rien — Expo n'a pas besoin de clés dans .env
```

### Ce qui va dans les secrets serveur (Vercel env vars)
```
# Rien — Expo/EAS est indépendant du serveur
```

---

## 8. LNURL — Adresses Lightning lisibles (optionnel MVP)

### C'est quoi
LNURL permet d'avoir une adresse de paiement lisible comme `prenom@matrust.app` au lieu d'une longue invoice bolt11. C'est comme une adresse email pour recevoir des Bitcoin.

### Ce que ça nécessite
- Un **nom de domaine** : `matrust.app` (ou autre)
- Un **endpoint HTTPS** à `.well-known/lnurlp/<username>` sur ce domaine
- Ce endpoint est servi par le backend **Hono.js sur Vercel** (route `GET /.well-known/lnurlp/:username`)

### Ce que tu dois avoir

| Élément | Requis | Note |
|---|---|---|
| Nom de domaine | ✅ Pour la prod | Peut être un sous-domaine gratuit en dev |
| Hébergement HTTPS | ✅ Déjà couvert | Le backend Hono sur Vercel sert le `.well-known` |

> Pour le hackathon, LNURL n'est pas bloquant. On peut fonctionner avec les invoices bolt11 directement.

### Ce qui va dans `.env`
```env
# Rien — LNURL dépend du domaine, pas de variable d'env mobile
```

### Ce qui va dans les secrets serveur (Vercel env vars)
```
# Rien de spécifique — le domaine est configuré dans Vercel dashboard
```

---

## 9. Récapitulatif complet

### Mobile app — fichier `.env`

```env
# ─── CLERK (auth) ─────────────────────────────────────────────────────────────
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...

# ─── BACKEND API (Hono sur Vercel) ────────────────────────────────────────────
EXPO_PUBLIC_API_URL=https://api.matrust.vercel.app

# ─── LNBITS ───────────────────────────────────────────────────────────────────
EXPO_PUBLIC_LNBITS_URL=https://legend.lnbits.com

# ─── CASHU ────────────────────────────────────────────────────────────────────
EXPO_PUBLIC_CASHU_MINT_URL=https://legend.lnbits.com/cashu/api/v1/xxxxxxxx

# ─── FLASH (taux XOF/BTC) ─────────────────────────────────────────────────────
EXPO_PUBLIC_FLASH_API_URL=https://api.flashapp.me/sandbox
```

### Serveur — Vercel Environment Variables (jamais dans git)

```
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/matrust?sslmode=require
CLERK_SECRET_KEY=sk_test_...
LNBITS_ADMIN_KEY=xxxxxxxxxxxxx
LNBITS_URL=https://legend.lnbits.com
FLASH_API_KEY=xxxx
```

---

## 10. Ordre de configuration recommandé

```
Étape 1 — Neon
  ✅ Créer le projet sur neon.tech
  ✅ Copier la Connection string → à mettre dans Vercel env vars

Étape 2 — Clerk
  ✅ Créer l'application sur clerk.com
  ✅ Récupérer Publishable key → .env
  ✅ Récupérer Secret key → Vercel env vars
  ✅ Activer Email/Password, désactiver vérification email

Étape 3 — LNbits + Cashu
  ✅ Créer le wallet "MaTrust Admin" sur legend.lnbits.com
  ✅ Récupérer Admin key → Vercel env vars
  ✅ Activer l'extension Cashu → récupérer l'URL du mint → .env

Étape 4 — .env
  ✅ Copier .env.example → .env
  ✅ Remplir EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY
  ✅ Remplir EXPO_PUBLIC_LNBITS_URL et EXPO_PUBLIC_CASHU_MINT_URL
  ✅ Remplir EXPO_PUBLIC_FLASH_API_URL

Étape 5 — Vercel (backend)
  ✅ Créer le projet Vercel (connecter le repo GitHub)
  ✅ Configurer toutes les env vars secrètes dans Settings → Environment Variables
  ✅ Déployer : vercel --cwd server
  ✅ Copier l'URL du déploiement → EXPO_PUBLIC_API_URL dans .env

Étape 6 — Tester
  ✅ npm start → scanner le QR avec Expo Go
  ✅ Vérifier que l'app se lance et redirige vers login Clerk
  ✅ Vérifier que le backend répond sur EXPO_PUBLIC_API_URL/health
```

---

## 11. Questions en attente de ta part

| # | Question | Impact |
|---|---|---|
| 1 | **Flatbot** — c'est quel service exactement ? Un bot Telegram ? Un autre nom pour Flash ? Autre chose ? | Moyen |
| 2 | Tu as déjà un compte **Neon** ? | Haut |
| 3 | Tu as déjà un compte **Clerk** ? | Haut |
| 4 | Tu as accès à l'API **Flash Sandbox** ? | Moyen |
| 5 | Tu as un **nom de domaine** pour LNURL (`matrust.app` ou autre) ? | Faible (pas bloquant pour le MVP) |

---

*Mis à jour : 2026-06-30 — Stack : Neon + Clerk + Hono/Vercel + Drizzle ORM*
