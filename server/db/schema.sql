-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS inquiries (
  id          SERIAL PRIMARY KEY,
  name        TEXT        NOT NULL,
  email       TEXT        NOT NULL,
  phone       TEXT,
  bottles     INTEGER,
  message     TEXT        NOT NULL,
  is_read     BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One row only: the one vinegar. Price is in centavos (₱250.00 = 25000).
CREATE TABLE IF NOT EXISTS product (
  id           INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name         TEXT    NOT NULL,
  price_centavos INTEGER NOT NULL DEFAULT 0 CHECK (price_centavos >= 0),
  size         TEXT    NOT NULL DEFAULT '',
  description  TEXT    NOT NULL DEFAULT '',
  ingredients  TEXT    NOT NULL DEFAULT '',
  in_stock     BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO product (id, name) VALUES (1, 'Signature Vinegar')
ON CONFLICT (id) DO NOTHING;
