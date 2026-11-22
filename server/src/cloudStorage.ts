import { Pool } from 'pg';

type Store = 'arenas' | 'solo_sessions';

let pool: Pool | undefined;

function connection(): Pool {
  if (!pool) {
    const url = process.env.DATABASE_URL;

    if (!url) {
      throw new Error('DATABASE_URL is not configured');
    }

    const parsed = new URL(url);

    if (parsed.searchParams.get('sslmode') !== 'verify-full') {
      throw new Error('Verified SSL is required');
    }

    pool = new Pool({
      connectionString: url,
      connectionTimeoutMillis: 15000,
      statement_timeout: 15000,
      max: 3,
      idleTimeoutMillis: 30000
    });

    pool.on('error', () => {
      console.error('[BLACKSITE] Database connection interrupted');
    });
  }

  return pool;
}

export async function initializeCloudStorage() {
  await connection().query('SELECT 1');
  console.log('[BLACKSITE] PostgreSQL connection ready');
}

export async function saveCloudRecord(
  table: Store,
  id: string,
  payload: unknown
): Promise<void> {
  await connection().query(`
    INSERT INTO ${table} (id, payload, updated_at)
    VALUES ($1, $2::jsonb, $3)
    ON CONFLICT(id) DO UPDATE SET
      payload = excluded.payload,
      updated_at = excluded.updated_at
  `, [id, JSON.stringify(payload), Date.now()]);
}

export async function loadCloudRecords<T>(
  table: Store
): Promise<Array<{id: string; payload: T}>> {
  const result = await connection().query(
    `SELECT id, payload FROM ${table}`
  );

  return result.rows;
}

export async function findCloudCertificate<T>(
  id: string
): Promise<T | null> {
  const result = await connection().query(
    'SELECT payload FROM certificates WHERE id = $1',
    [id]
  );

  return result.rows[0]?.payload ?? null;
}

export async function issueCloudCertificate<
  T extends {
    id: string;
    sessionId: string;
    issuedAt: string;
  }
>(certificate: T): Promise<T> {
  await connection().query(`
    INSERT INTO certificates
      (id, session_id, payload, issued_at)
    VALUES ($1, $2, $3::jsonb, $4)
    ON CONFLICT(session_id) DO NOTHING
  `, [
    certificate.id,
    certificate.sessionId,
    JSON.stringify(certificate),
    Date.parse(certificate.issuedAt)
  ]);

  const result = await connection().query(
    'SELECT payload FROM certificates WHERE session_id = $1',
    [certificate.sessionId]
  );

  return result.rows[0].payload as T;
}

export async function closeCloudStorage() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
