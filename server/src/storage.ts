import {
  initializeCloudStorage,
  saveCloudRecord,
  loadCloudRecords,
  findCloudCertificate,
  issueCloudCertificate,
  closeCloudStorage
} from './cloudStorage';

import type { VerifiedCertificate } from './database';

type Store = 'arenas' | 'solo_sessions';

const cloudMode = Boolean(process.env.DATABASE_URL);

let local: typeof import('./database') | undefined;

export async function initializeStorage() {
  if (cloudMode) {
    await initializeCloudStorage();
    console.log('[BLACKSITE] Storage: PostgreSQL');
  } else {
    if (process.env.RENDER === 'true') {
      throw new Error('Cloud database configuration required');
    }

    local = await import('./database');
    console.log('[BLACKSITE] Storage: SQLite');
  }
}

function localStorage() {
  if (!local) {
    throw new Error('Storage not initialized');
  }
  return local;
}

export async function saveRecord(
  table: Store,
  id: string,
  payload: unknown
): Promise<void> {
  if (cloudMode) {
    await saveCloudRecord(table, id, payload);
  } else {
    localStorage().saveRecord(table, id, payload);
  }
}

export async function loadRecords<T>(
  table: Store
): Promise<Array<{id: string; payload: T}>> {
  return cloudMode
    ? loadCloudRecords<T>(table)
    : localStorage().loadRecords<T>(table);
}

export async function findCertificate(
  id: string
): Promise<VerifiedCertificate | null> {
  return cloudMode
    ? findCloudCertificate<VerifiedCertificate>(id)
    : localStorage().findCertificate(id);
}

export async function issueCertificate(
  certificate: VerifiedCertificate
): Promise<VerifiedCertificate> {
  return cloudMode
    ? issueCloudCertificate(certificate)
    : localStorage().issueCertificate(certificate);
}

export async function closeStorage() {
  if (cloudMode) {
    await closeCloudStorage();
  }
}

export type { VerifiedCertificate };
