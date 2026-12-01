import { transaction } from "./db.js";
import { HttpError } from "./errors.js";
import type { Database, EventName, Order, Product, Status } from "./types.js";

const STATUSES: Status[] = ["preparing", "shipped", "delivered", "cancelled"];

const NEXT: Record<Status, Status[]> = {
  preparing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const isStatus = (value: unknown): value is Status => STATUSES.some((s) => s === value);

const isPositiveInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

function addEvent(data: Database, name: EventName, orderId: number | null, payload: Order | Product) {
  data.lastEventId++;
  data.events.push({ id: data.lastEventId, name, orderId, data: structuredClone(payload) });
}

export function findOrder(data: Database, id: number): Order {
  const order = data.orders.find((o) => o.id === id);
  if (!order) throw new HttpError(404, "Commande introuvable");
  return order;
}

export function createOrder(body: unknown): Promise<Order> {
  const { userId, productId, quantity } = (body ?? {}) as Record<string, unknown>;

  return transaction((data) => {
    if (!isPositiveInt(userId) || !isPositiveInt(productId) || !isPositiveInt(quantity)) {
      throw new HttpError(400, "userId, productId et quantity doivent être des entiers positifs");
    }
    if (!data.users.some((u) => u.id === userId)) throw new HttpError(404, "Client introuvable");

    const product = data.products.find((p) => p.id === productId);
    if (!product) throw new HttpError(404, "Produit introuvable");
    if (product.stock < quantity) throw new HttpError(409, "Stock insuffisant");

    product.stock -= quantity;
    const order: Order = {
      id: Math.max(0, ...data.orders.map((o) => o.id)) + 1,
      userId,
      productId,
      quantity,
      status: "preparing",
      createdAt: new Date().toISOString(),
    };
    data.orders.push(order);
    addEvent(data, "order-created", order.id, order);
    addEvent(data, "stock-changed", null, product);
    return order;
  });
}

function applyStatus(data: Database, order: Order, status: Status) {
  if (!NEXT[order.status].includes(status)) {
    throw new HttpError(409, `Passage de ${order.status} à ${status} impossible`);
  }
  order.status = status;

  if (status === "cancelled") {
    addEvent(data, "order-cancelled", order.id, order);
    const product = data.products.find((p) => p.id === order.productId);
    if (product) {
      product.stock += order.quantity;
      addEvent(data, "stock-changed", null, product);
    }
    return;
  }

  addEvent(data, "order-status", order.id, order);
}

export function changeStatus(id: number, body: unknown): Promise<Order> {
  const { status } = (body ?? {}) as Record<string, unknown>;

  return transaction((data) => {
    if (!isStatus(status)) throw new HttpError(400, "Statut invalide");
    const order = findOrder(data, id);
    applyStatus(data, order, status);
    return order;
  });
}
