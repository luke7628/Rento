import { useSyncExternalStore } from 'react';
import { todayIn } from '../domain';
import { dueRegularCharges } from './charges';
import { demoSnapshot } from './demo';
import { appendOutbox, emptySnapshot, loadSnapshot, readOutbox, removeOutbox, saveSnapshot } from './local';
import { supabase, supabaseConfigured } from './supabase';
import { TABLES, type Op, type OutboxEntry, type Snapshot, type TableName } from './types';

export interface SyncState {
  ready: boolean;
  online: boolean;
  syncing: boolean;
  pending: number;
  lastSyncAt: string | null;
  failed: { op: Op; message: string }[];
}

interface State {
  server: Snapshot;
  outbox: OutboxEntry[];
  view: Snapshot;
  sync: SyncState;
}

let state: State = {
  server: emptySnapshot(),
  outbox: [],
  view: emptySnapshot(),
  sync: { ready: false, online: navigator.onLine, syncing: false, pending: 0, lastSyncAt: null, failed: [] },
};

const listeners = new Set<() => void>();

function set(next: Partial<Omit<State, 'sync'>> & { sync?: Partial<SyncState> }) {
  const server = next.server ?? state.server;
  const outbox = next.outbox ?? state.outbox;
  const view = next.server || next.outbox ? applyOps(server, outbox.map((e) => e.op)) : state.view;
  state = {
    server,
    outbox,
    view,
    sync: { ...state.sync, ...next.sync, pending: outbox.length },
  };
  listeners.forEach((l) => l());
}

export function applyOps(base: Snapshot, ops: Op[]): Snapshot {
  if (ops.length === 0) return base;
  const out = { ...base } as Record<TableName, { id: string }[]>;
  for (const op of ops) {
    const rows = out[op.table];
    if (op.kind === 'insert') {
      out[op.table] = rows.some((r) => r.id === op.row.id) ? rows : [...rows, op.row];
    } else if (op.kind === 'update') {
      out[op.table] = rows.map((r) => (r.id === op.id ? { ...r, ...op.patch } : r));
    } else {
      out[op.table] = rows.filter((r) => r.id !== op.id);
    }
  }
  return out as unknown as Snapshot;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useData(): Snapshot {
  return useSyncExternalStore(subscribe, () => state.view);
}

export function useSyncState(): SyncState {
  return useSyncExternalStore(subscribe, () => state.sync);
}

export const demoMode = !supabaseConfigured;

export async function commit(ops: Op[]): Promise<void> {
  if (demoMode) {
    const server = applyOps(state.server, ops);
    await saveSnapshot(server);
    set({ server });
    return;
  }
  const entries = ops.map((op) => ({ op, createdAt: new Date().toISOString() }));
  await appendOutbox(entries);
  set({ outbox: await readOutbox() });
  void sync();
}

function isNetworkError(message: string) {
  return /fetch|network|failed to load|load failed/i.test(message);
}

async function runOp(op: Op): Promise<string | null> {
  const q = supabase.from(op.table);
  const { error } =
    op.kind === 'insert'
      ? await q.upsert(op.row, { onConflict: 'id', ignoreDuplicates: true })
      : op.kind === 'update'
        ? await q.update(op.patch).eq('id', op.id)
        : await q.delete().eq('id', op.id);
  if (!error) return null;
  if (op.table === 'charge' && error.code === '23505') return null;
  return error.message;
}

async function push(): Promise<boolean> {
  for (const entry of await readOutbox()) {
    const message = await runOp(entry.op);
    if (message && isNetworkError(message)) return false;
    await removeOutbox(entry.seq!);
    const outbox = await readOutbox();
    if (message) set({ outbox, sync: { failed: [...state.sync.failed, { op: entry.op, message }] } });
    else set({ outbox, server: applyOps(state.server, [entry.op]) });
  }
  return true;
}

async function pull(): Promise<void> {
  await supabase.rpc('generate_due_charges');
  const results = await Promise.all(TABLES.map((t) => supabase.from(t).select('*')));
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
  const server = Object.fromEntries(TABLES.map((t, i) => [t, results[i].data ?? []])) as unknown as Snapshot;
  await saveSnapshot(server);
  set({ server, sync: { lastSyncAt: new Date().toISOString() } });
}

let running: Promise<void> | null = null;

export function sync(): Promise<void> {
  if (!supabaseConfigured || !navigator.onLine) return Promise.resolve();
  running ??= (async () => {
    set({ sync: { syncing: true } });
    try {
      if (await push()) await pull();
    } catch (e) {
      console.error(e);
    } finally {
      set({ sync: { syncing: false } });
      running = null;
    }
  })();
  return running;
}

export async function startStore(): Promise<void> {
  if (demoMode) {
    const today = todayIn();
    let server = await loadSnapshot();
    if (server.property.length === 0) server = demoSnapshot(today);
    server = { ...server, charge: [...server.charge, ...dueRegularCharges(server, today)] };
    await saveSnapshot(server);
    set({ server, sync: { ready: true } });
    return;
  }
  set({ server: await loadSnapshot(), outbox: await readOutbox(), sync: { ready: true } });
  window.addEventListener('online', () => {
    set({ sync: { online: true } });
    void sync();
  });
  window.addEventListener('offline', () => set({ sync: { online: false } }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void sync();
  });
  await sync();
}

export function dismissFailed(): void {
  set({ sync: { failed: [] } });
}
