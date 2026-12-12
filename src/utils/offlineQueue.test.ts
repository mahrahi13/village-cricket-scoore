import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QueuedScoringEvent,
  enqueueScoringEvent,
  flushMatchQueueSequentially,
  generateUniqueEventId,
  listMatchQueueEvents,
  recoverStaleSyncingEvents,
  retryFailedMatchEvents,
  retrySingleFailedEvent,
  summarizeQueueItems,
  updateQueueEventStatus,
} from './offlineQueue';

/**
 * Minimal spec-accurate IndexedDB shim for testing real offlineQueue transactions in Node.
 */
function installInMemoryIndexedDB() {
  const databases = new Map<string, Map<string, Map<string, QueuedScoringEvent>>>();

  function makeRequest<T>(executor: (req: { result: T; error: Error | null }) => void) {
    const req: {
      result: T;
      error: Error | null;
      onsuccess: ((ev: unknown) => void) | null;
      onerror: ((ev: unknown) => void) | null;
      onupgradeneeded: ((ev: unknown) => void) | null;
    } = {
      result: undefined as unknown as T,
      error: null,
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
    };

    queueMicrotask(() => {
      try {
        executor(req);
        req.onsuccess?.({});
      } catch (err) {
        req.error = err instanceof Error ? err : new Error(String(err));
        req.onerror?.({});
      }
    });

    return req;
  }

  (globalThis as unknown as { indexedDB: unknown }).indexedDB = {
    open(name: string) {
      let dbStores = databases.get(name);
      const isNew = !dbStores;
      if (!dbStores) {
        dbStores = new Map();
        databases.set(name, dbStores);
      }

      const req: {
        result: unknown;
        error: Error | null;
        onsuccess: ((ev: unknown) => void) | null;
        onerror: ((ev: unknown) => void) | null;
        onupgradeneeded: ((ev: unknown) => void) | null;
      } = {
        result: null,
        error: null,
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
      };

      const storeNames = new Set<string>(dbStores.keys());

      const fakeDb = {
        objectStoreNames: {
          contains: (s: string) => storeNames.has(s),
        },
        createObjectStore: (storeName: string) => {
          storeNames.add(storeName);
          if (!dbStores!.has(storeName)) {
            dbStores!.set(storeName, new Map());
          }
          return {
            createIndex: () => undefined,
          };
        },
        transaction: (storeName: string) => {
          const storeMap = dbStores!.get(storeName)!;
          const tx: {
            oncomplete: ((ev: unknown) => void) | null;
            onerror: ((ev: unknown) => void) | null;
            objectStore: () => unknown;
          } = {
            oncomplete: null,
            onerror: null,
            objectStore: () => ({
              get: (key: string) =>
                makeRequest<QueuedScoringEvent | undefined>((r) => {
                  const row = storeMap.get(key);
                  r.result = row ? structuredClone(row) : undefined;
                }),
              put: (val: QueuedScoringEvent) => {
                storeMap.set(val.eventId, structuredClone(val));
              },
              index: (indexName: string) => ({
                getAll: (keyVal: string) =>
                  makeRequest<QueuedScoringEvent[]>((r) => {
                    const out: QueuedScoringEvent[] = [];
                    for (const row of storeMap.values()) {
                      if (indexName === 'matchId' && row.matchId === keyVal) {
                        out.push(structuredClone(row));
                      } else if (indexName === 'status' && row.status === keyVal) {
                        out.push(structuredClone(row));
                      }
                    }
                    r.result = out;
                  }),
              }),
            }),
          };

          queueMicrotask(() => {
            queueMicrotask(() => {
              tx.oncomplete?.({});
            });
          });
          return tx;
        },
        close: () => undefined,
      };

      req.result = fakeDb;
      queueMicrotask(() => {
        if (isNew) {
          req.onupgradeneeded?.({});
        }
        req.onsuccess?.({});
      });
      return req;
    },
  };
}

test('generateUniqueEventId produces valid Firestore-safe unique IDs', () => {
  const id1 = generateUniqueEventId();
  const id2 = generateUniqueEventId();
  assert.match(id1, /^evt_\d+_[a-z0-9]+$/);
  assert.notEqual(id1, id2);
});

test('summarizeQueueItems accurately counts PENDING, SYNCING, SYNCED, and FAILED events', () => {
  const baseCmd = {
    eventId: 'evt_1',
    type: 'BALL' as const,
    runsBat: 4,
    extraType: 'NONE' as const,
    extraRuns: 0,
    isWicket: false,
    clientTimestamp: '2026-12-10T10:00:00Z',
  };

  const items: QueuedScoringEvent[] = [
    { eventId: 'evt_1', matchId: 'm-1', command: baseCmd, status: 'SYNCED', retryCount: 0, createdAt: '1' },
    { eventId: 'evt_2', matchId: 'm-1', command: { ...baseCmd, eventId: 'evt_2' }, status: 'PENDING', retryCount: 0, createdAt: '2' },
    { eventId: 'evt_3', matchId: 'm-1', command: { ...baseCmd, eventId: 'evt_3' }, status: 'PENDING', retryCount: 1, createdAt: '3' },
    { eventId: 'evt_4', matchId: 'm-1', command: { ...baseCmd, eventId: 'evt_4' }, status: 'FAILED', retryCount: 2, createdAt: '4' },
    { eventId: 'evt_5', matchId: 'm-1', command: { ...baseCmd, eventId: 'evt_5' }, status: 'SYNCING', retryCount: 0, createdAt: '5' },
  ];

  const summary = summarizeQueueItems(items);
  assert.deepEqual(summary, {
    total: 5,
    pending: 2,
    syncing: 1,
    synced: 1,
    failed: 1,
  });
});

test('IndexedDB offline queue prevents duplicate eventIds, preserves FIFO order, recovers stale SYNCING, and never deletes pending/failed items', async () => {
  installInMemoryIndexedDB();
  const matchId = 'match-offline-test-1';

  const makeBall = (eventId: string, runsBat: number) => ({
    eventId,
    type: 'BALL' as const,
    runsBat,
    extraType: 'NONE' as const,
    extraRuns: 0,
    isWicket: false,
    clientTimestamp: '2026-12-11T10:00:00.000Z',
  });

  // 1. Enqueue 3 events offline + duplicate re-enqueue
  await enqueueScoringEvent(matchId, makeBall('evt-a', 1));
  await enqueueScoringEvent(matchId, makeBall('evt-b', 4));
  await enqueueScoringEvent(matchId, makeBall('evt-c', 6));
  await enqueueScoringEvent(matchId, makeBall('evt-b', 4)); // duplicate ignored

  const queued = await listMatchQueueEvents(matchId);
  assert.equal(queued.length, 3);
  assert.deepEqual(
    queued.map((q) => q.eventId),
    ['evt-a', 'evt-b', 'evt-c']
  );

  // 2. Simulate interrupted SYNCING item from browser kill before reconnect
  await updateQueueEventStatus('evt-a', { status: 'SYNCING' });
  const recoveredCount = await recoverStaleSyncingEvents(matchId);
  assert.equal(recoveredCount, 1);

  // 3. Transient network interruption on evt-b keeps evt-b and evt-c PENDING (never deleted!)
  const sentOrder: string[] = [];
  const res1 = await flushMatchQueueSequentially(matchId, async (item) => {
    sentOrder.push(item.eventId);
    if (item.eventId === 'evt-b') {
      return { ok: false, retryable: true, error: '503 Service Unavailable' };
    }
    return { ok: true };
  });

  assert.deepEqual(sentOrder, ['evt-a', 'evt-b']);
  assert.equal(res1.syncedCount, 1);
  assert.equal(res1.failedCount, 0);
  assert.equal(res1.remainingPending, 2);

  // 4. Permanent 400 validation error marks evt-b FAILED and stops FIFO queue before evt-c
  const res2 = await flushMatchQueueSequentially(matchId, async (item) => {
    if (item.eventId === 'evt-b') {
      return { ok: false, retryable: false, error: 'Validation mismatch' };
    }
    return { ok: true };
  });
  assert.equal(res2.failedCount, 1);
  assert.equal(res2.remainingPending, 1);

  const afterFail = await listMatchQueueEvents(matchId);
  assert.equal(afterFail.length, 3);
  assert.equal(afterFail.find((x) => x.eventId === 'evt-b')?.status, 'FAILED');
  assert.equal(afterFail.find((x) => x.eventId === 'evt-c')?.status, 'PENDING');

  // 5. Recover failed event and flush concurrently (mutex guarantees single dispatch per event)
  await retrySingleFailedEvent('evt-b');
  await retryFailedMatchEvents(matchId);

  const concurrentSent: string[] = [];
  const sender = async (item: QueuedScoringEvent) => {
    concurrentSent.push(item.eventId);
    await new Promise((r) => setTimeout(r, 10));
    return { ok: true };
  };

  const [flushA, flushB] = await Promise.all([
    flushMatchQueueSequentially(matchId, sender),
    flushMatchQueueSequentially(matchId, sender),
  ]);

  assert.equal(flushA.failedCount, 0);
  assert.equal(flushB.remainingPending, 0);
  assert.deepEqual(concurrentSent, ['evt-b', 'evt-c']);

  // Enqueuing an already-SYNCED eventId must NOT reset it to PENDING
  await enqueueScoringEvent(matchId, makeBall('evt-a', 1));
  const finalRows = await listMatchQueueEvents(matchId);
  assert.equal(finalRows.find((x) => x.eventId === 'evt-a')?.status, 'SYNCED');
});
