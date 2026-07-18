CREATE TABLE IF NOT EXISTS profiles (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  goal INTEGER NOT NULL DEFAULT 4,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO profiles (id, name, city, goal)
VALUES (1, '', '', 4);

INSERT OR IGNORE INTO actions (code, title, points)
VALUES
  ('Douche courte', 'Reduire sa douche de 2 minutes', 10),
  ('Trajet doux', 'Faire un trajet a pied ou a velo', 15),
  ('Objet repare', 'Reparer ou donner un objet', 12),
  ('Dechets ramasses', 'Ramasser 5 dechets dehors', 8),
  ('Repas vegetal', 'Manger un repas vegetal', 14),
  ('Graine plantee', 'Planter une graine locale', 16);
