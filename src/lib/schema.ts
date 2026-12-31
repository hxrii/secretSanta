/** Runs on every cold start, so each statement must be safe to repeat. */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id             serial PRIMARY KEY,
  username       text NOT NULL,
  password_hash  text NOT NULL,
  role           text NOT NULL DEFAULT 'member' CHECK (role IN ('santa', 'member')),
  avatar         text,
  interests      text[] NOT NULL DEFAULT '{}',
  colours        text[] NOT NULL DEFAULT '{}',
  last_login     timestamptz,
  failed_logins  int NOT NULL DEFAULT 0,
  last_failed_at timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_key ON users (lower(username));
CREATE UNIQUE INDEX IF NOT EXISTS users_one_santa ON users (role) WHERE role = 'santa';

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id    int NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS assignments (
  giver_id    int PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  receiver_id int NOT NULL UNIQUE REFERENCES users ON DELETE CASCADE,
  opened      boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS messages (
  id         serial PRIMARY KEY,
  user_id    int REFERENCES users ON DELETE SET NULL,
  username   text NOT NULL,
  is_santa   boolean NOT NULL DEFAULT false,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS timer (
  id      int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  label   text NOT NULL,
  ends_at timestamptz NOT NULL
);

-- Games: one hidden secret per game and round, one row per player and round. What the JSON holds is up to each game.
CREATE TABLE IF NOT EXISTS game_rounds (
  game   text NOT NULL,
  round  int NOT NULL,
  secret jsonb NOT NULL,
  PRIMARY KEY (game, round)
);

CREATE TABLE IF NOT EXISTS game_plays (
  game        text NOT NULL,
  round       int NOT NULL,
  user_id     int NOT NULL REFERENCES users ON DELETE CASCADE,
  progress    jsonb NOT NULL,
  score       int,
  started_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  PRIMARY KEY (game, round, user_id),
  FOREIGN KEY (game, round) REFERENCES game_rounds ON DELETE CASCADE
);

-- Added later, so existing databases gain them too
ALTER TABLE users ADD COLUMN IF NOT EXISTS typing_at timestamptz;
-- Remembers it once Santa has cleared the messages themselves
ALTER TABLE users ADD COLUMN IF NOT EXISTS has_chatted boolean NOT NULL DEFAULT false;
ALTER TABLE timer ADD COLUMN IF NOT EXISTS started_at timestamptz;
`;
