"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.transactions = exports.savings = exports.users = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
// ─── users ────────────────────────────────────────────────────────────────────
// id = Clerk user ID (string like "user_2abc...")
exports.users = (0, pg_core_1.pgTable)('users', {
    id: (0, pg_core_1.text)('id').primaryKey(), // Clerk user ID
    email: (0, pg_core_1.text)('email').unique().notNull(),
    name: (0, pg_core_1.text)('name').notNull().default(''),
    phone: (0, pg_core_1.text)('phone').notNull().default(''),
    lnbitsWalletId: (0, pg_core_1.text)('lnbits_wallet_id').default(''),
    lnbitsVaultKey: (0, pg_core_1.text)('lnbits_vault_key').default(''), // encrypted AES-256
    lnurlAddress: (0, pg_core_1.text)('lnurl_address').default(''), // prenom@matrust.app
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
});
// ─── savings ──────────────────────────────────────────────────────────────────
exports.savings = (0, pg_core_1.pgTable)('savings', {
    id: (0, pg_core_1.uuid)('id').defaultRandom().primaryKey(),
    userId: (0, pg_core_1.text)('user_id').references(() => exports.users.id).notNull(),
    name: (0, pg_core_1.text)('name').notNull(),
    emoji: (0, pg_core_1.text)('emoji').notNull().default('🎯'),
    targetAmountSats: (0, pg_core_1.integer)('target_amount_sats').notNull(),
    currentAmountSats: (0, pg_core_1.integer)('current_amount_sats').notNull().default(0),
    lockedUntil: (0, pg_core_1.timestamp)('locked_until').notNull(),
    lnbitsWalletId: (0, pg_core_1.text)('lnbits_wallet_id').default(''),
    lnbitsVaultKey: (0, pg_core_1.text)('lnbits_vault_key').default(''), // encrypted
    status: (0, pg_core_1.text)('status').notNull().default('ACTIVE'), // ACTIVE | UNLOCKED | COMPLETED
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
});
// ─── transactions ─────────────────────────────────────────────────────────────
exports.transactions = (0, pg_core_1.pgTable)('transactions', {
    id: (0, pg_core_1.uuid)('id').defaultRandom().primaryKey(),
    userId: (0, pg_core_1.text)('user_id').references(() => exports.users.id).notNull(),
    type: (0, pg_core_1.text)('type').notNull(), // SEND | RECEIVE | DEPOSIT_SAVING | CASHU_OUT | CASHU_IN
    amountSats: (0, pg_core_1.integer)('amount_sats').notNull(),
    memo: (0, pg_core_1.text)('memo').default(''),
    bolt11: (0, pg_core_1.text)('bolt11').default(''),
    status: (0, pg_core_1.text)('status').notNull().default('PENDING'), // PENDING | COMPLETED | FAILED
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
});
