import {
  pgTable,
  text,
  integer,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

// ─── users ────────────────────────────────────────────────────────────────────
export const users = pgTable('users', {
  id:               text('id').primaryKey(),
  email:            text('email').unique().notNull(),
  name:             text('name').notNull().default(''),
  phone:            text('phone').notNull().default(''),
  lnbitsWalletId:   text('lnbits_wallet_id').default(''),
  lnbitsVaultKey:   text('lnbits_vault_key').default(''),
  lnurlAddress:     text('lnurl_address').default(''),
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
  lnbitsVaultKey:     text('lnbits_vault_key').default(''),
  status:             text('status').notNull().default('ACTIVE'),
  createdAt:          timestamp('created_at').defaultNow().notNull(),
});

// ─── transactions ─────────────────────────────────────────────────────────────
export const transactions = pgTable('transactions', {
  id:           uuid('id').defaultRandom().primaryKey(),
  userId:       text('user_id').references(() => users.id).notNull(),
  type:         text('type').notNull(),
  amountSats:   integer('amount_sats').notNull(),
  memo:         text('memo').default(''),
  bolt11:       text('bolt11').default(''),
  status:       text('status').notNull().default('PENDING'),
  createdAt:    timestamp('created_at').defaultNow().notNull(),
});

// ─── Inferred TypeScript types ────────────────────────────────────────────────
export type DbUser        = typeof users.$inferSelect;
export type NewDbUser     = typeof users.$inferInsert;
export type DbSavings     = typeof savings.$inferSelect;
export type NewDbSavings  = typeof savings.$inferInsert;
export type DbTransaction = typeof transactions.$inferSelect;
export type NewDbTransaction = typeof transactions.$inferInsert;
