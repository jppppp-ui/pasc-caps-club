-- PASC CAPS CLUB · Esquema de base de datos (PostgreSQL 14+)
-- Idempotente: se puede ejecutar varias veces sin perder datos.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ───────────────────────── Usuarios y sesiones ─────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role            text NOT NULL CHECK (role IN ('owner','admin','customer')),
  full_name       text NOT NULL,
  email           text UNIQUE,
  phone           text UNIQUE,
  password_hash   text NOT NULL,
  active          boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  last_login_at   timestamptz
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL,
  user_agent  text
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS login_attempts (
  id          bigserial PRIMARY KEY,
  identifier  text NOT NULL,
  success     boolean NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_attempts_idx ON login_attempts(identifier, created_at DESC);

-- ───────────────────────── Configuración ─────────────────────────
CREATE TABLE IF NOT EXISTS settings (
  key         text PRIMARY KEY,
  value       jsonb NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  updated_by  uuid REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS levels (
  rank         int PRIMARY KEY CHECK (rank BETWEEN 1 AND 5),
  name         text NOT NULL,
  tagline      text NOT NULL DEFAULT '',
  min_points   int  NOT NULL CHECK (min_points >= 0),
  color        text NOT NULL,          -- color principal de la tarjeta
  accent       text NOT NULL,          -- color secundario / brillo
  benefits     text[] NOT NULL DEFAULT '{}',
  updated_at   timestamptz NOT NULL DEFAULT now(),
  updated_by   uuid REFERENCES users(id)
);

-- ───────────────────────── Imágenes ─────────────────────────
CREATE TABLE IF NOT EXISTS images (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mime        text NOT NULL,
  data        bytea NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  created_by  uuid REFERENCES users(id)
);

-- ───────────────────────── Clientes ─────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  code             text NOT NULL UNIQUE,
  full_name        text NOT NULL,
  phone            text NOT NULL UNIQUE,
  email            text,
  active           boolean NOT NULL DEFAULT true,
  points_balance   int NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  lifetime_points  int NOT NULL DEFAULT 0 CHECK (lifetime_points >= 0),
  total_spent      numeric(12,2) NOT NULL DEFAULT 0,
  purchases_count  int NOT NULL DEFAULT 0,
  level_seen_rank  int NOT NULL DEFAULT 1,
  notes            text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  created_by       uuid REFERENCES users(id),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS customers_name_idx ON customers (lower(full_name));
CREATE INDEX IF NOT EXISTS customers_created_idx ON customers (created_at DESC);

-- ───────────────────────── Compras ─────────────────────────
CREATE TABLE IF NOT EXISTS purchases (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     uuid NOT NULL REFERENCES customers(id),
  amount          numeric(12,2) NOT NULL CHECK (amount > 0),
  points_awarded  int NOT NULL DEFAULT 0 CHECK (points_awarded >= 0),
  awards_points   boolean NOT NULL DEFAULT true,
  money_per_point numeric(12,2) NOT NULL,
  ticket_ref      text,
  idempotency_key text NOT NULL UNIQUE,
  notes           text,
  status          text NOT NULL DEFAULT 'valid' CHECK (status IN ('valid','voided')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  created_by      uuid NOT NULL REFERENCES users(id),
  voided_at       timestamptz,
  voided_by       uuid REFERENCES users(id),
  void_reason     text
);
CREATE UNIQUE INDEX IF NOT EXISTS purchases_ticket_uniq ON purchases (upper(ticket_ref)) WHERE ticket_ref IS NOT NULL AND status = 'valid';
CREATE INDEX IF NOT EXISTS purchases_customer_idx ON purchases (customer_id, created_at DESC);

-- ───────────────────────── Recompensas y canjes ─────────────────────────
CREATE TABLE IF NOT EXISTS rewards (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text NOT NULL,
  description     text NOT NULL DEFAULT '',
  image_id        uuid REFERENCES images(id),
  points_cost     int NOT NULL CHECK (points_cost > 0),
  min_level_rank  int NOT NULL DEFAULT 1 CHECK (min_level_rank BETWEEN 1 AND 5),
  starts_at       date,
  ends_at         date,
  stock           int CHECK (stock IS NULL OR stock >= 0),
  active          boolean NOT NULL DEFAULT true,
  deleted_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  created_by      uuid REFERENCES users(id),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS redemptions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code          text NOT NULL UNIQUE,
  customer_id   uuid NOT NULL REFERENCES customers(id),
  reward_id     uuid NOT NULL REFERENCES rewards(id),
  reward_name   text NOT NULL,
  points_spent  int NOT NULL CHECK (points_spent > 0),
  status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','validated','cancelled')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  created_by    uuid REFERENCES users(id),
  resolved_at   timestamptz,
  resolved_by   uuid REFERENCES users(id),
  cancel_reason text
);
CREATE INDEX IF NOT EXISTS redemptions_customer_idx ON redemptions (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS redemptions_status_idx ON redemptions (status, created_at DESC);

-- ───────────────────────── Libro de puntos (inmutable) ─────────────────────────
CREATE TABLE IF NOT EXISTS point_movements (
  id             bigserial PRIMARY KEY,
  customer_id    uuid NOT NULL REFERENCES customers(id),
  type           text NOT NULL CHECK (type IN ('purchase','purchase_void','manual_add','manual_deduct','correction','redemption','redemption_refund')),
  points         int NOT NULL,
  affects_level  boolean NOT NULL,
  balance_after  int NOT NULL,
  lifetime_after int NOT NULL,
  purchase_id    uuid REFERENCES purchases(id),
  redemption_id  uuid REFERENCES redemptions(id),
  reverses_id    bigint REFERENCES point_movements(id),
  reason         text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  created_by     uuid REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS movements_customer_idx ON point_movements (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS movements_created_idx ON point_movements (created_at DESC);

-- El historial de puntos no se puede editar ni borrar: las correcciones son movimientos nuevos.
CREATE OR REPLACE FUNCTION forbid_movement_changes() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'El historial de puntos es inmutable';
END; $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS point_movements_immutable ON point_movements;
CREATE TRIGGER point_movements_immutable BEFORE UPDATE OR DELETE ON point_movements
  FOR EACH ROW EXECUTE FUNCTION forbid_movement_changes();

-- ───────────────────────── Promociones ─────────────────────────
CREATE TABLE IF NOT EXISTS promotions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title           text NOT NULL,
  description     text NOT NULL DEFAULT '',
  image_id        uuid REFERENCES images(id),
  old_price       numeric(12,2),
  promo_price     numeric(12,2),
  category        text NOT NULL CHECK (category IN ('gorras','perfumes','ropa','tenis','accesorios')),
  min_level_rank  int NOT NULL DEFAULT 1 CHECK (min_level_rank BETWEEN 1 AND 5),
  starts_at       date NOT NULL,
  ends_at         date NOT NULL,
  active          boolean NOT NULL DEFAULT true,
  deleted_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  created_by      uuid REFERENCES users(id),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at >= starts_at)
);

-- ───────────────────────── Notificaciones ─────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id           bigserial PRIMARY KEY,
  customer_id  uuid NOT NULL REFERENCES customers(id),
  type         text NOT NULL,
  title        text NOT NULL,
  body         text NOT NULL DEFAULT '',
  dedupe_key   text UNIQUE,
  read_at      timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_customer_idx ON notifications (customer_id, created_at DESC);

-- ───────────────────────── Bitácora administrativa ─────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id          bigserial PRIMARY KEY,
  actor_id    uuid REFERENCES users(id),
  action      text NOT NULL,
  entity      text NOT NULL,
  entity_id   text,
  details     jsonb NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_created_idx ON audit_log (created_at DESC);

-- ───────────────────────── Valores iniciales de configuración ─────────────────────────
INSERT INTO settings (key, value) VALUES
  ('money_per_point', '100'),
  ('points_per_block', '3'),
  ('near_reward_percent', '80'),
  ('currency', '"MXN"'),
  ('slogan', '"Comprar tiene recompensas"'),
  ('allow_self_signup', 'true')
ON CONFLICT (key) DO NOTHING;

INSERT INTO levels (rank, name, tagline, min_points, color, accent, benefits) VALUES
  (1, 'MEMBER',  'Cliente registrado',   0,   '#1c1c1f', '#8a8a93', ARRAY['Acumula 3 puntos por cada $100 MXN','Acceso a PROMOS DE LA SEMANA','Recompensas de nivel MEMBER']),
  (2, 'SILVER',  'Cliente frecuente',    25,  '#3d4048', '#d9dde3', ARRAY['Todo lo de MEMBER','Promociones exclusivas SILVER','Preventas de nuevos drops: Barbas, Dandy, JC y más']),
  (3, 'GOLD',    'Cliente destacado',    60,  '#2a2213', '#d4af37', ARRAY['Todo lo de SILVER','Stickers exclusivos PASC CAPS']),
  (4, 'PREMIUM', 'Cliente preferencial', 120, '#2a0a0c', '#e5242c', ARRAY['Todo lo de GOLD','Envío gratis o con descuento según tu zona','Oportunidad de ganar regalos cada mes en todos los productos']),
  (5, 'VIP',     'Cliente exclusivo',    250, '#0a0a0a', '#ff2d37', ARRAY['Todo lo de PREMIUM','Acceso exclusivo al grupo de mayoreo','Regalo garantizado en productos seleccionados','Apartado VIP: separa cualquier producto sin costo por 7 días'])
ON CONFLICT (rank) DO NOTHING;

-- Fecha de hoy en hora de México (vigencias de promociones y recompensas)
CREATE OR REPLACE FUNCTION mx_today() RETURNS date AS $$
  SELECT (now() AT TIME ZONE 'America/Mexico_City')::date
$$ LANGUAGE sql STABLE;

-- v2: regla "por cada $X MXN se otorgan Y puntos" (se registra en cada compra)
ALTER TABLE purchases ADD COLUMN IF NOT EXISTS points_per_block int NOT NULL DEFAULT 1;
INSERT INTO settings (key, value) VALUES ('points_per_block', '3') ON CONFLICT (key) DO NOTHING;
