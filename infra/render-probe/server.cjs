'use strict';
const http = require('node:http');
const { Pool } = require('pg');
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 15000, idleTimeoutMillis: 10000 });
let status = 'pending';
async function probe() {
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query('CREATE TEMP TABLE wt_render_probe (value text NOT NULL) ON COMMIT DROP');
    await client.query('INSERT INTO wt_render_probe(value) VALUES ($1)', ['synthetic-only']);
    const result = await client.query('SELECT value FROM wt_render_probe');
    await client.query('ROLLBACK');
    if (result.rows[0]?.value !== 'synthetic-only') throw new Error('unexpected result');
    status = 'passed';
    console.log('WT Neon TCP/PostgreSQL read-write probe passed');
  } catch (error) {
    status = 'failed';
    console.error('WT Neon probe failed:', error.code || error.name);
    if (client) await client.query('ROLLBACK').catch(() => {});
  } finally { if (client) client.release(); }
}
http.createServer((req, res) => {
  if (req.url !== '/' || req.method !== 'GET') { res.writeHead(404).end(); return; }
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify({ service: 'WorkTasker test probe', database: status }));
}).listen(Number(process.env.PORT || 10000), '0.0.0.0', () => { void probe(); });
