import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { insertContractSchema, insertInvoiceSchema, insertTaskSchema } from "@shared/schema";

export function registerRoutes(httpServer: Server, app: Express): Server {
  // ─── Contracts ──────────────────────────────────────────────────────────────
  app.get("/api/contracts", (_req, res) => {
    res.json(storage.getContracts());
  });

  app.post("/api/contracts", (req, res) => {
    const parsed = insertContractSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const item = storage.createContract(parsed.data);
    res.status(201).json(item);
  });

  app.patch("/api/contracts/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const parsed = insertContractSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const item = storage.updateContract(id, parsed.data);
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json(item);
  });

  app.delete("/api/contracts/:id", (req, res) => {
    storage.deleteContract(parseInt(req.params.id));
    res.status(204).send();
  });

  // ─── Invoices ───────────────────────────────────────────────────────────────
  app.get("/api/invoices", (_req, res) => {
    res.json(storage.getInvoices());
  });

  app.post("/api/invoices", (req, res) => {
    const parsed = insertInvoiceSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const item = storage.createInvoice(parsed.data);
    res.status(201).json(item);
  });

  app.patch("/api/invoices/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const parsed = insertInvoiceSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const item = storage.updateInvoice(id, parsed.data);
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json(item);
  });

  app.delete("/api/invoices/:id", (req, res) => {
    storage.deleteInvoice(parseInt(req.params.id));
    res.status(204).send();
  });

  // ─── Tasks ──────────────────────────────────────────────────────────────────
  app.get("/api/tasks", (_req, res) => {
    res.json(storage.getTasks());
  });

  app.post("/api/tasks", (req, res) => {
    const parsed = insertTaskSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const item = storage.createTask(parsed.data);
    res.status(201).json(item);
  });

  app.patch("/api/tasks/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const parsed = insertTaskSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const item = storage.updateTask(id, parsed.data);
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json(item);
  });

  app.delete("/api/tasks/:id", (req, res) => {
    storage.deleteTask(parseInt(req.params.id));
    res.status(204).send();
  });

  return httpServer;
}
