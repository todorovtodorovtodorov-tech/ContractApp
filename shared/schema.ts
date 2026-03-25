import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ─── Contracts ────────────────────────────────────────────────────────────────

export const contracts = sqliteTable("contracts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  counterparty: text("counterparty").notNull(),
  subject: text("subject").notNull(),
  price: real("price").notNull().default(0),
  status: text("status").notNull().default("draft"),
  notes: text("notes"),
});

export const insertContractSchema = createInsertSchema(contracts).omit({ id: true });
export type InsertContract = z.infer<typeof insertContractSchema>;
export type Contract = typeof contracts.$inferSelect;

export const CONTRACT_STATUSES = [
  "draft",
  "on_approval",
  "on_signing",
  "signed",
  "advance_received",
  "final_payment_received",
  "fulfilled",
] as const;

export type ContractStatus = typeof CONTRACT_STATUSES[number];

// ─── Invoices ─────────────────────────────────────────────────────────────────

export const invoices = sqliteTable("invoices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  from: text("from").notNull(),
  description: text("description").notNull(),
  amount: real("amount").notNull().default(0),
  paid: integer("paid", { mode: "boolean" }).notNull().default(false),
  notes: text("notes"),
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true });
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoices.$inferSelect;

// ─── Tasks ────────────────────────────────────────────────────────────────────

export const tasks = sqliteTable("tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  description: text("description").notNull(),
  deadline: text("deadline"),
  status: text("status").notNull().default("pending"),
  priority: text("priority").notNull().default("normal"),
  notes: text("notes"),
});

export const insertTaskSchema = createInsertSchema(tasks).omit({ id: true });
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;

export const TASK_STATUSES = ["pending", "in_progress", "done", "cancelled"] as const;
export type TaskStatus = typeof TASK_STATUSES[number];

export const TASK_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type TaskPriority = typeof TASK_PRIORITIES[number];
