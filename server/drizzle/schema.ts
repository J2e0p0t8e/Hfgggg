import { pgTable, foreignKey, uuid, text, integer, timestamp, unique } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const savings = pgTable("savings", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	name: text().notNull(),
	emoji: text().default('🎯').notNull(),
	targetAmountSats: integer("target_amount_sats").notNull(),
	currentAmountSats: integer("current_amount_sats").default(0).notNull(),
	lockedUntil: timestamp("locked_until", { mode: 'string' }).notNull(),
	lnbitsWalletId: text("lnbits_wallet_id").default('),
	lnbitsVaultKey: text("lnbits_vault_key").default('),
	status: text().default('ACTIVE').notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "savings_user_id_users_id_fk"
		}),
]);

export const transactions = pgTable("transactions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	type: text().notNull(),
	amountSats: integer("amount_sats").notNull(),
	memo: text().default('),
	bolt11: text().default('),
	status: text().default('PENDING').notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "transactions_user_id_users_id_fk"
		}),
]);

export const users = pgTable("users", {
	id: text().primaryKey().notNull(),
	email: text().notNull(),
	name: text().default(').notNull(),
	phone: text().default(').notNull(),
	lnbitsWalletId: text("lnbits_wallet_id").default('),
	lnbitsVaultKey: text("lnbits_vault_key").default('),
	lnurlAddress: text("lnurl_address").default('),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("users_email_unique").on(table.email),
]);
