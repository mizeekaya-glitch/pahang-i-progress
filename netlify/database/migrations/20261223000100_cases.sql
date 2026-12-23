CREATE TABLE IF NOT EXISTS pilot_cases (
 id uuid PRIMARY KEY,
 payload text NOT NULL CHECK (char_length(payload) <= 65000),
 expires timestamptz NOT NULL DEFAULT (now()+interval '7 days')
);
CREATE INDEX IF NOT EXISTS expiry_idx ON pilot_cases(expires);
