# MaTrust — Rapport d'erreurs et d'incohérences

> Diagnostic complet établi le **2026-07-01**
> Ce fichier liste toutes les erreurs, incohérences, bugs potentiels et dettes techniques identifiés dans le projet. Chaque entrée indique le niveau de sévérité et le fichier concerné.

**Sévérité :** 🔴 Critique · 🟠 Majeure · 🟡 Mineure · 🔵 Dette technique

---

## 🔴 ERREURS CRITIQUES — Bloquent le fonctionnement en production

---

### ERR-001 · CORS trop permissif en production
**Fichier :** [`server/index.ts`](./server/index.ts) — ligne 19

```typescript
cors({
  origin: '*',   // ← DANGEREUX en production
  ...
})
```

**Problème :** `origin: '*'` accepte les requêtes de n'importe quel domaine. En production cela expose l'API à des requêtes cross-origin non autorisées.

**Correction :**
```typescript
cors({
  origin: process.env.NODE_ENV === 'production'
    ? ['https://matrust.vercel.app']
    : '*',
  ...
})
```

---

### ERR-002 · `LNBITS_TREASURY_KEY` absente = dépôts K-Pay silencieusement cassés
**Fichier :** [`server/routes/kpay.ts`](./server/routes/kpay.ts) — ligne 260-263

```typescript
const treasuryKey = getTreasuryKey();
if (!treasuryKey) {
  return c.json({ error: 'LNBITS_TREASURY_KEY non configurée' }, 500);
}
```

**Problème :** Si `LNBITS_TREASURY_KEY` n'est pas renseignée dans les env Vercel, **tous les webhooks K-Pay retourneront 500** et aucun dépôt ne sera crédité. K-Pay retentera les webhooks mais K-Pay ne tient pas de log côté serveur.

**Impact :** L'utilisateur paie en FCFA → aucun sat ne lui est crédité.

**Correction :** Ajouter `LNBITS_TREASURY_KEY` dans la fonction `assertRequiredEnvVars()` de `server/lib/config.ts` pour que le serveur refuse de démarrer si elle est absente.

```typescript
if (!LNBITS_TREASURY_KEY) missing.push('LNBITS_TREASURY_KEY');
```

---

### ERR-003 · Wallet trésor LNbits peut tomber à zéro
**Fichier :** [`server/lib/lnbits.ts`](./server/lib/lnbits.ts)

**Problème :** Les dépôts K-Pay sont crédités depuis un wallet "trésorerie" LNbits. Si ce wallet manque de fonds, tous les transferts échouent. Il n'y a **aucune alerte, aucun monitoring** sur le solde de la trésorerie.

**Impact :** Les utilisateurs payent en FCFA mais ne reçoivent pas leurs sats.

**Corrections :**
1. Ajouter un endpoint `GET /api/admin/treasury-balance` qui renvoie le solde du trésor (accessible avec un header admin secret).
2. Implémenter une alerte (email ou log Vercel) si le solde tombe sous un seuil (ex. 100 000 sats).

---

### ERR-004 · `IZICHANGE_API_KEY` non validée au démarrage
**Fichier :** [`server/lib/config.ts`](./server/lib/config.ts) et [`server/routes/payments.ts`](./server/routes/payments.ts)

**Problème :** La route de retrait vérifie `if (!IZICHANGE_API_KEY)` à chaque appel mais la clé n'est pas dans `assertRequiredEnvVars()`. Le serveur démarre sans erreur même si le retrait est complètement non fonctionnel.

**Correction :** Documenter explicitement que `IZICHANGE_API_KEY` est optionnel (retrait désactivé si absent) ou l'ajouter aux required vars.

---

### ERR-005 · Double état `isLoading` dans `walletStore`
**Fichier :** [`src/store/walletStore.ts`](./src/store/walletStore.ts) — lignes 36 et 66

```typescript
fetchBalance: async () => {
  set({ isLoading: true });
  // ...
  set({ isLoading: false });
},
fetchTransactions: async () => {
  set({ isLoading: true });
  // ...
  set({ isLoading: false });
},
```

**Problème :** Les deux fonctions partagent le même flag `isLoading`. Si `fetchBalance` et `fetchTransactions` sont appelées en parallèle (ce qui arrive dans `dashboard.tsx` ligne 149), le premier à terminer mettra `isLoading: false` même si l'autre tourne encore. Le spinner du pull-to-refresh disparaît trop tôt.

**Correction :**
```typescript
interface WalletState {
  isLoadingBalance: boolean;
  isLoadingTransactions: boolean;
  // ...
}
```

---

### ERR-006 · `getDecodedToken` avec paramètre invalide dans Cashu
**Fichier :** [`src/app/(tabs)/cashu.tsx`](./src/app/(tabs)/cashu.tsx) — ligne 55

```typescript
const decoded = getDecodedToken(redeemToken.trim(), []);
//                                                  ^^^
// getDecodedToken de @cashu/cashu-ts v4 ne prend qu'un paramètre
```

**Problème :** Dans `@cashu/cashu-ts` v4, `getDecodedToken` accepte un seul argument (le token string). Passer `[]` comme second argument peut provoquer une erreur TypeScript ou un comportement inattendu selon la version exacte. La structure du token décodé a aussi changé entre les versions (v3 → v4).

**Vérification requise :**
```typescript
// Bonne API v4 :
const decoded = getDecodedToken(redeemToken.trim());
// decoded.token[0].mint  (v3 : decoded.mint)
// decoded.token[0].proofs (v3 : decoded.proofs)
```

**Correction :**
```typescript
const decoded = getDecodedToken(redeemToken.trim());
const mintUrl = decoded.token?.[0]?.mint ?? DEFAULT_MINT;
const proofs  = decoded.token?.[0]?.proofs ?? [];
```

---

### ERR-007 · `wallet.ops.mintBolt11` — API changée en @cashu/cashu-ts v4
**Fichier :** [`src/app/(tabs)/cashu.tsx`](./src/app/(tabs)/cashu.tsx) — ligne 43

```typescript
const { proofs } = await wallet.ops.mintBolt11(sats, quote).run();
```

**Problème :** L'API de `@cashu/cashu-ts` v4 a changé. `wallet.ops.mintBolt11` n'existe plus sous cette forme dans toutes les versions. L'API actuelle est :

```typescript
// API correcte v4 :
const { proofs } = await wallet.mintTokens(sats, quote.quote);
```

**Impact :** Erreur runtime à l'exécution → la génération de voucher Cashu plante.

---

### ERR-008 · `wallet.ops.meltBolt11` — même problème API Cashu v4
**Fichier :** [`src/app/(tabs)/cashu.tsx`](./src/app/(tabs)/cashu.tsx) — ligne 67

```typescript
await wallet.ops.meltBolt11(meltQuote, proofs).run();
```

**Problème :** Même type d'incohérence API. La méthode correcte dans v4 est :

```typescript
// API correcte v4 :
await wallet.meltTokens(meltQuote, proofs);
```

**Impact :** Erreur runtime → le rachat de voucher Cashu plante.

---

## 🟠 ERREURS MAJEURES — Affectent des fonctionnalités importantes

---

### ERR-009 · K-Pay : devise `XAF` envoyée au lieu de `XOF`
**Fichier :** [`server/routes/kpay.ts`](./server/routes/kpay.ts) — ligne 146

```typescript
body: JSON.stringify({
  amount:   amountXof,
  currency: 'XAF',   // ← devrait être 'XOF' selon le pays ciblé
  ...
})
```

**Problème :** Le projet cible les pays UEMOA (Sénégal, Côte d'Ivoire, Mali…) dont la monnaie est le **XOF** (Franc CFA UEMOA). La devise `XAF` est utilisée en Afrique Centrale (CEMAC). Ce sont deux monnaies différentes bien qu'elles aient la même valeur face à l'euro.

**Impact :** K-Pay peut rejeter la requête ou traiter le mauvais montant si l'API distingue XOF et XAF.

**Correction :** Passer à `'XOF'` ou rendre la devise configurable via variable d'environnement.

---

### ERR-010 · Webhook K-Pay : incohérence entre `/api/webhooks/deposits` et `/api/kpay/deposits`
**Fichiers :** [`server/index.ts`](./server/index.ts) — lignes 37-43 et [`server/routes/kpay.ts`](./server/routes/kpay.ts) — ligne 330

```typescript
// Dans index.ts :
app.post('/api/webhooks/deposits', (c) => {
  const req = new Request(
    c.req.url.replace('/api/webhooks/', '/api/kpay/'),
    ...
  );
  return app.fetch(req, c.env);
});

// Dans kpay.ts :
app.post('/deposits', (c) => handleWebhook(c, 'deposit'));
```

**Problème :** Le mécanisme de redirection interne avec `app.fetch` crée une requête HTTP synthétique. La vérification de signature dans `handleWebhook` lit le corps via `c.req.text()`. Or la requête reconstruite peut avoir perdu le corps original (stream déjà consommé par Hono).

**Impact :** La vérification HMAC peut toujours échouer pour les vrais webhooks K-Pay.

**Correction :** Monter directement les routes webhook sur l'app principale sans redirection :

```typescript
app.post('/api/webhooks/deposits', (c) => handleWebhook(c, 'deposit'));
app.post('/api/webhooks/payouts',  (c) => handleWebhook(c, 'payout'));
app.post('/api/webhooks/refunds',  (c) => handleWebhook(c, 'refund'));
```

Et supprimer le `handleWebhook` importé dans `kpay.ts` ou le réexporter.

---

### ERR-011 · Lien K-Pay statique hardcodé dans le code source
**Fichiers :** [`server/routes/kpay.ts`](./server/routes/kpay.ts) — ligne 17 et [`src/app/(tabs)/momo.tsx`](./src/app/(tabs)/momo.tsx) — ligne 16

```typescript
const KPAY_STATIC_LINK = 'https://kpay.site/pay/link/sat-payment-8428c8';
```

**Problème :** Ce lien est codé en dur dans **deux fichiers distincts** (backend et mobile). Si le lien change, il faut modifier les deux fichiers manuellement.

**Correction :** Centraliser dans la variable d'environnement `KPAY_STATIC_LINK` côté serveur, et exposer une route `GET /api/kpay/static-link` (qui existe déjà) consommée par le mobile.

---

### ERR-012 · `Clipboard` importé depuis `react-native` (déprécié)
**Fichier :** [`src/app/(tabs)/cashu.tsx`](./src/app/(tabs)/cashu.tsx) — ligne 4

```typescript
import { ..., Clipboard, } from 'react-native';
```

**Problème :** `Clipboard` est **déprécié depuis React Native 0.59**. Il a été retiré de `react-native` et doit être importé depuis `@react-native-clipboard/clipboard`.

**Impact :** Warning de dépréciation (ou erreur sur certaines versions), fonctionnement non garanti sur iOS 17+.

**Correction :**
```bash
npm install @react-native-clipboard/clipboard
```
```typescript
import Clipboard from '@react-native-clipboard/clipboard';
// Utilisation : Clipboard.setString(token)
```

---

### ERR-013 · Pas de gestion d'erreur si la mint Cashu est indisponible
**Fichier :** [`src/app/(tabs)/cashu.tsx`](./src/app/(tabs)/cashu.tsx)

**Problème :** Si `mint.minibits.cash` est indisponible ou hors ligne, l'app affiche une alerte générique `'Impossible de générer le voucher.'` sans indication claire que c'est un problème de mint externe.

**Correction :** Distinguer les erreurs réseau mint des erreurs de paiement Lightning dans le bloc `catch`.

---

### ERR-014 · Inversion `rate` dans `walletStore` : unité ambiguë
**Fichier :** [`src/store/walletStore.ts`](./src/store/walletStore.ts)

```typescript
rate: FALLBACK_RATE,  // commentaire : "1 sat en XOF"
// FALLBACK_RATE = 0.33
```

**Et dans `momo.tsx` :**
```typescript
const estimatedXof = Math.round(sats * rate); // rate = 0.33 XOF/sat
```

**Problème :** Si 1 sat vaut 0.33 XOF, alors 10 000 sats = 3 300 FCFA. Mais le taux réel au 01/07/2026 est d'environ **0.65 XOF/sat** (BTC ≈ 65 000 000 XOF). Le fallback est sous-évalué de ~50 %.

**Impact :** En mode offline/fallback, les estimations affichées à l'utilisateur sont fausses (montants FCFA trop bas).

**Correction :** Mettre à jour `FALLBACK_RATE` à une valeur plus proche de la réalité, ou mieux, ne jamais afficher d'estimation si le taux n'a pas encore été fetché (afficher un spinner ou `—`).

---

### ERR-015 · Pas de validation du format téléphone côté serveur
**Fichier :** [`server/routes/payments.ts`](./server/routes/payments.ts) — ligne 34

```typescript
if (!phone?.trim()) {
  return c.json({ error: 'Numéro de téléphone requis' }, 400);
}
```

**Problème :** Seule la présence du champ est vérifiée. Un numéro mal formaté (ex. `12345`) est envoyé à IziChangePay tel quel. IziChangePay peut retourner une erreur obscure que l'utilisateur ne comprend pas.

**Correction :** Valider le format international minimum :
```typescript
const phoneRegex = /^\+?[0-9]{8,15}$/;
if (!phoneRegex.test(phone.trim())) {
  return c.json({ error: 'Format de numéro invalide (ex: +2250700000000)' }, 400);
}
```

---

## 🟡 ERREURS MINEURES — UX dégradée ou code fragile

---

### ERR-016 · `SafeAreaView` wrappé dans une `View` conditionnelle (Platform.OS)
**Fichiers :** `momo.tsx`, `cashu.tsx`, `transfer.tsx`, etc.

```typescript
const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;
```

**Problème :** Ce pattern empêche TypeScript de typer correctement les props de `SafeAreaView` (`edges`, etc.). Sur web, les safe area insets ne sont pas nécessaires, mais le pattern est répété dans tous les écrans tabs sans extraction en composant réutilisable.

**Correction :** Créer un composant `<SafeScreen>` réutilisable dans `src/components/` qui encapsule ce comportement.

---

### ERR-017 · `as any` non justifié dans la navigation Expo Router
**Fichier :** [`src/app/(tabs)/dashboard.tsx`](./src/app/(tabs)/dashboard.tsx) — ligne 104

```typescript
router.push({ pathname: '/(tabs)/transfer', params: { tab: 'receive' } } as any)
```

**Problème :** `as any` contourne la vérification de types Expo Router. Le paramètre `tab` n'est pas déclaré dans le type de la route `transfer`.

**Correction :** Typer correctement les paramètres de la route ou utiliser `router.push('/(tabs)/transfer?tab=receive')`.

---

### ERR-018 · Dashboard affiche "Reçu" pour tous les crédits (même épargne)
**Fichier :** [`src/app/(tabs)/dashboard.tsx`](./src/app/(tabs)/dashboard.tsx) — lignes 219-222

```typescript
<Badge
  label={isCredit(tx.type) ? 'Reçu' : 'Envoyé'}
  ...
/>
```

**Problème :** `TransactionType.DEPOSIT_SAVING` est considéré comme un crédit et affiche "Reçu", alors que c'est un dépôt vers un objectif (argent qui *part* du wallet principal vers un wallet secondaire).

**Correction :** Ajouter un label spécifique pour `DEPOSIT_SAVING` :
```typescript
label={
  tx.type === TransactionType.DEPOSIT_SAVING ? 'Épargne'
  : isCredit(tx.type) ? 'Reçu'
  : 'Envoyé'
}
```

---

### ERR-019 · `toClientGoal` ne mappe pas `lnbits_wallet_id` ni `lnbits_vault_key`
**Fichier :** [`server/routes/savings.ts`](./server/routes/savings.ts) — fonction `toClientGoal`

**Problème :** La fonction omet délibérément les clés LNbits du résultat (bonne pratique de sécurité). Mais si le client mobile a besoin de vérifier que le wallet épargne est bien configuré, il ne peut pas — il obtient juste une erreur 422 si le wallet est absent.

**Impact :** Pas de feedback clair dans l'UI mobile si le wallet d'un objectif n'a pas été créé.

---

### ERR-020 · `drizzle.config.ts` dupliqué à la racine et dans `/server`
**Fichiers :** [`./drizzle.config.ts`](./drizzle.config.ts) et [`./server/drizzle.config.ts`](./server/drizzle.config.ts)

**Problème :** Il y a deux fichiers `drizzle.config.ts`. L'un à la racine du projet, l'autre dans `/server`. La configuration à la racine peut pointer vers un schéma obsolète ou inexistant.

**Vérification requise :** Ouvrir les deux fichiers et vérifier qu'ils pointent vers le même schéma. Si la racine est inutile, la supprimer.

---

### ERR-021 · `.next/` et `next-env.d.ts` présents dans un projet Expo
**Fichiers :** `.next/` (dossier), `next-env.d.ts`

**Problème :** Le dossier `.next/` et le fichier `next-env.d.ts` ne devraient pas exister dans un projet Expo/React Native. Ils sont probablement des résidus d'une tentative d'utilisation de Next.js.

**Impact :** Confusion, potentielles collisions de config, taille du repo inutilement augmentée.

**Correction :**
1. Ajouter `.next/` au `.gitignore` (s'il ne l'est pas déjà).
2. Supprimer `next-env.d.ts` si Next.js n'est pas utilisé.

---

### ERR-022 · `db/` à la racine du projet en plus de `server/db/`
**Fichiers :** [`./db/`](./db/) et [`./server/db/`](./server/db/)

**Problème :** Il existe un dossier `db/` à la racine **et** un `server/db/`. La base de données Drizzle réelle est dans `server/db/`. Le `db/` racine est probablement un vestige.

**Correction :** Vérifier le contenu de `./db/`, supprimer s'il est vide ou obsolète.

---

### ERR-023 · `store/` et `types/` à la racine du projet
**Fichiers :** [`./store/`](./store/) et [`./types/`](./types/)

**Problème :** Il existe des dossiers `store/` et `types/` à la racine **et** dans `src/`. Le code réel est dans `src/store/` et `src/types/`. Les dossiers racine sont probablement vides ou des vestiges.

**Correction :** Vérifier le contenu, supprimer s'ils sont vides.

---

### ERR-024 · Fallback BTC/XOF codé en dur dans deux endroits
**Fichiers :** [`server/lib/exchange.ts`](./server/lib/exchange.ts) ligne 3 et [`src/store/walletStore.ts`](./src/store/walletStore.ts) ligne 17

```typescript
// exchange.ts (backend)
const FALLBACK_BTC_XOF = 65_000_000; // ≈ 0.65 XOF/sat

// walletStore.ts (mobile)
const FALLBACK_RATE = 0.33; // 0.33 XOF/sat  ← INCOHÉRENT
```

**Problème :** Les deux fallbacks sont incohérents. Le backend utilise 65 000 000 XOF/BTC (0.65 XOF/sat), le mobile utilise 0.33 XOF/sat. Si le mobile ne peut pas contacter le backend, les estimations sont faussées de 50%.

**Correction :** Aligner `FALLBACK_RATE` dans `walletStore.ts` à `0.65` ou mieux, exposer le fallback via `/api/exchange/rate` avec un code de statut indiquant que c'est un fallback.

---

### ERR-025 · Aucune pagination sur l'historique des transactions
**Fichier :** [`server/routes/wallet.ts`](./server/routes/wallet.ts) et [`src/app/(tabs)/dashboard.tsx`](./src/app/(tabs)/dashboard.tsx)

**Problème :** `GET /api/wallet/transactions` retourne **toutes** les transactions LNbits sans limite ni pagination. Un utilisateur actif peut avoir des milliers de transactions → timeout ou payload énorme.

**Correction :**
```typescript
// backend
const limit = Number(c.req.query('limit') ?? 50);
// Ajouter ?limit=50 à l'appel LNbits
```

---

## 🔵 DETTE TECHNIQUE — À traiter progressivement

---

### DETTE-001 · Pas de tests unitaires ni d'intégration
- Zéro test écrit sur tout le projet.
- Les routes backend (Hono) sont facilement testables avec `hono/testing`.
- Les stores Zustand sont testables avec `@testing-library/react-native`.

---

### DETTE-002 · Types `any` dispersés dans le code
**Fichiers :** `cashu.tsx`, `momo.tsx`, `transfer.tsx`

```typescript
} catch (e: any) {
  const msg = e?.response?.data?.error ?? e?.message ?? '...';
```

Ce pattern est répété partout. Créer un helper :
```typescript
function getErrorMessage(e: unknown, fallback: string): string {
  if (e instanceof Error) return e.message;
  if (typeof e === 'object' && e !== null && 'response' in e) { ... }
  return fallback;
}
```

---

### DETTE-003 · Pas de retry automatique sur les appels LNbits
**Fichiers :** `server/routes/wallet.ts`, `server/routes/savings.ts`

LNbits est un service tiers. Si l'appel échoue par intermittence (timeout réseau), le backend retourne immédiatement une erreur 502. Ajouter un retry avec backoff exponentiel pour les opérations critiques.

---

### DETTE-004 · ESLint et Prettier non configurés
- Aucun `.eslintrc` ni `.prettierrc` à la racine ou dans `/server`.
- Le code est cohérent visuellement mais sans outil automatique, les nouvelles contributions peuvent introduire des styles différents.

---

### DETTE-005 · `expo-notifications` installé mais non utilisé
**Fichier :** `package.json` — ligne 32

```json
"expo-notifications": "~0.32.17"
```

- Le package est installé mais aucune logique de notification push n'est implémentée.
- Ajouter le poids de la dépendance sans bénéfice.
- **Action :** Soit implémenter les notifications, soit retirer la dépendance jusqu'à implémentation.

---

### DETTE-006 · `react-native-worklets` installé mais non utilisé explicitement
**Fichier :** `package.json` — ligne 49

```json
"react-native-worklets": "0.5.1"
```

- C'est une dépendance de `react-native-reanimated v4`. Elle est normalement installée automatiquement comme peer dep. La voir en dep directe est inhabituel.

---

### DETTE-007 · `babel.config.js` à vérifier pour NativeWind v4
**Fichier :** [`babel.config.js`](./babel.config.js)

NativeWind v4 nécessite une configuration Babel spécifique. Vérifier que le preset `nativewind/babel` est bien inclus et dans le bon ordre par rapport à `babel-preset-expo` et `react-native-reanimated/plugin`.

---

### DETTE-008 · `metro.config.js` complexe — vérifier la compatibilité Expo SDK 54
**Fichier :** [`metro.config.js`](./metro.config.js) — 2309 octets

Une config Metro surchargée peut provoquer des erreurs de bundling subtiles. Vérifier que la configuration est bien alignée avec Expo SDK 54 et les docs officielles.

---

## 📋 Résumé des corrections prioritaires

| # | Correction | Priorité | Fichier(s) |
|---|---|---|---|
| ERR-002 | Ajouter `LNBITS_TREASURY_KEY` aux vars requises | 🔴 | `server/lib/config.ts` |
| ERR-007 | Corriger API Cashu `mintBolt11` | 🔴 | `cashu.tsx` |
| ERR-008 | Corriger API Cashu `meltBolt11` | 🔴 | `cashu.tsx` |
| ERR-010 | Corriger redirection webhook K-Pay | 🔴 | `server/index.ts` |
| ERR-006 | Corriger `getDecodedToken` | 🔴 | `cashu.tsx` |
| ERR-001 | Restreindre CORS en prod | 🟠 | `server/index.ts` |
| ERR-009 | Corriger devise XAF → XOF | 🟠 | `server/routes/kpay.ts` |
| ERR-011 | Centraliser lien K-Pay statique | 🟠 | `kpay.ts` + `momo.tsx` |
| ERR-012 | Remplacer `Clipboard` react-native | 🟠 | `cashu.tsx` |
| ERR-014 | Corriger fallback rate mobile | 🟠 | `walletStore.ts` |
| ERR-024 | Aligner fallbacks BTC/XOF | 🟠 | `exchange.ts` + `walletStore.ts` |
| ERR-005 | Séparer `isLoadingBalance`/`isLoadingTransactions` | 🟡 | `walletStore.ts` |
| ERR-018 | Label "Épargne" pour `DEPOSIT_SAVING` | 🟡 | `dashboard.tsx` |
| ERR-020 | Supprimer `drizzle.config.ts` racine | 🟡 | Racine |
| ERR-021 | Supprimer `.next/` et `next-env.d.ts` | 🟡 | Racine |
| ERR-022 | Supprimer `./db/` racine | 🟡 | Racine |
| ERR-023 | Supprimer `./store/` et `./types/` racine | 🟡 | Racine |
| ERR-025 | Ajouter pagination aux transactions | 🟡 | `wallet.ts` |
