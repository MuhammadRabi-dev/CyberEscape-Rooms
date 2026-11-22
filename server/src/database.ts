import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, chmodSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const databasePath = resolve(
  process.env.BLACKSITE_DB_PATH ||
  resolve(__dirname, '../data/blacksite.sqlite')
);

mkdirSync(dirname(databasePath), {
  recursive: true,
  mode: 0o700
});

const db = new DatabaseSync(databasePath);

chmodSync(databasePath, 0o600);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = FULL;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS arenas (
    id TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS solo_sessions (
    id TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id TEXT PRIMARY KEY,
    session_id TEXT UNIQUE NOT NULL,
    payload TEXT NOT NULL,
    issued_at INTEGER NOT NULL
  );
`);

type Store = 'arenas' | 'solo_sessions';

export function saveRecord(
  table: Store,
  id: string,
  payload: unknown
): void {
  db.prepare(`
    INSERT INTO ${table} (id, payload, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      payload = excluded.payload,
      updated_at = excluded.updated_at
  `).run(id, JSON.stringify(payload), Date.now());
}

export function loadRecords<T>(table: Store): Array<{
  id: string;
  payload: T;
}> {
  const rows = db.prepare(
    `SELECT id, payload FROM ${table}`
  ).all() as Array<{id: string; payload: string}>;

  return rows.map(row => ({
    id: row.id,
    payload: JSON.parse(row.payload) as T
  }));
}

console.log('[BLACKSITE] SQLite storage initialized');

export interface VerifiedCertificate {
  id: string;
  sessionId: string;
  username: string;
  mode: 'multiplayer';
  score: number;
  startedAt: string;
  completedAt: string;
  completedRooms: string[];
  issuedAt: string;
}

export function findCertificate(
  id: string
): VerifiedCertificate | null {
  const row = db.prepare(
    'SELECT payload FROM certificates WHERE id = ?'
  ).get(id) as { payload: string } | undefined;

  return row
    ? JSON.parse(row.payload) as VerifiedCertificate
    : null;
}

export function issueCertificate(
  certificate: VerifiedCertificate
): VerifiedCertificate {
  db.prepare(`
    INSERT INTO certificates
      (id, session_id, payload, issued_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(session_id) DO NOTHING
  `).run(
    certificate.id,
    certificate.sessionId,
    JSON.stringify(certificate),
    Date.parse(certificate.issuedAt)
  );

  const row = db.prepare(
    'SELECT payload FROM certificates WHERE session_id = ?'
  ).get(certificate.sessionId) as { payload: string };

  return JSON.parse(row.payload) as VerifiedCertificate;
}
