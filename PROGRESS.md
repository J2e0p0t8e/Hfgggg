# MaTrust — Suivi de progression

## Légende
✅ Fait | 🔄 En cours | ⬜ À faire | ❌ Bloqué

---

## Session en cours
**Date : 2026-07-01**
**Objectif :** Stabiliser la base actuelle et documenter l’état réel du projet

## Vue d'ensemble

MaTrust est maintenant un vrai socle produit pour un wallet Bitcoin / Lightning mobile. Le repo contient une app Expo Router, un backend Hono séparé, des écrans mobiles complets, un flux K-Pay pour les achats de sats et un support Cashu.

Le wallet Lightning repose sur LNbits : un wallet principal par utilisateur, géré via le backend Hono.

---

## Environnement & Setup

| Tâche | Statut | Notes |
|-------|--------|-------|
| Création du répertoire projet | ✅ | `projet-forge/` |
| README.md | ✅ | Refonte pour décrire le projet, l'état et les prochains pas |
| README.html | ✅ | Landing page autonome |
| PROGRESS.md | ✅ | Ce fichier |
| Initialisation Expo | ✅ | Base Expo déjà en place |
| Configuration TypeScript strict | ✅ | `tsconfig.json` ajusté |
| Installation NativeWind v4 | ✅ | Utilisé dans l’app |
| Installation React Native Paper v5 | ✅ | Dépendance présente |
| Installation Expo Router v4 | ✅ | Routes dans `src/app` |
| Installation Zustand | ✅ | Stores wallet / savings / auth |
| Installation TanStack Query v5 | ✅ | Provider racine en place |
| Fichier `.env.example` | ✅ | Aligné sur le stack réel |
| Configuration ESLint + Prettier | ⬜ | À formaliser si besoin |

---

## Backend — Hono / Neon / Clerk

| Tâche | Statut | Notes |
|-------|--------|-------|
| Backend Hono séparé | ✅ | Routes dans `server/` |
| Schéma Drizzle | ✅ | `db/schema.ts` + migrations |
| Base Neon PostgreSQL | ✅ | Utilisée par l’API |
| Auth Clerk côté serveur | ✅ | Middleware en place |
| Route users | ✅ | Création profil + wallet LNbits |
| Route wallet | ✅ | Solde, historique, invoice, pay, LNURL-pay |
| Route savings | ✅ | Objectifs d’épargne isolés |
| Route payments | ✅ | Retrait Mobile Money via IziChangePay |
| Route exchange | ✅ | Flux taux / conversion |
| Route K-Pay | ✅ | Checkout + webhook + statut pending côté serveur |
| Webhooks | ✅ | Intégrés et rationalisés |
| Tests API backend | ⬜ | À ajouter / automatiser |

---

## Services Externes

| Service | Tâche | Statut | Notes |
|---------|-------|--------|-------|
| **LNbits** | Compte / instance configurée | ✅ | `legend.lnbits.com` |
| **LNbits** | Admin Key récupérée | ✅ | Utilisée côté serveur |
| **LNbits** | Test création wallet via API | ✅ | Vérifié dans le flow user |
| **Flash** | Inscription Flash Sandbox | ⬜ | Encore optionnel selon le besoin |
| **Flash** | Récupération API Key sandbox | ⬜ | Non bloquant pour le MVP |
| **Flash** | Test paiement Lightning via sandbox | ⬜ | À faire si on garde Flash |
| **Cashu** | Mint public sélectionné | ✅ | `mint.minibits.cash` utilisé |
| **Cashu** | Test génération token eCash | ✅ | Flux app déjà présent |
| **K-Pay** | Checkout dépôt XOF vers sats | ✅ | Branché côté mobile et backend |

---

## Application Mobile — Structure

| Tâche | Statut | Notes |
|-------|--------|-------|
| Structure dossiers (`src/app`, `src/components`, `src/hooks`, `src/store`, `src/lib`) | ✅ | Structure réelle du repo |
| Layout racine `src/app/_layout.tsx` | ✅ | Providers + auth guard |
| Configuration tabs `src/app/(tabs)/_layout.tsx` | ✅ | Navigation principale |
| Configuration auth guards | ✅ | Redirect si non connecté |
| Helper API mobile | ✅ | `src/lib/api.ts` |
| Helper LNbits mobile | ✅ | `src/lib/lnbits.ts` |
| Zustand store : auth | ✅ | `src/store/authStore.ts` |
| Zustand store : wallet | ✅ | `src/store/walletStore.ts` |
| Zustand store : savings | ✅ | `src/store/savingsStore.ts` |

---

## Écrans

| Écran | Fichier | Statut | Notes |
|-------|---------|--------|-------|
| Login | `src/app/(auth)/login.tsx` | ✅ | Clerk |
| Register | `src/app/(auth)/register.tsx` | ✅ | Clerk + création profil |
| Landing | `src/app/index.tsx` | ✅ | Écran d’introduction |
| Dashboard | `src/app/(tabs)/dashboard.tsx` | ✅ | Solde + activité |
| Transferts | `src/app/(tabs)/transfer.tsx` | ✅ | Bolt11, LNURL, invoice |
| Mobile Money | `src/app/(tabs)/momo.tsx` | ✅ | K-Pay checkout + retrait |
| Cashu | `src/app/(tabs)/cashu.tsx` | ✅ | Mint / melt / voucher |
| Épargne (liste) | `src/app/(tabs)/savings.tsx` | ✅ | Liste des objectifs |
| Créer objectif | `src/app/savings/new.tsx` | ✅ | Nom, montant cible, date |
| Détail objectif | `src/app/savings/[id].tsx` | ✅ | Solde, dépôt, retrait |

---

## Fonctionnalités

### ⚡ Wallet Lightning
| Fonctionnalité | Statut | Notes |
|----------------|--------|-------|
| Afficher solde en sats + BTC | ✅ | Flux backend branché |
| Afficher solde en devise locale (CFA, XOF) | ✅ | Conversion via taux serveur |
| Générer invoice Lightning (QR code) | ✅ | Écran transfert |
| Payer invoice bolt11 (scan QR) | ✅ | LNbits via backend |
| Payer via LNURL-pay | ✅ | Route backend dédiée |
| Historique des transactions | ✅ | Wallet store + backend |
| Notifications paiement reçu | ⬜ | À finaliser selon la stratégie de push |

### 🏦 Épargne Programmée
| Fonctionnalité | Statut | Notes |
|----------------|--------|-------|
| Créer un objectif avec wallet isolé | ✅ | 1 objectif = 1 wallet LNbits |
| Dépôt vers un objectif | ✅ | Backend savings |
| Verrouillage temporel (unlock date) | ✅ | Géré côté backend |
| Afficher progression (% du montant cible) | ✅ | UI et stores en place |
| Débloquer et retirer après échéance | ✅ | Flux présent |

### 📵 Réception Hors-ligne (Cashu)
| Fonctionnalité | Statut | Notes |
|----------------|--------|-------|
| Générer un voucher Cashu (token eCash) | ✅ | Support app |
| Afficher voucher en QR code | ✅ | Écran Cashu |
| Partager voucher (texte) | ✅ | Support prévu |
| Racheter un voucher Cashu | ✅ | Flux Cashu en place |

### 💸 K-Pay / Mobile Money
| Fonctionnalité | Statut | Notes |
|----------------|--------|-------|
| Checkout dépôt XOF → sats | ✅ | Flux prêt pour mobile |
| Webhook K-Pay | ✅ | Contrat adapté au payload réel |
| Versement Lightning derrière K-Pay | 🔄 | À finaliser avec un provider de payout réel |

---

## Tests

| Tâche | Statut | Notes |
|-------|--------|-------|
| Tests TypeScript ciblés | ✅ | Fichiers modifiés validés |
| Tests composants (React Native Testing Library) | ⬜ | |
| Tests E2E paiement Lightning | ⬜ | À faire sur appareil / émulateur |
| Tests backend API | ⬜ | À automatiser |
| Test flux complet : inscription → dépôt → épargne → retrait | ⬜ | |

---

## Déploiement

| Tâche | Statut | Notes |
|-------|--------|-------|
| Build preview Expo (`eas build --profile preview`) | ⬜ | |
| Déploiement backend Vercel | ⬜ | URL de prod à renseigner |
| APK / build de démo | ⬜ | |
| Vidéo démo (< 3 min) | ⬜ | |
| Pitch deck | ⬜ | |

---

## Ce qui reste à faire en priorité

1. Déployer le backend sur Vercel et remplacer les URLs locales dans les envs.
2. Finaliser le provider de payout Lightning si le flux K-Pay doit aller jusqu’au bout automatiquement.
3. Ajouter des tests d’intégration sur les parcours critiques.

---

## Notes de session

### 2026-07-01
- Passage de l’architecture Supabase vers l’architecture réelle Hono / Neon / Clerk.
- Retrait de Breez : wallet Lightning unifié sur LNbits via le backend.
- Le projet est maintenant documenté comme un produit en cours de finalisation, pas comme une maquette à créer.
