import express from "express";
import { initDb, transaction } from "./db.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));

app.get("/users", async (_req, res) => {
  res.json(await transaction((data) => data.users));
});

app.get("/products", async (_req, res) => {
  res.json(await transaction((data) => data.products));
});

await initDb();

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
