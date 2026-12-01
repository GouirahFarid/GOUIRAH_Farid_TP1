const LABELS = {
  preparing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

const id = new URLSearchParams(location.search).get("id");
const statusText = document.getElementById("status");
const details = document.getElementById("details");

function render(order) {
  statusText.textContent = LABELS[order.status];
  statusText.className = order.status;

  const lines = [
    `Commande : #${order.id}`,
    `Produit : #${order.productId}`,
    `Quantité : ${order.quantity}`,
    `Passée le : ${new Date(order.createdAt).toLocaleString("fr-FR")}`,
  ];
  details.replaceChildren(...lines.map((line) => {
    const li = document.createElement("li");
    li.textContent = line;
    return li;
  }));
}

let source;

function connect() {
  source = new EventSource(`/orders/${encodeURIComponent(id)}/events`);
  for (const name of ["order-snapshot", "order-created", "order-status", "order-cancelled"]) {
    source.addEventListener(name, (e) => {
      const order = JSON.parse(e.data);
      render(order);
      if (order.status === "delivered" || order.status === "cancelled") source.close();
    });
  }
  source.onerror = () => {
    if (source.readyState === EventSource.CLOSED) statusText.textContent = "Commande introuvable";
  };
}

if (id) {
  connect();
  window.addEventListener("pagehide", () => source.close());
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) connect();
  });
} else {
  statusText.textContent = "Commande introuvable";
}
