import type { Response } from "express";
import type { AppEvent, Database, Order } from "./types.js";

type Client = { res: Response; orderId: Order["id"] | null };

const clients = new Set<Client>();

const format = (id: number, name: string, payload: unknown) =>
  `id: ${id}\nevent: ${name}\ndata: ${JSON.stringify(payload)}\n\n`;

export function openStream(res: Response, data: Database, order: Order | null): void {
  if (res.closed) return;

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();
  if (order) res.write(format(data.lastEventId, "order-snapshot", order));

  const client: Client = { res, orderId: order ? order.id : null };
  clients.add(client);
  console.log(`Abonnés : ${clients.size}`);

  res.on("close", () => {
    clients.delete(client);
    console.log(`Abonnés : ${clients.size}`);
  });
}

export function broadcast(event: AppEvent): void {
  for (const { res, orderId } of clients) {
    if (orderId !== null && orderId !== event.orderId) continue;
    res.write(format(event.id, event.name, event.data));
  }
}
