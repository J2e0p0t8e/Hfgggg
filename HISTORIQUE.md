# MaTrust — Historique & État du projet

> Document vivant mis à jour le **2026-07-01**
> Ce fichier retrace ce qui a été construit, l'état réel de chaque partie, ce qui reste à faire et dans quel ordre.

---

## 📌 Vue d'ensemble rapide

| Dimension | État |
|---|---|
| **Maturité globale** | ~65 % — Produit fonctionnel en local, non encore déployé en production |
| **App mobile** | ✅ Tous les écrans sont présents et câblés |
| **Backend API** | ✅ Toutes les routes existent et ont une logique complète |
| **Base de données** | ✅ Schéma Drizzle déployé sur Neon |
| **Authentification** | ✅ Clerk opérationnel (mobile + serveur) |
| **Lightning (LNbits)** | ✅ Flux complets (balance, invoice, pay, LNURL, savings) |
| **Cashu** | ✅ Mint + Melt implémentés |
| **K-Pay (dépôt MoMo→sats)** | ✅ Checkout + webhook, **non testé en production** |
| **IziChangePay (retrait sats→MoMo)** | ✅ Route implémentée, **API key pas encore confirmée** |
| **Déploiement** | ❌ Backend pas encore sur Vercel en production |
| **Tests automatisés** | ❌ Aucun |

---

## 🏗️ Historique de construction — par couche

### Phase 1 — Fondations (terminé ✅)

#### Expo + Expo Router
- Initialisation Expo ~54 (SDK 54) avec Expo Router v6.
- Structure de fichiers `src/app/(tabs)/`, `src/app/(auth)/`.
- Layout racine `_layout.tsx` : ClerkProvider + QueryClientProvider + AuthGuard.
- Guard de navigation : redirection automatique login/dashboard selon l'état auth.
- Fonts Poppins chargées via `expo-font`.
- NativeWind v4 configuré avec `global.css` et `tailwind.config.js`.

#### Backend Hono
- Framework Hono, TypeScript strict.
- Middleware CORS global (tous les domaines acceptés — à restreindre en prod).
- Middleware Clerk JWT sur toutes les routes (`requireAuth`).
- Logger Hono activé.
- Export default pour Vercel (serverless functions).

#### Base de données Neon + Drizzle
- 3 tables créées : `users`, `savings`, `transactions`.
- Drizzle ORM avec Drizzle Kit pour les migrations.
- Config `drizzle.config.ts` dans `/server`.

---

### Phase 2 — Authentification & Profil utilisateur (terminé ✅)

#### Clerk (mobile)
- `@clerk/clerk-expo` v2 installé.
- Token cache via `expo-secure-store` (tokens persistés de façon sécurisée).
- Hook `useAuth` pour l'état de connexion.
- Hook custom `useAppAuth` dans `src/hooks/`.

#### Écrans auth
- `login.tsx` : connexion email/password via Clerk.
- `register.tsx` : inscription email + nom + téléphone → appel `POST /api/users` → profil créé + wallet LNbits provisionné.

#### Route `POST /api/users` (backend)
- Idempotent : retourne l'user si déjà existant.
- Crée un wallet LNbits à l'inscription via `POST /api/v1/wallets` (admin key LNbits).
- Stocke `lnbits_wallet_id`, `lnbits_vault_key`, `lnurl_address` en base.
- Si la création du wallet échoue, l'user est quand même créé (le wallet sera provisionné à la prochaine requête).

#### Route `POST /api/users/provision`
- Appelée automatiquement par le wallet store mobile si `/api/wallet/balance` retourne 404.
- Crée le wallet LNbits pour un user existant qui n'en a pas encore.

#### Route `GET /api/users/me`
- Retourne le profil complet de l'utilisateur connecté.

---

### Phase 3 — Wallet Lightning (terminé ✅)

#### Routes backend (`/server/routes/wallet.ts`)

| Endpoint | Description |
|---|---|
| `GET /api/wallet/balance` | Récupère le solde LNbits en millisats → retourne en sats |
| `GET /api/wallet/transactions` | Historique des paiements LNbits, mappé vers le format interne |
| `POST /api/wallet/invoice` | Crée une invoice bolt11 pour recevoir des sats |
| `POST /api/wallet/pay` | Paie une invoice bolt11, enregistre la transaction en base |
| `POST /api/wallet/lnurl-pay` | Résout une adresse Lightning (`user@domaine`) ou LNURL, obtient l'invoice et la paie |

#### Store Zustand (`walletStore.ts`)
- `balanceSats`, `balanceXof`, `transactions`, `rate`.
- `fetchRate()` : appelle `/api/exchange/rate`, fallback 0.33 XOF/sat.
- `fetchBalance()` : appelle `/api/wallet/balance`, auto-provision si 404.
- `fetchTransactions()` : appelle `/api/wallet/transactions`.

#### Écran Dashboard (`dashboard.tsx`)
- Carte balance animée (shimmer loop via `Animated.Value`).
- Affichage sats + équivalent FCFA.
- Affichage de l'adresse Lightning (LNURL) de l'utilisateur.
- 4 raccourcis animés (bounce spring) : Épargne, MoMo, Cashu, Lightning.
- 5 dernières transactions avec icônes dynamiques et badges.
- Pull-to-refresh.

#### Écran Transfer (`transfer.tsx`)
- Onglets Envoyer / Recevoir.
- Envoi : input bolt11, input adresse LN (`user@domaine`), scanner QR.
- Réception : génération invoice avec montant + memo, affichage QR code.
- Intègre scanner caméra (`expo-camera`).

---

### Phase 4 — Taux de change (terminé ✅)

#### Service exchange (`/server/lib/exchange.ts`)
- `fetchBtcXofRate()` : appelle CoinGecko `simple/price?ids=bitcoin&vs_currencies=xof`.
- Cache en mémoire 60 secondes.
- Fallback statique : 65 000 000 XOF/BTC (à mettre à jour manuellement si besoin).
- `getSatToXofRate()` : divise par 100 000 000 pour obtenir le taux sat→XOF.

#### Route `GET /api/exchange/rate`
- Retourne `{ satToXof, btcXof, source }`.

---

### Phase 5 — K-Pay Mobile Money → sats (terminé côté code ✅, non testé en prod)

#### Route `GET /api/kpay/checkout`
- Appelle l'API K-Pay (`POST https://admin.kpay.site/api/v1/payments/init`) avec :
  - `amount` en XOF, `currency: 'XAF'`, `externalId` encodant le clerkId, `webhookUrl`, `redirectUrl`.
- Retourne une `checkoutUrl` que le mobile ouvre via `Linking.openURL`.
- Si les clés API ne sont pas configurées, retourne un lien de paiement **statique** de fallback (`https://kpay.site/pay/link/sat-payment-8428c8`).

#### Webhook K-Pay (`POST /api/webhooks/deposits`)
- Vérifie la signature HMAC-SHA256 (header `x-kpay-signature`).
- Normalise le payload (plusieurs formats possibles selon la version K-Pay).
- Vérifie l'idempotence (référence déjà traitée → 200 + `duplicate: true`).
- Convertit `amountXof` en sats via le taux CoinGecko.
- Exécute un **transfert interne LNbits** : trésorerie → wallet utilisateur.
- Enregistre la transaction en base Neon.

#### Écran MoMo — mode dépôt (`momo.tsx`)
- Sélection montant rapide (1 000 / 2 500 / 5 000 / 10 000 FCFA) ou montant libre.
- Conversion temps réel FCFA → sats estimés.
- Bouton "Payer avec K-PAY" → appelle `/api/kpay/checkout` → ouvre le checkout.
- Bouton "Lien de paiement fixe" → ouvre directement le lien statique K-Pay.

---

### Phase 6 — IziChangePay sats → Mobile Money (terminé côté code ✅, non testé en prod)

#### Route `POST /api/payments/withdraw`
- Vérifie le solde LNbits avant d'initier.
- Crée l'ordre chez IziChangePay → reçoit une invoice bolt11.
- Paie l'invoice depuis le wallet LNbits de l'utilisateur.
- Enregistre la transaction (succès ou échec) en Neon.

#### Route `GET /api/payments/status/:orderId`
- Interroge IziChangePay pour l'état d'un ordre.

#### Route `GET /api/payments/providers`
- Retourne la liste statique des opérateurs supportés avec pays et limites.

#### Écran MoMo — mode retrait (`momo.tsx`)
- Sélection opérateur (Wave / Orange / MTN / Moov) avec couleurs.
- Montants rapides en sats (1k / 5k / 10k / 50k).
- Barre de progression montrant le % du solde utilisé.
- Récapitulatif sats + FCFA estimés avant confirmation.
- Alerte de confirmation native.
- Affichage du résultat (orderId, montant, frais, numéro).

---

### Phase 7 — Épargne programmée (terminé ✅)

#### Routes backend (`/server/routes/savings.ts`)

| Endpoint | Description |
|---|---|
| `GET /api/savings` | Liste des objectifs de l'utilisateur |
| `POST /api/savings` | Crée un objectif + wallet LNbits secondaire |
| `POST /api/savings/:id/deposit` | Transfert interne wallet principal → wallet objectif |
| `POST /api/savings/:id/unlock` | Vérifie `lockedUntil < NOW()`, transfère retour vers wallet principal |

- Chaque objectif crée un wallet LNbits distinct via `LNBITS_ADMIN_KEY`.
- Le verrouillage temporel est vérifié côté serveur, pas seulement côté mobile.

#### Écrans savings
- `savings.tsx` : liste des objectifs avec progression.
- `savings/new.tsx` : formulaire de création.
- `savings/[id].tsx` : détail, dépôt, retrait, progression.

---

### Phase 8 — Cashu eCash (terminé ✅)

#### Écran Cashu (`cashu.tsx`)
- **Générer** : `Mint.createMintQuoteBolt11` → paie l'invoice via `/api/wallet/pay` → `wallet.ops.mintBolt11` → token encodé + QR code.
- **Racheter** : décode le token, extrait `mint` et `proofs`, crée une invoice via `/api/wallet/invoice`, demande à la mint de payer (`meltBolt11`).
- Scanner QR code pour les tokens reçus.
- Copie du token dans le presse-papier.

---

## 📋 Ce qui reste à faire — par priorité

### 🔴 CRITIQUE (bloquant pour la démo)

#### 1. Déployer le backend sur Vercel
- **Pourquoi** : Sans backend en prod, aucune opération Lightning ne fonctionne depuis un vrai téléphone.
- **Actions** :
  - `cd server && vercel --prod`
  - Renseigner toutes les variables d'environnement dans le dashboard Vercel.
  - Mettre à jour `API_BASE_URL` dans les env Vercel.
  - Mettre à jour `EXPO_PUBLIC_API_URL` dans `.env` de l'app mobile.

#### 2. Configurer l'URL de webhook K-Pay dans le dashboard K-Pay
- **Pourquoi** : Sans webhook, les dépôts MoMo ne sont jamais crédités en sats.
- **Action** : Dans le dashboard K-Pay, renseigner `https://matrust.vercel.app/api/webhooks/deposits` comme webhook de paiement.

#### 3. Confirmer la clé API IziChangePay
- **Pourquoi** : La route de retrait est complète mais `IZICHANGE_API_KEY` est peut-être invalide ou en sandbox.
- **Action** : Tester `POST /api/payments/withdraw` avec un vrai numéro.

### 🟠 IMPORTANT (qualité produit)

#### 4. Construire un APK de démo
```bash
eas build --platform android --profile preview
```

#### 5. Notifications push (paiement reçu)
- `expo-notifications` est installé mais le flux n'est pas implémenté.
- Stratégie suggérée : webhook K-Pay → après crédit → envoyer une notification push Expo.

#### 6. Finaliser le payout Lightning automatique post-K-Pay
- Actuellement, le webhook K-Pay fait un transfert interne LNbits (trésorerie → user).
- Ce flux **fonctionne** si la trésorerie (`LNBITS_TREASURY_KEY`) est approvisionnée.
- **Vérifier** que le wallet trésorerie est suffisamment alimenté pour absorber les dépôts.

### 🟡 AMÉLIORATIONS (post-MVP)

#### 7. Tests automatisés
- Tests unitaires des routes backend (Hono test client).
- Tests d'intégration E2E du flux complet : inscription → dépôt K-Pay → vérification solde.

#### 8. Restreindre CORS en production
- Actuellement `origin: '*'` dans le backend.
- Restreindre à `['https://matrust.vercel.app', 'exp://...']` en production.

#### 9. ESLint + Prettier
- Aucune config de linting formalisée. À ajouter pour la qualité du code.

#### 10. Gestion des erreurs réseau côté mobile
- Certains écrans affichent des alertes natives basiques. Une UI d'erreur plus élaborée améliorerait l'UX.

#### 11. Limites du wallet trésorerie
- Si le solde du wallet trésor LNbits tombe à zéro, aucun dépôt K-Pay ne peut être crédité. Ajouter un mécanisme d'alerte ou de monitoring.

#### 12. Écran Settings
- `settings.tsx` existe mais son contenu réel n'a pas été vérifié. À compléter (déconnexion, infos profil, adresse LN).

---

## 📅 Chronologie des sessions

### 2026-07-01
- Refonte complète de la documentation : passage de l'architecture Supabase → Hono / Neon / Clerk.
- Retrait de Breez SDK (trop complexe à configurer) → wallet Lightning unifié sur LNbits.
- Stabilisation de l'état réel du projet, documentation de PROGRESS.md.
- Rédaction de README.md, HISTORIQUE.md, ERREUR.md.

---

## 📊 Tableau de bord de maturité

| Module | Implémenté | Testé local | Testé prod | Prêt prod |
|---|:---:|:---:|:---:|:---:|
| Auth (Clerk) | ✅ | ✅ | ⬜ | 🟡 |
| Wallet balance/historique | ✅ | ✅ | ⬜ | 🟡 |
| Invoice / Pay bolt11 | ✅ | ✅ | ⬜ | 🟡 |
| LNURL-pay | ✅ | ⬜ | ⬜ | 🔴 |
| K-Pay dépôt | ✅ | 🔄 | ⬜ | 🔴 |
| K-Pay webhook | ✅ | 🔄 | ⬜ | 🔴 |
| IziChangePay retrait | ✅ | ⬜ | ⬜ | 🔴 |
| Épargne (CRUD) | ✅ | ✅ | ⬜ | 🟡 |
| Cashu mint/melt | ✅ | 🔄 | ⬜ | 🔴 |
| Taux de change | ✅ | ✅ | ⬜ | 🟡 |
| Notifications push | ❌ | ❌ | ❌ | 🔴 |
| Tests automatisés | ❌ | ❌ | ❌ | 🔴 |
| Déploiement Vercel | ❌ | — | — | 🔴 |
| Build EAS APK | ❌ | — | — | 🔴 |

**Légende :** ✅ Fait · 🔄 Partiel · ⬜ Non fait · ❌ Absent · 🟡 Quasi prêt · 🔴 Bloquant
