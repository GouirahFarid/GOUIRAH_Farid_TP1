const LABELS = {
  preparing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

const form = document.getElementById("form");
const message = document.getElementById("message");
const products = new Map();
const orders = new Map();
let version = 0;

const getJson = async (url) => (await fetch(url)).json();

function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

async function send(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  message.textContent = res.ok ? "" : json.error;
}

function renderProducts() {
  const items = [...products.values()].map((p) => element("li", `${p.name} : ${p.stock} en stock`));
  document.getElementById("products").replaceChildren(...items);
}

function statusButton(order, label, status) {
  const button = element("button", label);
  button.onclick = () => send("PATCH", `/orders/${order.id}`, { status });
  return button;
}

function renderOrders() {
  const items = [...orders.values()].map((order) => {
    const li = document.createElement("li");
    const link = element("a", `Commande #${order.id}`);
    link.href = `suivi.html?id=${order.id}`;
    const status = element("span", LABELS[order.status]);
    status.className = order.status;
    li.append(link, " ", status);
    if (order.status === "preparing") {
      li.append(" ", statusButton(order, "Expédier", "shipped"), statusButton(order, "Annuler", "cancelled"));
    }
    return li;
  });
  document.getElementById("orders").replaceChildren(...items);
}

function fillSelect(name, list) {
  form.elements[name].replaceChildren(...list.map((item) => new Option(item.name, item.id)));
}

async function load() {
  const start = version;
  const [productList, orderList] = await Promise.all([getJson("/products"), getJson("/orders")]);
  if (version !== start) return load();

  products.clear();
  orders.clear();
  for (const p of productList) products.set(p.id, p);
  for (const o of orderList) orders.set(o.id, o);
  renderProducts();
  renderOrders();
}

function updateOrder(e) {
  version++;
  const order = JSON.parse(e.data);
  orders.set(order.id, order);
  renderOrders();
}

let source;

function connect() {
  source = new EventSource("/events");
  source.onopen = load;
  for (const name of ["order-created", "order-status", "order-cancelled"]) {
    source.addEventListener(name, updateOrder);
  }
  source.addEventListener("stock-changed", (e) => {
    version++;
    const product = JSON.parse(e.data);
    products.set(product.id, product);
    renderProducts();
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  send("POST", "/orders", {
    userId: Number(form.elements.userId.value),
    productId: Number(form.elements.productId.value),
    quantity: Number(form.elements.quantity.value),
  });
});

window.addEventListener("pagehide", () => source?.close());
window.addEventListener("pageshow", (e) => {
  if (e.persisted) connect();
});

fillSelect("userId", await getJson("/users"));
fillSelect("productId", await getJson("/products"));
connect();
