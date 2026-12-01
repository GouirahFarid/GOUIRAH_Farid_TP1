import type { Request, Response } from "express";
import { isFinal } from "./types.js";
import type { AppEvent, Database, Order } from "./types.js";

type Client = { res: Response; orderId: Order["id"] | null };

const RETRY_DELAY = 5_000;
const PING_DELAY = 15_000;

const clients = new Set<Client>();

const format = (id: number, name: string, payload: unknown) =>
  `id: ${id}\nevent: ${name}\ndata: ${JSON.stringify(payload)}\n\n`;

function readLastEventId(req: Request, data: Database): number | null {
  const header = req.get("Last-Event-ID");
  if (!header || !/^\d+$/.test(header)) return null;
  const id = Number(header);
  return id <= data.lastEventId ? id : null;
}

const concerns = (event: AppEvent, orderId: Client["orderId"]) => orderId === null || event.orderId === orderId;

export function openStream(req: Request, res: Response, data: Database, order: Order | null): void {
  if (res.closed) return;

  const orderId = order ? order.id : null;
  const finished = order !== null && isFinal(order.status);
  const lastEventId = readLastEventId(req, data);
  const missed = lastEventId === null
    ? []
    : data.events.filter((e) => e.id > lastEventId && concerns(e, orderId));

  if (finished && lastEventId !== null && missed.length === 0) {
    res.sendStatus(204);
    return;
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();
  res.write(`retry: ${RETRY_DELAY}\n\n`);

  if (order && lastEventId === null) res.write(format(data.lastEventId, "order-snapshot", order));
  for (const e of missed) res.write(format(e.id, e.name, e.data));

  if (finished) {
    res.end();
    return;
  }

  const client: Client = { res, orderId };
  clients.add(client);
  console.log(`Abonnés : ${clients.size}`);

  const ping = setInterval(() => {
    if (!res.writableEnded) res.write(": ping\n\n");
  }, PING_DELAY);

  res.on("close", () => {
    clearInterval(ping);
    clients.delete(client);
    console.log(`Abonnés : ${clients.size}`);
  });
}

export function broadcast(event: AppEvent): void {
  const finished = "status" in event.data && isFinal(event.data.status);

  for (const { res, orderId } of clients) {
    if (!concerns(event, orderId)) continue;
    res.write(format(event.id, event.name, event.data));
    if (finished && orderId !== null) res.end();
  }
}
