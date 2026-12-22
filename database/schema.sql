PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS cars (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  year INTEGER NOT NULL CHECK (year BETWEEN 1950 AND 2100),
  km INTEGER NOT NULL CHECK (km >= 0),
  fuel TEXT NOT NULL,
  gear TEXT NOT NULL,
  category TEXT NOT NULL,
  image TEXT NOT NULL DEFAULT '',
  images_json TEXT NOT NULL DEFAULT '[]',
  description TEXT NOT NULL DEFAULT '',
  work_notes TEXT NOT NULL DEFAULT '',
  tag TEXT NOT NULL DEFAULT 'AUTOADRIAN',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS cars_public_listing ON cars(status, created_at DESC);

CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY CHECK (id = 'main'),
  data TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
<<<<<<< HEAD

=======

>>>>>>> 4b70bf8cc5d377ecf04e56c0f819e6e5084b03ae
