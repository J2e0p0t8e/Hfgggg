# MaTrust — Documentation Complète du Projet
> **Bitcoin Lightning Wallet** · Épargne programmée · Mobile Money · eCash hors-ligne
> Application mobile iOS & Android pour l'Afrique de l'Ouest

---

## Table des matières

1. [Pitch — Présentation jury](#1-pitch--présentation-jury)
2. [Problèmes résolus](#2-problèmes-résolus)
3. [Fonctionnalités complètes](#3-fonctionnalités-complètes)
4. [Parcours utilisateur de bout en bout](#4-parcours-utilisateur-de-bout-en-bout)
5. [Architecture globale](#5-architecture-globale)
6. [Stack technique](#6-stack-technique)
7. [Services externes et pourquoi on les a choisis](#7-services-externes-et-pourquoi-on-les-a-choisis)
8. [Structure des écrans](#8-structure-des-écrans)
9. [Modèle de données](#9-modèle-de-données)
10. [API Backend — routes complètes](#10-api-backend--routes-complètes)
11. [Sécurité](#11-sécurité)
12. [Déploiement & infrastructure](#12-déploiement--infrastructure)
13. [Variables d'environnement](#13-variables-denvironnement)

---

## 1. Pitch — Présentation jury

### En une phrase
> **MaTrust est un wallet Bitcoin Lightning mobile qui permet à n'importe qui en Afrique de l'Ouest d'envoyer de l'argent en une seconde, d'épargner en Bitcoin avec une discipline de fer, et de recevoir des paiements même sans connexion internet.**

### Le problème
En Afrique de l'Ouest, 60 % de la population est non bancarisée ou sous-bancarisée. Les transferts d'argent coûtent en moyenne **7 à 10 % de frais** (Western Union, MoMo). L'épargne en FCFA perd de la valeur chaque année face à l'inflation. Les zones rurales n'ont pas de connexion internet fiable.

### Notre réponse
MaTrust repose sur trois piliers :

| Pilier | Ce que ça fait | Comment |
|--------|----------------|---------|
| **Lightning Network** | Transferts en 1 seconde, frais < 1 sat | LNbits + wallets par utilisateur |
| **Épargne verrouillée** | Fonds inaccessibles jusqu'à la date choisie | Wallet LNbits isolé + verrou backend |
| **eCash hors-ligne** | Envoyer de l'argent sans internet | Cashu (tokens Ecash transmissibles par SMS/QR) |

### Pourquoi Bitcoin ?
- **Réserve de valeur** — protection contre la dépréciation du FCFA
- **Sans frontières** — pas de compte bancaire nécessaire
- **Lightning** — instantané et quasi-gratuit, contrairement aux virements bancaires
- **Cashu eCash** — transmissible hors-ligne comme des billets de banque numériques

### Ce qui nous différencie
1. **Épargne forcée programmée** — mécanisme unique : le verrou temporel est géré côté serveur, impossible à contourner depuis le mobile
2. **Bridge XOF ↔ Bitcoin** — dépôt en FCFA via K-Pay, retrait en XOF via IziChangePay
3. **Hors-ligne d'abord** — les vouchers Cashu fonctionnent même en zone blanche
4. **Adresse Lightning personnelle** — chaque utilisateur a une adresse `prenom@matrust.app`

---

## 2. Problèmes résolus

| Problème du marché | Solution MaTrust | Technologie |
|---|---|---|
| Transferts chers (7–10 % de frais) | Frais Lightning < 1 sat | Bitcoin Lightning Network |
| Transferts lents (1–3 jours) | Règlement en < 1 seconde | LNbits + Hono backend |
| Épargne impossible (argent trop accessible) | Fonds verrouillés jusqu'à une date | Wallet LNbits isolé + verrou backend 403 |
| Dépréciation de l'épargne en FCFA | Épargne en Bitcoin (sats) | Conversion temps réel CoinGecko |
| Internet instable / zones rurales | Vouchers eCash transmissibles hors-ligne | Cashu (`@cashu/cashu-ts`) |
| Pas de compte bancaire requis | Inscription en 2 minutes avec email | Clerk Auth + LNbits auto-provisioning |
| Conversion XOF → Bitcoin complexe | Paiement MoMo → sats automatique | K-Pay checkout + webhook |
| Conversion Bitcoin → XOF complexe | Retrait direct vers MoMo | IziChangePay API |

---

## 3. Fonctionnalités complètes

### 3.1 Onboarding & Authentification

- **Écran d'accueil** — 3 slides animés présentant Lightning, l'épargne et le hors-ligne
- **Inscription** — nom, email, téléphone, mot de passe
  - Vérification email par **code OTP** (6 chiffres envoyé par Clerk)
  - Création automatique d'un **wallet Bitcoin Lightning** (LNbits) à la validation du code
  - Adresse Lightning personnelle attribuée automatiquement (`prenom@matrust.app`)
- **Connexion** — email + mot de passe, session JWT stockée dans Expo SecureStore
- **Déconnexion** — avec confirmation dans les paramètres

### 3.2 Dashboard — Wallet Principal

- **Solde en sats** avec animation shimmer
- **Équivalent en FCFA** (conversion temps réel via CoinGecko)
- **Adresse Lightning** affichée sous le solde (`prenom@matrust.app`)
- **Boutons rapides** — Envoyer / Recevoir depuis la carte de solde
- **Raccourcis** vers les 4 modules (Épargne, MoMo, Cashu, Lightning)
- **Historique des transactions** — 5 dernières, avec icône colorée par type (envoi/réception/épargne)
- **Pull-to-refresh** pour actualiser solde et transactions

### 3.3 Transferts Lightning

**3 onglets dans un seul écran :**

#### Onglet "Bolt11" — Payer une invoice
- Saisie ou collage d'une invoice `lnbc...`
- Scanner QR code (caméra) — détection automatique bolt11
- Paiement via backend → LNbits → Lightning Network

#### Onglet "Adresse" — LNURL-pay
- Saisie d'une adresse Lightning (`fatou@matrust.app`, `satoshi@getalby.com`...)
- Ou scan d'un QR LNURL
- Montant en sats avec conversion FCFA en temps réel
- Message facultatif
- Résolution LNURL automatique côté serveur (pas besoin de décoder côté mobile)

#### Onglet "Recevoir"
- **Adresse Lightning personnelle** — copiable en un tap
- **Générer une invoice** — montant + mémo → QR code bolt11 affiché
- Copie de l'invoice en un tap
- Indicateur "En attente de paiement"

### 3.4 Épargne Programmée (SatVault)

**Concept :** Chaque objectif = 1 wallet LNbits isolé. Les fonds sont physiquement séparés du wallet principal et inaccessibles jusqu'à la date choisie.

#### Créer un objectif (3 étapes guidées)
1. **Nom** — nom libre + sélection d'une catégorie icône (Voyage, Mobile, Maison, Épargne, Sécurité, Lightning)
2. **Montant cible** — en sats, avec équivalent FCFA affiché en temps réel
3. **Date de déblocage** — format AAAA-MM-JJ, doit être dans le futur

#### Dashboard épargne
- Résumé total épargné (sats + FCFA) — carte sombre animée
- Liste de tous les coffres avec `VaultCard` :
  - Barre de progression animée (% atteint)
  - Statut coloré (En cours / Débloqué / Atteint)
  - Jours restants avant déblocage
- Bouton "Nouveau coffre" (CTA dashed en bas)

#### Détail d'un coffre
- `VaultCard` complète en haut
- Stats (épargné / objectif / restant)
- Carte de statut avec icône verrouillé/déverrouillé
- **Déposer des sats** — champ montant + bouton OK → transfert wallet principal → wallet épargne
- **Retirer les sats** — actif seulement si la date est atteinte, sinon désactivé

**Mécanisme de verrou :** La route `POST /api/savings/:id/unlock` vérifie `lockedUntil <= new Date()`. Si la date n'est pas atteinte → **403 Forbidden**. Cette vérification est côté serveur, impossible à contourner depuis l'app.

### 3.5 Mobile Money — K-Pay & IziChangePay

**2 modes dans un seul écran :**

#### Mode "Acheter des sats" (XOF → Bitcoin)
- Sélection rapide parmi 4 montants (1 000 / 2 500 / 5 000 / 10 000 FCFA)
- Saisie d'un montant libre
- Équivalent en sats affiché en temps réel
- Clic → serveur crée un lien de paiement K-Pay dynamique → l'app ouvre le checkout dans le navigateur
- Après paiement → K-Pay envoie un webhook → serveur vérifie la signature HMAC → convertit XOF en sats via CoinGecko → crédite le wallet LNbits de l'utilisateur automatiquement
- Déduplication des webhooks (vérification par référence en base)

#### Mode "Retirer en XOF" (Bitcoin → MoMo)
- Sélection de l'opérateur : Wave, Orange Money, MTN MoMo, Moov Money
- Saisie du montant en sats + numéro de téléphone
- Équivalent XOF affiché
- Confirmation avec récapitulatif avant envoi
- Via IziChangePay : invoice Lightning générée → payée depuis le wallet user → MoMo envoyé au numéro

### 3.6 Cashu — eCash Hors-ligne

**Concept :** Les vouchers Cashu sont des tokens Bitcoin qui peuvent être transmis sans internet (SMS, WhatsApp, QR code papier). Le destinataire les échange en sats quand il retrouve une connexion.

#### Générer un voucher
1. Saisie du montant en sats
2. Le serveur crée une invoice Lightning sur le mint Cashu
3. L'invoice est payée depuis le wallet LNbits de l'utilisateur
4. Le mint frappe les tokens (proofs Cashu)
5. Le token est encodé et affiché en **QR code** + texte copiable

#### Racheter un voucher
1. Saisie (coller) ou scan QR du token `cashuA...`
2. Décodage du token (mint URL + proofs)
3. Création d'une invoice de réception sur le wallet LNbits de l'utilisateur
4. Le mint brûle les proofs et paie l'invoice
5. Sats crédités sur le wallet principal

#### Scanner QR
- Caméra intégrée dans les deux modules (Transfer et Cashu)
- Détection automatique du type de QR (bolt11 / LNURL / Cashu token)
- Redirection automatique vers l'onglet approprié

### 3.7 Paramètres

- **Profil** — nom, email, adresse Lightning
- **Sécurité** — (biométrie, PIN — prévu)
- **Notifications** — (alertes transactions — prévu)
- **Devise** — XOF (FCFA)
- **Réseau** — Lightning Mainnet (LNbits)
- **Déconnexion** — avec confirmation

---

## 4. Parcours utilisateur de bout en bout

### 4.1 Inscription

```
1. L'utilisateur ouvre l'app → écran d'onboarding (3 slides)
2. Tap "Créer mon compte"
3. Formulaire : nom + email + téléphone + mot de passe
4. Clerk envoie un code OTP par email
5. L'utilisateur saisit le code à 6 chiffres
6. Clerk valide → session JWT créée
7. L'app appelle POST /api/users avec { clerkId, email, name, phone }
8. Le serveur appelle LNbits → crée un wallet principal
9. La vault_key (invoice key) est stockée dans Neon (jamais côté client)
10. L'utilisateur arrive sur le Dashboard avec son wallet prêt
```

### 4.2 Connexion

```
1. Email + mot de passe → Clerk vérifie
2. JWT retourné → stocké dans Expo SecureStore via tokenCache
3. useAppAuth() branche le JWT sur les headers Axios (Bearer)
4. fetchAppUser() charge le profil depuis GET /api/users/me
5. fetchBalance() charge le solde depuis GET /api/wallet/balance
6. Dashboard affiché avec les vraies données
```

### 4.3 Envoyer des sats (bolt11)

```
1. Onglet Transfer → Bolt11
2. Coller l'invoice ou scanner le QR
3. Tap "Envoyer"
4. POST /api/wallet/pay { bolt11 }
5. Serveur récupère la vault_key LNbits de l'utilisateur (depuis Neon)
6. Appel LNbits API → paiement effectué
7. Transaction enregistrée dans Neon
8. fetchBalance() → solde mis à jour
```

### 4.4 Recevoir des sats

```
1. Onglet Transfer → Recevoir
2. Montant + mémo → Tap "Générer l'invoice"
3. POST /api/wallet/invoice { amountSats, memo }
4. LNbits génère une invoice bolt11
5. QR code affiché → l'expéditeur scanne et paie
6. Sats reçus directement dans le wallet LNbits
```

### 4.5 Créer un objectif d'épargne

```
1. Écran Épargne → "Nouveau coffre"
2. Étape 1 : Choisir un nom et une icône
3. Étape 2 : Montant cible en sats (ex: 500 000 sats ≈ 250 000 FCFA)
4. Étape 3 : Date de déblocage (ex: 2027-01-01)
5. POST /api/savings → serveur crée un wallet LNbits secondaire
6. Coffre visible dans la liste avec barre de progression à 0%
```

### 4.6 Déposer dans un coffre

```
1. Tap sur le coffre → Détail
2. Champ montant → Tap "OK"
3. POST /api/savings/:id/deposit { amountSats }
4. Serveur transfère wallet_principal → wallet_épargne (via invoice interne LNbits)
5. currentAmountSats mis à jour dans Neon
6. Barre de progression mise à jour
```

### 4.7 Acheter des sats avec du FCFA (K-Pay)

**Lien de paiement statique :** `https://kpay.site/pay/link/sat-payment-8428c8`
> Ce lien est utilisé comme fallback automatique si les clés API K-Pay ne sont pas encore configurées côté serveur. Il est toujours accessible depuis le bouton **"Lien de paiement fixe"** dans l'onglet MoMo.

```
1. Onglet MoMo → "Acheter des sats"
2. Sélectionner 5 000 FCFA
3. Tap "Payer avec K-PAY"
4. GET /api/kpay/checkout?amountXof=5000
   → Si KPAY_API_KEY non configurée : retourne directement le lien statique
   → Sinon : Serveur appelle K-Pay API → obtient une checkoutUrl dynamique
5. L'app ouvre le navigateur sur la page K-Pay (dynamique ou statique)
6. L'utilisateur paie en MoMo (Wave, Orange, MTN...)
7. K-Pay envoie POST /api/webhooks/deposits
8. Serveur vérifie la signature HMAC avec KPAY_WEBHOOK_SECRET
9. Serveur appelle CoinGecko → calcule les sats (5000 XOF / taux)
10. internalTransfer(trésor → wallet_user)
11. Transaction enregistrée dans Neon avec memo "KPAY:ref"
12. Sats visibles dans le Dashboard
```

### 4.8 Retirer des sats vers MoMo (IziChangePay)

```
1. Onglet MoMo → "Retirer en XOF"
2. Opérateur : Wave | Orange | MTN | Moov
3. Montant en sats + numéro de téléphone
4. Confirmation → POST /api/payments/withdraw
5. Serveur appelle IziChangePay → obtient une invoice bolt11
6. Serveur paie l'invoice depuis le wallet LNbits de l'user
7. IziChangePay envoie le MoMo au numéro indiqué
```

### 4.9 Envoyer un voucher hors-ligne (Cashu)

```
1. Onglet Cashu → "Générer un voucher"
2. Montant en sats → Tap "Créer le voucher"
3. Serveur Cashu (mint minibits.cash) crée une invoice
4. L'invoice est payée depuis le wallet LNbits de l'user
5. Mint frappe les proofs Cashu
6. Token encodé → QR code + texte affiché
7. L'utilisateur partage le QR (screenshot, WhatsApp, SMS)
8. ← Destinataire hors-ligne peut conserver le token
9. Quand il est en ligne → colle le token dans "Racheter"
10. Sats crédités sur son wallet
```

---

## 5. Architecture globale

```
┌───────────────────────────────────────────────────────────┐
│                    APP MOBILE                              │
│         React Native 0.81.5 + Expo SDK 54                  │
│           iOS & Android · Expo Router v6                   │
│                                                            │
│  Zustand (state)  ·  TanStack Query (cache)                │
│  Axios (HTTP)     ·  Expo SecureStore (JWT)                │
└────────────────────────┬──────────────────────────────────┘
                         │ HTTPS · Bearer JWT (Clerk)
┌────────────────────────▼──────────────────────────────────┐
│                   BACKEND API                              │
│              Hono (TypeScript) sur Vercel                  │
│                                                            │
│  Clerk Middleware (JWT verify)                             │
│  Drizzle ORM ──► Neon PostgreSQL (serverless)              │
│                                                            │
│  /api/users      /api/wallet     /api/savings              │
│  /api/exchange   /api/payments   /api/kpay                 │
│  /api/webhooks                                             │
└──────┬─────────────┬───────────────┬──────────────────────┘
       │             │               │
┌──────▼──────┐ ┌────▼──────┐ ┌─────▼─────────────────────┐
│   LNbits    │ │CoinGecko  │ │  K-Pay · IziChangePay      │
│  Lightning  │ │BTC/XOF    │ │  Mobile Money              │
│  Wallets    │ │Rate API   │ │  XOF ↔ sats                │
└─────────────┘ └───────────┘ └────────────────────────────┘
                                    │
                              ┌─────▼──────────┐
                              │  Cashu Mint    │
                              │ minibits.cash  │
                              │  eCash tokens  │
                              └────────────────┘
```

**Principe clé :** Les clés API LNbits (vault_key) ne transitent **jamais** par le client mobile. Elles vivent uniquement dans Neon et sont utilisées côté serveur.

---

## 6. Stack technique

### 6.1 Application Mobile

| Rôle | Technologie | Version | Pourquoi |
|------|-------------|---------|----------|
| Framework | **React Native** | 0.81.5 | Cross-platform iOS & Android natif |
| Outillage | **Expo SDK 54** | ~54.0.0 | Build, OTA updates, accès APIs natives |
| Langage | **TypeScript** | 5.9.x | Sécurité des types, maintenabilité |
| Navigation | **Expo Router v6** | ~6.0.24 | File-based routing, deep linking |
| État global | **Zustand v5** | ^5.0.14 | Léger, sans boilerplate |
| Requêtes & cache | **TanStack Query v5** | ^5.101.2 | Cache intelligent, refetch auto |
| Client HTTP | **Axios** | ^1.18.1 | Intercepteurs JWT, gestion erreurs |
| Animations | **React Native Reanimated v4** | ~4.1.1 | Animations 60fps sur thread natif |
| Icônes | **react-native-svg** | ^15.8.0 | SVG custom, zéro emojis |
| QR Code | **react-native-qrcode-svg** | ^6.3.14 | Génération QR (invoices + vouchers) |
| Caméra/Scanner | **expo-camera** | ~17.0.10 | Scan QR bolt11, LNURL, Cashu |
| Stockage sécurisé | **expo-secure-store** | ~15.0.8 | Token JWT Clerk chiffré |
| Stockage local | **AsyncStorage** | 2.2.0 | Cache offline |
| Biométrie | **expo-local-authentication** | ~17.0.8 | Face ID / empreinte |
| Notifications | **expo-notifications** | ~0.32.17 | Alertes paiements reçus |
| Retour haptique | **expo-haptics** | ~15.0.8 | Feedback sur boutons |

### 6.2 Backend

| Rôle | Technologie | Version | Pourquoi |
|------|-------------|---------|----------|
| Framework API | **Hono** | ^4.6.0 | Ultra-léger, idéal Vercel serverless |
| Hébergement | **Vercel** | — | Serverless, déploiement en 1 push |
| Base de données | **Neon** (PostgreSQL serverless) | — | Serverless, cold start < 100ms |
| ORM | **Drizzle ORM** | ^0.45.2 | Type-safe, migrations simples |
| Auth JWT | **Clerk** (`@hono/clerk-auth`) | ^2.0.0 | Vérification JWT automatique |
| Runtime | **Node.js** (Vercel Functions) | — | Compatible Hono Web API |

### 6.3 eCash (Cashu)

| Package | Version | Rôle |
|---------|---------|------|
| `@cashu/cashu-ts` | ^4.6.0 | SDK Cashu v4 — mint/melt/encode/decode tokens |

---

## 7. Services externes et pourquoi on les a choisis

### 7.1 LNbits — Wallets Lightning

**URL :** `https://culturedlollies2.lnbits.com`

**Pourquoi LNbits ?**
- Gratuit et open source
- API REST simple pour créer des wallets, générer des invoices, payer
- Extension User Manager → créer un wallet par utilisateur en 1 appel API
- Transferts internes entre wallets sans frais Lightning (via invoice interne)
- Supporte LNURL-pay nativement

**Comment on l'utilise :**
```
Inscription user → POST /usermanager/api/v1/users → wallet créé
Réception       → POST /api/v1/payments (out:false) → invoice bolt11
Envoi           → POST /api/v1/payments (out:true)  → paiement bolt11
Transfert épargne → invoice interne wallet A → wallet B
```

**Architecture wallet :**
```
Utilisateur Fatou
  ├── Wallet Principal (lnbitsVaultKey stockée dans Neon)
  │     ├── Reçoit les sats (dépôts K-Pay, paiements Lightning)
  │     └── Paie les factures (envois, dépôts épargne)
  ├── Wallet Épargne "Voyage" (lnbitsVaultKey isolée dans Neon/savings)
  ├── Wallet Épargne "Maison" (idem)
  └── ...
```

**Sécurité :** Les `vault_key` LNbits ne sont **jamais** envoyées au client mobile. Elles vivent dans Neon et sont utilisées uniquement par le serveur Hono.

---

### 7.2 Clerk — Authentification

**Pourquoi Clerk ?**
- OTP email out-of-the-box (vérification en 2 étapes)
- SDK Expo natif (`@clerk/clerk-expo`)
- JWT signé vérifié côté serveur via `@hono/clerk-auth`
- `tokenCache` dans Expo SecureStore → token chiffré sur l'appareil
- Free tier généreux pour un hackathon

**Flux :**
```
Mobile → Clerk (signUp + OTP) → JWT → stocké SecureStore
→ axios intercepteur → Bearer JWT dans chaque requête
→ middleware Hono → @hono/clerk-auth vérifie le JWT
→ getAuth(c).userId → clé pour accéder aux données Neon
```

---

### 7.3 Neon — Base de données PostgreSQL

**Pourquoi Neon ?**
- PostgreSQL serverless — scale to zero entre les requêtes
- Parfaitement compatible avec Vercel serverless functions
- Driver `@neondatabase/serverless` optimisé pour les environnements sans connexion persistante
- Free tier suffisant pour le hackathon

**Ce qu'on stocke :**
- Profils utilisateurs + vault_key LNbits
- Objectifs d'épargne + wallet épargne LNbits
- Historique des transactions (type, montant, statut)

---

### 7.4 CoinGecko — Taux de change BTC/XOF

**Pourquoi CoinGecko ?**
- API publique gratuite, sans clé pour les appels basiques
- Taux BTC/XOF disponible directement
- Cache 60 secondes côté serveur pour limiter les appels

**Endpoint utilisé :**
```
GET https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=xof
→ { bitcoin: { xof: 55_000_000 } }
→ 1 sat = 55_000_000 / 100_000_000 = 0.55 XOF
```

---

### 7.5 K-Pay — Dépôt XOF → sats (Mobile Money)

**Pourquoi K-Pay ?**
- Passerelle de paiement Mobile Money africaine (Wave, Orange Money, MTN, Moov)
- API REST simple : `POST /api/v1/payments/init` → checkout URL
- Webhook avec signature HMAC-SHA256 pour la sécurité
- Couverture Afrique de l'Ouest (Côte d'Ivoire, Sénégal, Mali, Burkina...)

**Flux :**
```
App → GET /api/kpay/checkout?amountXof=5000
→ Serveur POST https://admin.kpay.site/api/v1/payments/init
  { amount, currency: "XAF", externalId: "kpay-userId-timestamp", webhookUrl }
→ K-Pay retourne { checkoutUrl }
→ App ouvre le navigateur sur checkoutUrl
→ Utilisateur paie en MoMo
→ K-Pay POST webhook → /api/webhooks/deposits
→ Serveur vérifie HMAC → crédite sats → enregistre transaction
```

---

### 7.6 IziChangePay — Retrait sats → XOF (Mobile Money)

**Pourquoi IziChangePay ?**
- Service de conversion Bitcoin Lightning → Mobile Money
- Invoice Lightning générée par IziChangePay → payée depuis le wallet LNbits → MoMo envoyé automatiquement
- Couverture multi-opérateurs

**Flux :**
```
App → POST /api/payments/withdraw { amountSats, phone, provider }
→ Serveur POST https://api.izichangepay.com/v1/withdraw
  { amount_sats, phone, operator }
→ IziChangePay retourne { bolt11, amount_xof }
→ Serveur paie le bolt11 depuis le wallet LNbits de l'user
→ IziChangePay envoie le MoMo au numéro
→ Transaction enregistrée dans Neon
```

---

### 7.7 Cashu / Minibits — eCash hors-ligne

**Pourquoi Cashu ?**
- Standard eCash sur Lightning — open source, sans KYC
- Tokens transmissibles hors-ligne (SMS, QR, copier-coller)
- Mint public `mint.minibits.cash` — gratuit, fiable

**Package :** `@cashu/cashu-ts` v4
- `mint.createMintQuoteBolt11()` — demande une invoice pour frapper des tokens
- `wallet.ops.mintBolt11(amount, quote).run()` — frappe les tokens (proofs)
- `mint.createMeltQuoteBolt11()` — prépare le rachat
- `wallet.ops.meltBolt11(quote, proofs).run()` — brûle les proofs + paie
- `getEncodedToken()` / `getDecodedToken()` — sérialisation des tokens

---

## 8. Structure des écrans

```
src/app/
├── index.tsx                    ← Onboarding (3 slides SVG animés)
│
├── (auth)/
│   ├── _layout.tsx              ← Layout groupe auth
│   ├── login.tsx                ← Email + mot de passe (Clerk)
│   └── register.tsx             ← Inscription multi-étapes + OTP email
│
├── (tabs)/
│   ├── _layout.tsx              ← Tab bar (spring animation, SVG icons)
│   ├── dashboard.tsx            ← Solde + raccourcis + historique
│   ├── transfer.tsx             ← Bolt11 / LNURL-pay / Recevoir
│   ├── momo.tsx                 ← K-Pay (dépôt) + IziChangePay (retrait)
│   ├── savings.tsx              ← Liste des coffres d'épargne
│   ├── cashu.tsx                ← Générer / Racheter vouchers eCash
│   └── settings.tsx             ← Profil + déconnexion + préférences
│
└── savings/
    ├── new.tsx                  ← Créer un coffre (3 étapes)
    └── [id].tsx                 ← Détail coffre (stats, dépôt, retrait)
```

### Composants partagés (`src/components/`)

| Composant | Rôle |
|-----------|------|
| `Button.tsx` | Bouton animé (spring scale press/out), 5 variantes |
| `Input.tsx` | Champ avec animation border focus, icônes gauche/droite |
| `Badge.tsx` | Label coloré (success/error/gold/brand...) avec dot indicator |
| `VaultCard.tsx` | Carte coffre avec barre de progression animée |
| `ScreenHeader.tsx` | Header avec logo SVG, bouton retour optionnel |
| `StepIndicator.tsx` | Indicateur d'étapes (inscription, création coffre) |
| `Icons.tsx` | 25+ composants SVG (zéro emoji dans l'UI) |

---

## 9. Modèle de données

### Table `users`
```
id               TEXT PK       ← Clerk user ID (user_2abc...)
email            TEXT UNIQUE
name             TEXT
phone            TEXT
lnbitsWalletId   TEXT          ← ID wallet principal LNbits
lnbitsVaultKey   TEXT          ← Invoice key (JAMAIS envoyé au client)
lnurlAddress     TEXT          ← prenom@matrust.app
createdAt        TIMESTAMP
```

### Table `savings`
```
id                UUID PK
userId            TEXT FK → users
name              TEXT
emoji             TEXT          ← catégorie (travel/home/savings...)
targetAmountSats  INT
currentAmountSats INT DEFAULT 0
lockedUntil       TIMESTAMP     ← Verrou temporel
lnbitsWalletId    TEXT          ← Wallet épargne isolé
lnbitsVaultKey    TEXT          ← Invoice key wallet épargne
status            TEXT          ← ACTIVE | UNLOCKED | COMPLETED
createdAt         TIMESTAMP
```

### Table `transactions`
```
id          UUID PK
userId      TEXT FK → users
type        TEXT    ← SEND | RECEIVE | DEPOSIT_SAVING | CASHU_OUT | CASHU_IN
amountSats  INT
memo        TEXT
bolt11      TEXT
status      TEXT    ← PENDING | COMPLETED | FAILED
createdAt   TIMESTAMP
```

---

## 10. API Backend — routes complètes

**Base URL :** `https://matrust.vercel.app`
**Auth :** `Authorization: Bearer <clerk_jwt>` sur toutes les routes sauf `POST /api/users` et `GET /health`

### Users
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| `POST` | `/api/users` | Non | Créer user + wallet LNbits (après signup Clerk) |
| `GET` | `/api/users/me` | Oui | Profil complet de l'user connecté |

### Wallet
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| `GET` | `/api/wallet/balance` | Oui | Solde en sats (depuis LNbits) |
| `GET` | `/api/wallet/transactions` | Oui | Historique des paiements Lightning |
| `POST` | `/api/wallet/invoice` | Oui | Créer une invoice — `{ amountSats, memo }` |
| `POST` | `/api/wallet/pay` | Oui | Payer une invoice bolt11 — `{ bolt11 }` |
| `POST` | `/api/wallet/lnurl-pay` | Oui | Payer via adresse Lightning — `{ address, amountSats, comment? }` |

### Épargne
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| `GET` | `/api/savings` | Oui | Liste des coffres de l'user |
| `POST` | `/api/savings` | Oui | Créer un coffre + wallet LNbits isolé |
| `POST` | `/api/savings/:id/deposit` | Oui | Déposer sats vers un coffre |
| `POST` | `/api/savings/:id/unlock` | Oui | Retirer (403 si date non atteinte) |

### Paiements Mobile Money
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| `GET` | `/api/payments/providers` | Oui | Liste des opérateurs MoMo disponibles |
| `POST` | `/api/payments/withdraw` | Oui | Retrait sats → XOF via IziChangePay |

### K-Pay & Webhooks
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| `GET` | `/api/kpay/checkout` | Oui | Créer un checkout K-Pay dynamique |
| `GET` | `/api/kpay/success` | Non | Page retour après paiement K-Pay |
| `POST` | `/api/webhooks/deposits` | Non (HMAC) | Webhook dépôt K-Pay → crédite sats |
| `POST` | `/api/webhooks/payouts` | Non (HMAC) | Webhook payout K-Pay (ignoré) |
| `POST` | `/api/webhooks/refunds` | Non (HMAC) | Webhook remboursement K-Pay (ignoré) |

### Exchange
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| `GET` | `/api/exchange/rate` | Non | Taux BTC/XOF + sat/XOF (cache 60s) |

### Santé
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| `GET` | `/health` | Non | Vérification que le serveur tourne |

---

## 11. Sécurité

| Point | Implémentation |
|-------|----------------|
| **Authentification** | JWT Clerk vérifié à chaque requête via `@hono/clerk-auth` |
| **Clés LNbits** | Stockées dans Neon, jamais exposées au client mobile |
| **Webhooks K-Pay** | Signature HMAC-SHA256 vérifiée avec `KPAY_WEBHOOK_SECRET` |
| **Verrou épargne** | Vérifié côté serveur (`lockedUntil <= new Date()`), 403 si pas atteint |
| **Déduplication webhook** | Vérification par `memo = KPAY:reference` avant tout crédit |
| **Token JWT Expo** | Stocké dans Expo SecureStore (chiffré, pas accessible par d'autres apps) |
| **HTTPS** | Toutes les communications chiffrées (Vercel + Neon + LNbits) |
| **CORS** | Configuré côté Hono, whitelist des méthodes et headers |

---

## 12. Déploiement & infrastructure

| Composant | Plateforme | Tier | Coût |
|-----------|------------|------|------|
| App mobile (démo jury) | **Expo Go** — scan QR | Gratuit | 0 € |
| App mobile (APK final) | **EAS Build** | Free tier | 0 € |
| Backend API (Hono) | **Vercel** serverless | Hobby | 0 € |
| Base de données | **Neon** PostgreSQL serverless | Free tier | 0 € |
| Authentification | **Clerk** | Free tier (10k MAU) | 0 € |
| Wallets Lightning | **LNbits** instance propre | Auto-hébergé | 0 € |
| Taux de change | **CoinGecko** API publique | Sans clé | 0 € |
| Mint eCash | **Minibits** (mint public) | Public | 0 € |

> **Coût total infrastructure : 0 € — Stack entièrement gratuite**

### URLs de production
- **App** : via Expo Go + QR EAS Preview
- **Backend** : `https://matrust.vercel.app`
- **Health check** : `https://matrust.vercel.app/health`

---

## 13. Variables d'environnement

### Mobile — `.env` (racine, Expo)

```env
# Clerk — publishable key (côté client)
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...

# Backend API
EXPO_PUBLIC_API_URL=https://matrust.vercel.app

# Cashu Mint
EXPO_PUBLIC_CASHU_MINT_URL=https://mint.minibits.cash/Bitcoin

# LNbits (lecture seule côté client)
EXPO_PUBLIC_LNBITS_URL=https://culturedlollies2.lnbits.com
```

### Serveur — `server/.env` (Vercel Environment Variables)

```env
# Clerk — secret key (vérification JWT serveur)
CLERK_SECRET_KEY=sk_test_...

# Neon PostgreSQL
DATABASE_URL=postgresql://user:pass@ep-xxx.aws.neon.tech/matrust?sslmode=require

# LNbits
LNBITS_URL=https://culturedlollies2.lnbits.com
LNBITS_ADMIN_KEY=...         # User Manager Admin key — crée les wallets
LNBITS_TREASURY_KEY=...      # Wallet trésor — paie les dépôts K-Pay

# URL publique du backend
API_BASE_URL=https://matrust.vercel.app

# IziChangePay — retrait XOF
IZICHANGE_URL=https://api.izichangepay.com
IZICHANGE_API_KEY=sk_live_...

# K-Pay — dépôt XOF
KPAY_API_KEY=...             # X-API-Key pour créer les checkouts
KPAY_SECRET_KEY=...          # X-Secret-Key pour créer les checkouts
KPAY_WEBHOOK_SECRET=...      # Secret HMAC pour valider les webhooks
```

---

*MaTrust — Bitcoin Hackathon 2026 · Stack 100% gratuite · Open Source*
