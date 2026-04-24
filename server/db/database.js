const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

let db;
let dbPath;

async function initDatabase() {
  dbPath = path.join(__dirname, '..', 'data', 'deepfake.db');
  
  // Ensure data directory exists
  const dataDir = path.dirname(dbPath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  
  const SQL = await initSqlJs();
  
  // Load existing database if it exists
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  
  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS analyses (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      input_preview TEXT NOT NULL,
      language TEXT DEFAULT 'en',
      score REAL NOT NULL,
      classification TEXT NOT NULL,
      explanation TEXT NOT NULL,
      references_json TEXT DEFAULT '[]',
      metadata_json TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // Save to disk
  saveDatabase();
  
  return db;
}

function saveDatabase() {
  if (!db || !dbPath) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  } catch (err) {
    console.warn('Failed to save database:', err.message);
  }
}

function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

/**
 * Helper: Run an INSERT/UPDATE/DELETE statement and save
 */
function runStatement(sql, params = []) {
  const d = getDb();
  d.run(sql, params);
  saveDatabase();
}

/**
 * Helper: Query rows
 */
function queryAll(sql, params = []) {
  const d = getDb();
  const stmt = d.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

/**
 * Helper: Query single row
 */
function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

module.exports = { initDatabase, getDb, runStatement, queryAll, queryOne, saveDatabase };
