import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import {
  contracts, invoices, tasks,
  type Contract, type InsertContract,
  type Invoice, type InsertInvoice,
  type Task, type InsertTask,
} from "@shared/schema";

const sqlite = new Database("data.db");
export const db = drizzle(sqlite);

// Auto-create tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS contracts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    counterparty TEXT NOT NULL,
    subject TEXT NOT NULL,
    price REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft',
    notes TEXT
  );
  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    "from" TEXT NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    paid INTEGER NOT NULL DEFAULT 0,
    notes TEXT
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    description TEXT NOT NULL,
    deadline TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    priority TEXT NOT NULL DEFAULT 'normal',
    notes TEXT
  );
`);

export interface IStorage {
  // Contracts
  getContracts(): Contract[];
  getContract(id: number): Contract | undefined;
  createContract(data: InsertContract): Contract;
  updateContract(id: number, data: Partial<InsertContract>): Contract | undefined;
  deleteContract(id: number): void;

  // Invoices
  getInvoices(): Invoice[];
  getInvoice(id: number): Invoice | undefined;
  createInvoice(data: InsertInvoice): Invoice;
  updateInvoice(id: number, data: Partial<InsertInvoice>): Invoice | undefined;
  deleteInvoice(id: number): void;

  // Tasks
  getTasks(): Task[];
  getTask(id: number): Task | undefined;
  createTask(data: InsertTask): Task;
  updateTask(id: number, data: Partial<InsertTask>): Task | undefined;
  deleteTask(id: number): void;
}

export const storage: IStorage = {
  // ─── Contracts ──────────────────────────────────────────────────────────────
  getContracts() {
    return db.select().from(contracts).all();
  },
  getContract(id) {
    return db.select().from(contracts).where(eq(contracts.id, id)).get();
  },
  createContract(data) {
    return db.insert(contracts).values(data).returning().get();
  },
  updateContract(id, data) {
    return db.update(contracts).set(data).where(eq(contracts.id, id)).returning().get();
  },
  deleteContract(id) {
    db.delete(contracts).where(eq(contracts.id, id)).run();
  },

  // ─── Invoices ───────────────────────────────────────────────────────────────
  getInvoices() {
    return db.select().from(invoices).all();
  },
  getInvoice(id) {
    return db.select().from(invoices).where(eq(invoices.id, id)).get();
  },
  createInvoice(data) {
    return db.insert(invoices).values(data).returning().get();
  },
  updateInvoice(id, data) {
    return db.update(invoices).set(data).where(eq(invoices.id, id)).returning().get();
  },
  deleteInvoice(id) {
    db.delete(invoices).where(eq(invoices.id, id)).run();
  },

  // ─── Tasks ──────────────────────────────────────────────────────────────────
  getTasks() {
    return db.select().from(tasks).all();
  },
  getTask(id) {
    return db.select().from(tasks).where(eq(tasks.id, id)).get();
  },
  createTask(data) {
    return db.insert(tasks).values(data).returning().get();
  },
  updateTask(id, data) {
    return db.update(tasks).set(data).where(eq(tasks.id, id)).returning().get();
  },
  deleteTask(id) {
    db.delete(tasks).where(eq(tasks.id, id)).run();
  },
};
