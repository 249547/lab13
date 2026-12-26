CREATE TABLE IF NOT EXISTS "users" (
  "id" SERIAL PRIMARY KEY,
  "name" character varying NOT NULL,
  "email" character varying NOT NULL UNIQUE,
  "passwordHash" character varying NOT NULL,
  "role" character varying NOT NULL DEFAULT 'customer',
  "createdAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "products" (
  "id" SERIAL PRIMARY KEY,
  "name" character varying NOT NULL,
  "description" text NOT NULL,
  "priceCents" integer NOT NULL,
  "category" character varying NOT NULL,
  "stock" integer NOT NULL,
  "emoji" character varying NOT NULL,
  "color" character varying NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "cart_items" (
  "id" SERIAL PRIMARY KEY,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "productId" integer NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "quantity" integer NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "IDX_cart_items_user_product" ON "cart_items" ("userId", "productId");

CREATE TABLE IF NOT EXISTS "orders" (
  "id" SERIAL PRIMARY KEY,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "status" character varying NOT NULL DEFAULT 'placed',
  "subtotalCents" integer NOT NULL,
  "shippingCents" integer NOT NULL,
  "totalCents" integer NOT NULL,
  "fullName" character varying NOT NULL,
  "phone" character varying NOT NULL,
  "address" character varying NOT NULL,
  "city" character varying NOT NULL,
  "postalCode" character varying NOT NULL DEFAULT '',
  "paymentMethod" character varying NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "order_items" (
  "id" SERIAL PRIMARY KEY,
  "orderId" integer NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "productId" integer NOT NULL,
  "name" character varying NOT NULL,
  "emoji" character varying NOT NULL,
  "unitPriceCents" integer NOT NULL,
  "quantity" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS "reviews" (
  "id" SERIAL PRIMARY KEY,
  "productId" integer NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "rating" integer NOT NULL,
  "comment" text NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "IDX_reviews_product_user" ON "reviews" ("productId", "userId");
