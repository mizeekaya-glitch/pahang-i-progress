CREATE TABLE IF NOT EXISTS application_drafts (
  locator text PRIMARY KEY,
  revision integer NOT NULL DEFAULT 1,
  payload text NOT NULL CHECK (char_length(payload) <= 65000),
  expires timestamptz NOT NULL DEFAULT (now()+interval '7 days')
);
CREATE INDEX IF NOT EXISTS draft_expiry_idx ON application_drafts(expires);
