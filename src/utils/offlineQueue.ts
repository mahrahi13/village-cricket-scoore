import { ScoringCommand } from './cricketEngine';

export type QueueEventStatus = 'PENDING' | 'SYNCING' | 'SYNCED' | 'FAILED';

export interface QueuedScoringEvent {
  eventId: string;
  matchId: string;
  command: ScoringCommand;
  status: QueueEventStatus;
  retryCount: number;
  lastError?: string;
  createdAt: string;
  syncedAt?: string;
  sequence?: number;
}

const DB_NAME = 'vcl_offline_scoring_db';
const DB_VERSION = 1;
const STORE_NAME = 'scoring_events';

let monotonicCounter = 0;
const activeMatchFlushes = new Map<string, Promise<SyncResult>>();
const resyncRequestedMatches = new Set<string>();

export function generateUniqueEventId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `evt_${Date.now()}_${rand}`;
}

function nextSequence(): number {
  monotonicCounter = (monotonicCounter + 1) % 10000;
  return Date.now() * 10000 + monotonicCounter;
}

function sortQueueRows(rows: QueuedScoringEvent[]): QueuedScoringEvent[] {
  return [...rows].sort((a, b) => {
    const seqA = typeof a.sequence === 'number' ? a.sequence : 0;
    const seqB = typeof b.sequence === 'number' ? b.sequence : 0;
    if (seqA !== 0 && seqB !== 0 && seqA !== seqB) {
      return seqA - seqB;
    }
    return a.createdAt.localeCompare(b.createdAt);
  });
}

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'eventId' });
        store.createIndex('matchId', 'matchId', { unique: false });
        store.createIndex('status', 'status', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

/**
 * Persists a scoring command durably in IndexedDB.
 * Duplicate-safe: if eventId already exists, returns the existing item untouched
 * and never overwrites SYNCED/PENDING/FAILED state.
 */
export async function enqueueScoringEvent(
  matchId: string,
  command: ScoringCommand
): Promise<QueuedScoringEvent> {
  const candidate: QueuedScoringEvent = {
    eventId: command.eventId,
    matchId,
    command,
    status: 'PENDING',
    retryCount: 0,
    createdAt: new Date().toISOString(),
    sequence: nextSequence(),
  };

  const db = await openQueueDb();
  return new Promise((resolve, reject) => {
    let resolvedItem = candidate;
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(command.eventId);

    getReq.onsuccess = () => {
      const existing = getReq.result as QueuedScoringEvent | undefined;
      if (existing) {
        resolvedItem = existing;
      } else {
        store.put(candidate);
      }
    };

    tx.oncomplete = () => {
      db.close();
      resolve(resolvedItem);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to persist offline scoring event.'));
    };
  });
}

export async function listMatchQueueEvents(matchId: string): Promise<QueuedScoringEvent[]> {
  if (typeof indexedDB === 'undefined') return [];
  const db = await openQueueDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const index = tx.objectStore(STORE_NAME).index('matchId');
    const req = index.getAll(matchId);
    req.onsuccess = () => {
      db.close();
      const rows = (req.result as QueuedScoringEvent[]) || [];
      resolve(sortQueueRows(rows));
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to read offline queue.'));
    };
  });
}

export async function updateQueueEventStatus(
  eventId: string,
  patch: Partial<QueuedScoringEvent>
): Promise<void> {
  const db = await openQueueDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(eventId);
    getReq.onsuccess = () => {
      const existing = getReq.result as QueuedScoringEvent | undefined;
      if (!existing) {
        return;
      }
      store.put({ ...existing, ...patch });
    };
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to update queue item status.'));
    };
  });
}

/**
 * Recovers any events left in 'SYNCING' state after a browser reload or crash
 * back to 'PENDING' when no active flush is running for the match.
 */
export async function recoverStaleSyncingEvents(matchId: string): Promise<number> {
  if (activeMatchFlushes.has(matchId)) return 0;
  const items = await listMatchQueueEvents(matchId);
  let recovered = 0;
  for (const item of items) {
    if (item.status === 'SYNCING') {
      await updateQueueEventStatus(item.eventId, {
        status: 'PENDING',
        lastError: item.lastError ?? 'Previous sync interrupted; queued for automatic retry.',
      });
      recovered += 1;
    }
  }
  return recovered;
}

export async function retrySingleFailedEvent(eventId: string): Promise<void> {
  await updateQueueEventStatus(eventId, {
    status: 'PENDING',
    lastError: undefined,
  });
}

export async function retryFailedMatchEvents(matchId: string): Promise<void> {
  const items = await listMatchQueueEvents(matchId);
  for (const item of items) {
    if (item.status === 'FAILED') {
      await updateQueueEventStatus(item.eventId, {
        status: 'PENDING',
        lastError: undefined,
      });
    }
  }
}

export interface SendEventAck {
  ok: boolean;
  error?: string;
  retryable?: boolean;
  deduplicated?: boolean;
}

export interface SyncResult {
  syncedCount: number;
  failedCount: number;
  remainingPending: number;
}

async function runSequentialFlushPass(
  matchId: string,
  sendEvent: (item: QueuedScoringEvent) => Promise<SendEventAck>
): Promise<SyncResult> {
  const items = await listMatchQueueEvents(matchId);
  for (const stale of items) {
    if (stale.status === 'SYNCING') {
      await updateQueueEventStatus(stale.eventId, {
        status: 'PENDING',
        lastError: stale.lastError ?? 'Recovered interrupted sync attempt.',
      });
    }
  }

  const latestItems = await listMatchQueueEvents(matchId);
  const pending = latestItems.filter((item) => item.status === 'PENDING');

  let syncedCount = 0;

  for (let i = 0; i < pending.length; i += 1) {
    const item = pending[i];
    await updateQueueEventStatus(item.eventId, { status: 'SYNCING' });
    try {
      const ack = await sendEvent(item);
      if (ack.ok) {
        await updateQueueEventStatus(item.eventId, {
          status: 'SYNCED',
          syncedAt: new Date().toISOString(),
          lastError: undefined,
        });
        syncedCount += 1;
      } else if (ack.retryable) {
        await updateQueueEventStatus(item.eventId, {
          status: 'PENDING',
          retryCount: item.retryCount + 1,
          lastError: ack.error || 'Temporary server/connectivity issue. Will retry.',
        });
        break;
      } else {
        await updateQueueEventStatus(item.eventId, {
          status: 'FAILED',
          retryCount: item.retryCount + 1,
          lastError: ack.error || 'Server rejected event.',
        });
        break;
      }
    } catch (err) {
      await updateQueueEventStatus(item.eventId, {
        status: 'PENDING',
        retryCount: item.retryCount + 1,
        lastError: err instanceof Error ? err.message : 'Network unavailable.',
      });
      break;
    }
  }

  const after = await listMatchQueueEvents(matchId);
  return {
    syncedCount,
    failedCount: after.filter((x) => x.status === 'FAILED').length,
    remainingPending: after.filter((x) => x.status === 'PENDING').length,
  };
}

/**
 * Synchronizes queued events sequentially in strict FIFO order.
 * Guarded by a per-match mutex so rapid taps or reconnect events cannot cause
 * concurrent duplicate dispatches. Never silently deletes pending or failed events.
 */
export async function flushMatchQueueSequentially(
  matchId: string,
  sendEvent: (item: QueuedScoringEvent) => Promise<SendEventAck>
): Promise<SyncResult> {
  const existingFlush = activeMatchFlushes.get(matchId);
  if (existingFlush) {
    resyncRequestedMatches.add(matchId);
    return existingFlush;
  }

  const flushPromise = (async (): Promise<SyncResult> => {
    let totalSynced = 0;
    let lastResult = await runSequentialFlushPass(matchId, sendEvent);
    totalSynced += lastResult.syncedCount;

    while (resyncRequestedMatches.has(matchId) && lastResult.failedCount === 0) {
      resyncRequestedMatches.delete(matchId);
      const nextPass = await runSequentialFlushPass(matchId, sendEvent);
      totalSynced += nextPass.syncedCount;
      lastResult = {
        ...nextPass,
        syncedCount: totalSynced,
      };
      if (nextPass.syncedCount === 0 && nextPass.remainingPending > 0) {
        break;
      }
    }

    resyncRequestedMatches.delete(matchId);
    return {
      ...lastResult,
      syncedCount: totalSynced,
    };
  })();

  activeMatchFlushes.set(matchId, flushPromise);
  try {
    return await flushPromise;
  } finally {
    if (activeMatchFlushes.get(matchId) === flushPromise) {
      activeMatchFlushes.delete(matchId);
    }
  }
}

export interface QueueStatsSummary {
  total: number;
  pending: number;
  syncing: number;
  synced: number;
  failed: number;
}

export function summarizeQueueItems(items: QueuedScoringEvent[]): QueueStatsSummary {
  return items.reduce<QueueStatsSummary>(
    (acc, item) => {
      acc.total += 1;
      if (item.status === 'PENDING') acc.pending += 1;
      else if (item.status === 'SYNCING') acc.syncing += 1;
      else if (item.status === 'SYNCED') acc.synced += 1;
      else if (item.status === 'FAILED') acc.failed += 1;
      return acc;
    },
    { total: 0, pending: 0, syncing: 0, synced: 0, failed: 0 }
  );
}

/**
 * Deletes every queued offline scoring event from IndexedDB.
 * Used when an administrator performs a full test-data reset to start fresh.
 */
export async function clearAllOfflineQueueEvents(): Promise<number> {
  if (typeof indexedDB === 'undefined') return 0;
  try {
    const db = await openQueueDb();
    return await new Promise<number>((resolve, reject) => {
      let clearedCount = 0;
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const countReq = store.count();
      countReq.onsuccess = () => {
        clearedCount = typeof countReq.result === 'number' ? countReq.result : 0;
      };
      store.clear();
      tx.oncomplete = () => {
        db.close();
        resolve(clearedCount);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to clear offline scoring queue.'));
      };
    });
  } catch {
    return 0;
  }
}

