import express from "express";
import type { NextFunction, Request, Response } from "express";
import { initDb, transaction } from "./db.js";
import { HttpError } from "./errors.js";
import { changeStatus, createOrder, findOrder, resumeDeliveries } from "./orders.js";
import { openStream } from "./sse.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));

app.get("/users", async (_req, res) => {
  res.json(await transaction((data) => data.users));
});

app.get("/products", async (_req, res) => {
  res.json(await transaction((data) => data.products));
});

app.get("/orders", async (_req, res) => {
  res.json(await transaction((data) => data.orders));
});

app.get("/orders/:id", async (req, res) => {
  res.json(await transaction((data) => findOrder(data, Number(req.params.id))));
});

app.post("/orders", async (req, res) => {
  const body: unknown = req.body;
  res.status(201).json(await createOrder(body));
});

app.patch("/orders/:id", async (req, res) => {
  const body: unknown = req.body;
  res.json(await changeStatus(Number(req.params.id), body));
});

app.get("/events", async (req, res) => {
  await transaction((data) => openStream(req, res, data, null));
});

app.get("/orders/:id/events", async (req, res) => {
  await transaction((data) => openStream(req, res, data, findOrder(data, Number(req.params.id))));
});

app.use((_req, res) => {
  res.status(404).json({ error: "Route introuvable" });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  const status = err instanceof Error && "status" in err ? Number(err.status) : 500;
  if (status >= 400 && status < 500) {
    res.status(status).json({ error: "Requête invalide" });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Erreur serveur" });
});

await initDb();
await resumeDeliveries();

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));

process.on("SIGTERM", () => transaction(() => process.exit(0)));
