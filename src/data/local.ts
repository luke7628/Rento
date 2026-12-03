import { openDB, type IDBPDatabase } from 'idb';
import { TABLES, type OutboxEntry, type Snapshot } from './types';

const DB_NAME = 'rent';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

function db() {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(d) {
      d.createObjectStore('snapshot');
      d.createObjectStore('outbox', { keyPath: 'seq', autoIncrement: true });
    },
  });
  return dbPromise;
}

export function emptySnapshot(): Snapshot {
  return Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Snapshot;
}

export async function loadSnapshot(): Promise<Snapshot> {
  const s = await (await db()).get('snapshot', 'current');
  return { ...emptySnapshot(), ...(s ?? {}) };
}

export async function saveSnapshot(s: Snapshot): Promise<void> {
  await (await db()).put('snapshot', s, 'current');
}

export async function readOutbox(): Promise<OutboxEntry[]> {
  return (await db()).getAll('outbox');
}

export async function appendOutbox(entries: OutboxEntry[]): Promise<void> {
  const tx = (await db()).transaction('outbox', 'readwrite');
  for (const e of entries) await tx.store.add(e);
  await tx.done;
}

export async function removeOutbox(seq: number): Promise<void> {
  await (await db()).delete('outbox', seq);
}

export async function clearLocal(): Promise<void> {
  const d = await db();
  await d.clear('snapshot');
  await d.clear('outbox');
}
