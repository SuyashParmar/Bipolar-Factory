import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

// Determine if we are using PostgreSQL or falling back to a local JSON file
const isPostgres = !!process.env.DATABASE_URL;

let pool = null;
const JSON_FILE_PATH = path.join(process.cwd(), 'roasts.json');

// Initialize database if using PostgreSQL
if (isPostgres) {
  try {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1')
        ? false 
        : { rejectUnauthorized: false }
    });

    // Auto-create table if it doesn't exist
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS roasts (
        id VARCHAR(255) PRIMARY KEY,
        url TEXT NOT NULL,
        title TEXT,
        favicon TEXT,
        summary TEXT,
        roast TEXT,
        verdict TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    pool.query(createTableQuery)
      .then(() => console.log('PostgreSQL table "roasts" initialized successfully.'))
      .catch((err) => console.error('Failed to initialize PostgreSQL table:', err));

  } catch (error) {
    console.error('Error creating PostgreSQL connection pool:', error);
  }
} else {
  console.log(`Database URL not found. Running in Local Mode (saving to ${JSON_FILE_PATH})`);
}

/**
 * Fetch recent roasts from the database
 * @param {number} limit 
 * @returns {Promise<Array>}
 */
export async function getRecentRoasts(limit = 30) {
  if (isPostgres && pool) {
    try {
      const result = await pool.query(
        'SELECT * FROM roasts ORDER BY created_at DESC LIMIT $1',
        [limit]
      );
      return result.rows;
    } catch (error) {
      console.error('Error fetching roasts from PostgreSQL:', error);
      // Fallback to local JSON if pg query fails
      return getJsonRoasts(limit);
    }
  } else {
    return getJsonRoasts(limit);
  }
}

/**
 * Save a new roast to the database
 * @param {Object} roastData 
 * @returns {Promise<Object>}
 */
export async function saveRoast(roastData) {
  const newRoast = {
    id: roastData.id || uuidv4(),
    url: roastData.url,
    title: roastData.title || 'Unknown Title',
    favicon: roastData.favicon || '',
    summary: roastData.summary || '',
    roast: roastData.roast || '',
    verdict: roastData.verdict || '',
    created_at: roastData.created_at || new Date().toISOString()
  };

  if (isPostgres && pool) {
    try {
      const query = `
        INSERT INTO roasts (id, url, title, favicon, summary, roast, verdict, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `;
      const values = [
        newRoast.id,
        newRoast.url,
        newRoast.title,
        newRoast.favicon,
        newRoast.summary,
        newRoast.roast,
        newRoast.verdict,
        newRoast.created_at
      ];
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error saving roast to PostgreSQL:', error);
      // Fallback to local JSON if pg insert fails
      return saveJsonRoast(newRoast);
    }
  } else {
    return saveJsonRoast(newRoast);
  }
}

/**
 * Fetch a single roast by ID
 * @param {string} id 
 * @returns {Promise<Object|null>}
 */
export async function getRoastById(id) {
  if (isPostgres && pool) {
    try {
      const result = await pool.query(
        'SELECT * FROM roasts WHERE id = $1',
        [id]
      );
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error fetching roast by ID from PostgreSQL:', error);
      return getJsonRoastById(id);
    }
  } else {
    return getJsonRoastById(id);
  }
}

function getJsonRoastById(id) {
  try {
    if (!fs.existsSync(JSON_FILE_PATH)) {
      return null;
    }
    const rawData = fs.readFileSync(JSON_FILE_PATH, 'utf-8');
    const roasts = JSON.parse(rawData || '[]');
    return roasts.find(r => r.id === id) || null;
  } catch (error) {
    console.error('Error reading roast by ID from local JSON:', error);
    return null;
  }
}

// Helpers for JSON-based local database
function getJsonRoasts(limit) {
  try {
    if (!fs.existsSync(JSON_FILE_PATH)) {
      return [];
    }
    const rawData = fs.readFileSync(JSON_FILE_PATH, 'utf-8');
    const roasts = JSON.parse(rawData || '[]');
    // Sort descending by created_at
    return roasts
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, limit);
  } catch (error) {
    console.error('Error reading roasts from local JSON:', error);
    return [];
  }
}

function saveJsonRoast(newRoast) {
  try {
    let roasts = [];
    if (fs.existsSync(JSON_FILE_PATH)) {
      const rawData = fs.readFileSync(JSON_FILE_PATH, 'utf-8');
      roasts = JSON.parse(rawData || '[]');
    }
    roasts.push(newRoast);
    fs.writeFileSync(JSON_FILE_PATH, JSON.stringify(roasts, null, 2), 'utf-8');
    return newRoast;
  } catch (error) {
    console.error('Error writing roast to local JSON:', error);
    return newRoast;
  }
}
