# TP noté 1 - Suivi de commandes en direct (SSE)

GOUIRAH Farid - ESGI - Web Temps Réel

Dépôt Git : https://github.com/GouirahFarid/GOUIRAH_Farid_TP1

Petite boutique en ligne : on passe des commandes avec l'API REST et on suit leur statut en direct avec les Server-Sent Events.

## Lancer le projet

Il faut seulement Docker :

```bash
docker compose up --build -d
```

Le site est sur http://localhost:3000

- Accueil (produits, commandes, formulaire) : http://localhost:3000
- Suivi d'une commande : http://localhost:3000/suivi.html?id=1

Les données sont dans un volume Docker, donc elles restent après un redémarrage. Pour repartir de zéro :

```bash
docker compose down -v
```

Sans Docker (il faut Node.js 24.14 ou plus) :

```bash
npm install
npm run dev
```

## Technos

Node.js 24, Express 5, TypeScript, node-json-db, HTML et JavaScript simple.

## API

| Route | Description | Codes |
|-------|-------------|-------|
| `GET /users` | liste des clients | 200 |
| `GET /products` | liste des produits avec leur stock | 200 |
| `GET /orders` | liste des commandes | 200 |
| `GET /orders/:id` | une commande | 200, 404 |
| `POST /orders` | créer une commande | 201, 400, 404, 409 |
| `PATCH /orders/:id` | changer le statut ou annuler | 200, 400, 404, 409 |
| `GET /events` | flux SSE de toutes les commandes et du stock | 200 |
| `GET /orders/:id/events` | flux SSE d'une seule commande | 200, 204, 404 |

Les erreurs sont en JSON : `{ "error": "Stock insuffisant" }`

### Créer une commande

```bash
curl -X POST http://localhost:3000/orders -H "Content-Type: application/json" -d '{"userId": 1, "productId": 2, "quantity": 1}'
```

- 400 : un champ manque ou n'est pas un entier positif, ou le JSON est mal écrit
- 404 : le client ou le produit n'existe pas
- 409 : pas assez de stock

### Changer le statut

```bash
curl -X PATCH http://localhost:3000/orders/1 -H "Content-Type: application/json" -d '{"status": "shipped"}'
```

Changements possibles :

- `preparing` vers `shipped`
- `preparing` vers `cancelled` (le stock est rendu)
- `shipped` vers `delivered` (fait tout seul au bout de 20 secondes)

- 400 : le statut n'existe pas, ou le JSON est mal écrit
- 404 : la commande n'existe pas
- 409 : le changement n'est pas autorisé

### Événements SSE

```bash
curl -N http://localhost:3000/events
curl -N http://localhost:3000/orders/1/events
```

| Événement | Quand | Contenu |
|-----------|-------|---------|
| `order-created` | une commande est créée | la commande |
| `order-status` | une commande est expédiée ou livrée | la commande |
| `order-cancelled` | une commande est annulée | la commande |
| `stock-changed` | le stock d'un produit change | le produit |
| `order-snapshot` | première connexion au flux d'une commande | la commande |

Le flux d'une commande envoie seulement les événements de cette commande. Si la commande est déjà terminée, il envoie son état puis se ferme. À la reconnexion, il répond 204 s'il n'y a plus rien à envoyer.

## Ce qui est fait

- [x] F1 : produits, clients et commandes stockés avec JsonDB
- [x] F2 : création de commande et contrôle du stock
- [x] F3 : changement de statut dans l'ordre
- [x] F4 : annulation et retour du stock
- [x] F5 : livraison automatique après 20 secondes, même si le serveur redémarre
- [x] F6 : API REST documentée
- [x] F7 : diffusion SSE des commandes et du stock
- [x] F8 : abonné retiré quand il quitte la page
- [x] F9 : page de suivi en direct
- [x] F10 : tri des événements fait par le serveur

Bonus :

- [x] B1 : événements manqués renvoyés grâce à `Last-Event-ID`
- [x] B2 : fin du flux quand la commande est livrée ou annulée
- [x] B3 : reconnexion après 5 secondes avec `retry`
- [x] B4 : ping toutes les 15 secondes
