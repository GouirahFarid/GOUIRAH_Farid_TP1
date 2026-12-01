export type User = {
  id: number;
  name: string;
  username: string;
  email: string;
};

export type Product = {
  id: number;
  name: string;
  stock: number;
};

export type Status = "preparing" | "shipped" | "delivered" | "cancelled";

export type Order = {
  id: number;
  userId: User["id"];
  productId: Product["id"];
  quantity: number;
  status: Status;
  createdAt: string;
};

export type EventName = "order-created" | "order-status" | "order-cancelled" | "stock-changed";

export type AppEvent = {
  id: number;
  name: EventName;
  orderId: Order["id"] | null;
  data: Order | Product;
};

export type Database = {
  users: User[];
  products: Product[];
  orders: Order[];
  shippedAt: Record<string, string>;
  events: AppEvent[];
  lastEventId: number;
};

export const isFinal = (status: Status) => status === "delivered" || status === "cancelled";
