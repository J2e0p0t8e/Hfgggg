import { relations } from "drizzle-orm/relations";
import { users, savings, transactions } from "./schema";

export const savingsRelations = relations(savings, ({one}) => ({
	user: one(users, {
		fields: [savings.userId],
		references: [users.id]
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	savings: many(savings),
	transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({one}) => ({
	user: one(users, {
		fields: [transactions.userId],
		references: [users.id]
	}),
}));