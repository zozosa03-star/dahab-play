-- Owner-configurable reward points for each published app or game.
ALTER TABLE apps ADD COLUMN points_reward INTEGER NOT NULL DEFAULT 2;
