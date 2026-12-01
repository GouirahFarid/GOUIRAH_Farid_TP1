import { JsonDB, Config } from "node-json-db";
import { broadcast } from "./sse.js";
import type { Database } from "./types.js";

const db = new JsonDB(new Config("data/db", true, true, "/"));

const seed: Database = {
  users: [
    { id: 1, name: "Ada Lovelace", username: "ada", email: "ada@esgi.fr" },
    { id: 2, name: "Alan Turing", username: "alan", email: "alan@esgi.fr" },
  ],
  products: [
    { id: 1, name: "Clavier", stock: 10 },
    { id: 2, name: "Souris", stock: 5 },
    { id: 3, name: "Écran", stock: 2 },
  ],
  orders: [],
  shippedAt: {},
  events: [],
  lastEventId: 0,
};

export async function initDb(): Promise<void> {
  if (await db.exists("/products")) return;
  await db.push("/", seed, true);
}

let queue: Promise<unknown> = Promise.resolve();

export function transaction<T>(fn: (data: Database) => T): Promise<T> {
  const run = async () => {
    const current = await db.getObject<Database>("/");
    const data = structuredClone(current);
    const before = data.lastEventId;
    const result = fn(data);
    if (data.lastEventId > before) {
      try {
        await db.push("/", data, true);
      } catch (err) {
        db.resetData(current);
        throw err;
      }
      data.events.filter((event) => event.id > before).forEach(broadcast);
    }
    return result;
  };
  const result = queue.then(run);
  queue = result.catch(() => {});
  return result;
}
