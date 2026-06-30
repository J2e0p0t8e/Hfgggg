import {
  pgTable,
  text,
  integer,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

// ─── users ────────────────────────────────────────────────────────────────────
// id = Clerk user ID (string like "user_2abc...")
export const users = pgTable('users', {
  id:               text('id').primaryKey(),          // Clerk user ID
  email:            text('email').unique().notNull(),
  name:             text('name').notNull().default(''),
  phone:            text('phone').notNull().default(''),
  lnbitsWalletId:   text('lnbits_wallet_id').default(''),
  lnbitsVaultKey:   text('lnbits_vault_key').default(''), // encrypted AES-256
  lnurlAddress:     text('lnurl_address').default(''),   // prenom@matrust.app
  createdAt:        timestamp('created_at').defaultNow().notNull(),
});

// ─── savings ──────────────────────────────────────────────────────────────────
export const savings = pgTable('savings', {
  id:                 uuid('id').defaultRandom().primaryKey(),
  userId:             text('user_id').references(() => users.id).notNull(),
  name:               text('name').notNull(),
  emoji:              text('emoji').notNull().default('🎯'),
  targetAmountSats:   integer('target_amount_sats').notNull(),
  currentAmountSats:  integer('current_amount_sats').notNull().default(0),
  lockedUntil:        timestamp('locked_until').notNull(),
  lnbitsWalletId:     text('lnbits_wallet_id').default(''),
  lnbitsVaultKey:     text('lnbits_vault_key').default(''), // encrypted
  status:             text('status').notNull().default('ACTIVE'), // ACTIVE | UNLOCKED | COMPLETED
  createdAt:          timestamp('created_at').defaultNow().notNull(),
});

// ─── transactions ─────────────────────────────────────────────────────────────
export const transactions = pgTable('transactions', {
  id:           uuid('id').defaultRandom().primaryKey(),
  userId:       text('user_id').references(() => users.id).notNull(),
  type:         text('type').notNull(), // SEND | RECEIVE | DEPOSIT_SAVING | CASHU_OUT | CASHU_IN
  amountSats:   integer('amount_sats').notNull(),
  memo:         text('memo').default(''),
  bolt11:       text('bolt11').default(''),
  status:       text('status').notNull().default('PENDING'), // PENDING | COMPLETED | FAILED
  createdAt:    timestamp('created_at').defaultNow().notNull(),
});

// ─── Inferred TypeScript types from schema ───────────────────────────────────
export type DbUser        = typeof users.$inferSelect;
export type NewDbUser     = typeof users.$inferInsert;
export type DbSavings     = typeof savings.$inferSelect;
export type NewDbSavings  = typeof savings.$inferInsert;
export type DbTransaction = typeof transactions.$inferSelect;
export type NewDbTransaction = typeof transactions.$inferInsert;
