# Nook: e-commerce store built with NestJS

A store built with NestJS 12, TypeORM (PostgreSQL), Handlebars and React.

## Features

| Requirement | Where it lives |
| --- | --- |
| Signup | `src/auth` (`GET/POST /signup`), passwords hashed with bcrypt |
| Login / logout | `src/auth` (`/login`, `POST /logout`), session cookie, new session on login |
| Navbar | `views/partials/navbar.hbs` (shows user name, cart count, login state) |
| Hero section | top of `views/home.hbs` |
| Product listing | `src/products` and `client/main.jsx` (React search, category filter, sorting with state hooks) |
| Reviews | `src/reviews` and `views/product.hbs` (1 to 5 stars, one review per user per product) |
| Add product to cart | `POST /cart/add` from listing cards and the product page |
| Display cart | `GET /cart` with line totals, shipping and order total |
| Edit cart | `POST /cart/update` (change quantity, 0 removes) and `POST /cart/remove` |
| Checkout | `GET/POST /checkout`, then `GET /orders/:id` confirmation |

Also included: CSRF protection on every form, stock checks (a transaction prevents two buyers taking the last unit), and error pages.

## NestJS request flow

Every request passes through the full NestJS lifecycle: **middleware, guards, interceptors, pipes, controller, service, interceptors again, and exception filters**. Each stage is implemented in this project, and each one logs a line to the console so you can watch a request move through them.

| Stage | In this project |
| --- | --- |
| Middleware | `RequestContextMiddleware`, `LocalsMiddleware` |
| Guards | `CsrfGuard` and `RolesGuard` (global), `AuthGuard` (store pages), `ApiAuthGuard` (JSON API) |
| Interceptors | `LoggingInterceptor` (global), `TransformInterceptor` and `RequestTimingInterceptor` (JSON API) |
| Pipes | `TrimStringsPipe` and `ValidationPipe` with DTOs (global), `SortKeyPipe`, `ParsePositiveIntPipe` and `ParseIntPipe` (parameter) |
| Exception filters | `ApiExceptionFilter` (JSON API), `ViewExceptionFilter` (global) |

The `/api` endpoints use a demo bearer token and `x-user-role` header. The role header is only for this lab; replace it with real authentication before production. API requests also return `X-Response-Time`.

See [docs/REQUEST_FLOW.md](docs/REQUEST_FLOW.md) for the diagram, the file for every stage and real trace output.

## Run it

Requires Node 20.19 or newer and PostgreSQL.

```bash
createdb ecommerce
copy .env.example .env
# Set PostgreSQL credentials and a strong SESSION_SECRET in .env.
npm install
npm run build
npm run start:prod        # http://localhost:3000
```

For development with auto-reload: `npm run start:dev`. The start scripts build the React catalog bundle before launching NestJS.

On startup the app runs `src/database/schema.sql` to create missing PostgreSQL tables. An empty database is seeded with 12 sample products and reviews. The API also creates one internal demo customer for cart, order, and review requests.

## Run with Docker

Docker Engine and the Docker Compose plugin are required. Create a root `.env` file from `.env.example`, set a database password, and replace `SESSION_SECRET` and `API_DEMO_TOKEN` with strong unique values. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` if you want an admin account created on first start.

```bash
docker compose up --build -d
docker compose logs -f app
```

The store is available at `http://localhost:3000`. PostgreSQL data is kept in the `postgres_data` named volume; `docker compose down` does not remove it. Back up this volume/database regularly. The application container runs as the non-root `node` user.

## CI/CD deployment

`.github/workflows/deploy.yml` runs `npm ci`, the production build, and a Docker image build for pull requests to `main`. Merges/pushes to `main` publish an immutable commit-tagged image and `latest` to GitHub Container Registry (GHCR), then deploy the commit-tagged image to a Linux host over SSH using Docker Compose.

To enable deployment:

1. Prepare a Linux host with Docker Engine and the Docker Compose plugin. Create the deployment directory and a `.env` file there with `DB_PASSWORD`, `SESSION_SECRET`, and `API_DEMO_TOKEN` set to non-default strong secrets. Optionally set `ADMIN_EMAIL` and `ADMIN_PASSWORD`. The production application requires non-demo session/API secrets.
2. Ensure the deployment SSH account can run Docker and write the deployment directory. Set the following repository Actions secrets:
   - `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PATH` (for example `/opt/nook-store`)
   - `DEPLOY_SSH_KEY` (private key for the deployment account)
   - `DEPLOY_KNOWN_HOSTS` (verified host-key line for the SSH server)
   - `GHCR_USER` and `GHCR_READ_TOKEN` (a GitHub identity and token with `read:packages` access to the published image)
3. If the repository's GHCR package is private, grant the token access to that package. The workflow publishes using the repository-scoped `GITHUB_TOKEN`.
4. Push or merge to `main`. The deploy job copies `compose.yaml`, pulls the image for that commit, and recreates the application while retaining the PostgreSQL volume.

Configure the GitHub `production` environment to require reviewer approval if deployments should be gated. The running app currently uses Express's in-memory session store, so sessions are lost on app restart; run a persistent session store before scaling to multiple app replicas. The lab JSON API's role-header authentication is also not suitable for a public production API.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port to listen on |
| `DATABASE_URL` | unset | Optional PostgreSQL connection URL; when set, overrides the individual `DB_*` values |
| `DB_HOST`, `DB_PORT` | `localhost`, `5432` | PostgreSQL server |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | `postgres`, empty, `ecommerce` | PostgreSQL credentials and database |
| `SESSION_SECRET` | dev-only value | Signs session cookies. **Required** when `NODE_ENV=production` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `admin@nook.local`, `admin12345` outside production | Store admin login, created on first start. In production nothing is created unless both are set |
| `API_DEMO_TOKEN` | `demo-token` | Bearer token for the lab JSON API; replace with real authentication before production |
| `FLOW_TRACE` | on outside production | Set to `false` to silence the per-request flow log |

## JSON API

Every `/api` request requires these headers:

```http
Authorization: Bearer demo-token
x-user-role: customer
```

Use `x-user-role: admin` for product create, update, and delete. The token can be changed with `API_DEMO_TOKEN`. The role header is deliberately a demonstration, not production authentication; production startup refuses the default demo token. All API responses use the `{ success, data, meta }` envelope; errors use `{ success: false, error, meta }`.

| Method | Endpoint | Role | Purpose |
| --- | --- | --- | --- |
| GET | `/api/products` | customer | List products |
| GET | `/api/products/:id` | customer | Get a product |
| POST | `/api/products` | admin | Add a product |
| PUT | `/api/products/:id` | admin | Update supplied product fields |
| DELETE | `/api/products/:id` | admin | Delete a product |
| GET | `/api/cart` | customer | View the demo customer's cart |
| POST | `/api/cart` | customer | Add an item |
| DELETE | `/api/cart/:id` | customer | Remove a cart item |
| GET | `/api/orders` | customer | View the demo customer's orders |
| POST | `/api/orders` | customer | Place an order from the cart |
| GET | `/api/reviews` | customer | View reviews |
| POST | `/api/reviews` | customer | Add or update a review |

API-created products require `name` and `price`; `description`, `category`, `stock`, `emoji`, and `color` are optional. Example:

```bash
curl http://localhost:3000/api/products \
  -H "Authorization: Bearer demo-token" \
  -H "x-user-role: customer"

curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer demo-token" \
  -H "x-user-role: admin" \
  -H "Content-Type: application/json" \
  -d '{"name":"Bluetooth Speaker","price":49.99}'

curl -X POST http://localhost:3000/api/cart \
  -H "Authorization: Bearer demo-token" \
  -H "x-user-role: customer" \
  -H "Content-Type: application/json" \
  -d '{"productId":1,"quantity":2}'

curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer demo-token" \
  -H "x-user-role: customer" \
  -H "Content-Type: application/json" \
  -d '{"customer":"Demo Customer"}'
```

## Project layout

```
src/
  main.ts                  app setup: sessions, views, static files
  app.module.ts            database config, middleware, and the global guards, interceptor, pipes and filter
  auth/ users/             signup, login, user entity
  products/                product entity, listing, detail page, seed data
  reviews/                 review entity and posting
  cart/                    cart items and cart operations
  orders/                  checkout, orders, order items
  admin/                   admin-only product page (RolesGuard)
  api/                     JSON API (TransformInterceptor, ApiExceptionFilter)
  database/schema.sql      PostgreSQL tables created at application startup
  common/                  middleware, guards, interceptors, pipes, filters, helpers
client/main.jsx            React catalog with stateful search, filters and sorting
docs/REQUEST_FLOW.md       the request flow explained, with real traces
views/                     Handlebars templates (partials/ for navbar, cards)
public/css/style.css       all styling
```

## Notes and limits

- Prices are stored in cents. Shipping is $5.99, free on orders of $100 or more (`src/common/pricing.ts`).
- Payment is simulated: "Cash on delivery" or "Card (simulated)". No card details are collected and no payment gateway is connected.
- Sessions use the in-memory store, so users are logged out when the server restarts. Use a persistent store such as Redis for production.
- The app executes `src/database/schema.sql` at startup rather than using TypeORM schema synchronization. Move schema changes to migrations before production.
