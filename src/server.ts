import express from "express";
import { initDb, transaction } from "./db.js";
import { createOrder, findOrder } from "./orders.js";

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

await initDb();

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
