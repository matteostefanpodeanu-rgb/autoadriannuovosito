// Keep older D1 installations compatible when a Worker version is deployed.
const pending = new WeakMap();

export function ensureCarSchema(db) {
  if (!pending.has(db)) {
    const preparation = prepare(db).catch(error => { pending.delete(db); throw error; });
    pending.set(db, preparation);
  }
  return pending.get(db);
}

async function prepare(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS cars (
    id TEXT PRIMARY KEY, brand TEXT NOT NULL, model TEXT NOT NULL,
    price INTEGER NOT NULL, year INTEGER NOT NULL, km INTEGER NOT NULL,
    fuel TEXT NOT NULL, gear TEXT NOT NULL, category TEXT NOT NULL,
    image TEXT NOT NULL DEFAULT '', images_json TEXT NOT NULL DEFAULT '[]',
    description TEXT NOT NULL DEFAULT '', work_notes TEXT NOT NULL DEFAULT '',
    tag TEXT NOT NULL DEFAULT 'AUTOADRIANMOTORS', status TEXT NOT NULL DEFAULT 'published',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`).run();
  const columns = async () => new Set((await db.prepare('PRAGMA table_info(cars)').all()).results.map(row => row.name));
  const existing = await columns();
  for (const [name, definition] of [['work_notes', "TEXT NOT NULL DEFAULT ''"], ['images_json', "TEXT NOT NULL DEFAULT '[]'"]]) {
    if (existing.has(name)) continue;
    try { await db.prepare(`ALTER TABLE cars ADD COLUMN ${name} ${definition}`).run(); }
    catch (error) {
      // Another Worker isolate may have added the same column concurrently.
      if (!(await columns()).has(name)) throw error;
    }
  }
}
