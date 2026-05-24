const { getDb } = require('./database');

function createCategory(category) {
  const db = getDb();

  const stmt = db.prepare(`
    INSERT INTO categories (
      id,
      name,
      kind,
      created_at,
      updated_at
    ) VALUES (
      @id,
      @name,
      @kind,
      @created_at,
      @updated_at
    )
  `);

  stmt.run(category);

  return { success: true };
}

function listCategories() {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      id,
      name,
      kind,
      created_at,
      updated_at
    FROM categories
    ORDER BY kind ASC, name ASC
  `);

  return stmt.all();
}

module.exports = {
  createCategory,
  listCategories,
};