import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { AuditLogEntry, createApiApp, DecodedFirebaseToken, RateLimitOptions } from './serverApp.ts';

async function withServer(
  options: {
    enforceAppCheck?: boolean;
    tokens?: Record<string, DecodedFirebaseToken>;
    fetchHandler?: (url: string, init?: RequestInit) => Promise<Response>;
    rateLimitOptions?: RateLimitOptions;
    onAuditLog?: (entry: AuditLogEntry) => void;
  },
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const tokens = options.tokens ?? {};
  const app = createApiApp({
    firebaseConfig: {
      projectId: 'vcl-test-project',
      firestoreDatabaseId: 'vcl-test-db',
    },
    initialAdminEmail: 'mahrahi774@gmail.com',
    enforceAppCheck: Boolean(options.enforceAppCheck),
    rateLimitOptions: options.rateLimitOptions,
    onAuditLog: options.onAuditLog,
    verifyIdToken: async (idToken: string) => {
      const found = tokens[idToken];
      if (!found) throw new Error('Invalid Firebase ID token');
      return found;
    },
    verifyAppCheckToken: async (token: string) => {
      if (token !== 'valid-app-check') throw new Error('Invalid App Check token');
    },
    fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (options.fetchHandler) {
        return options.fetchHandler(url, init);
      }
      return new Response(JSON.stringify({}), { status: 404 });
    }) as typeof fetch,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('Cloud Run API verifies Firebase ID tokens, enforces RBAC, and blocks admin self-registration', async () => {
  await withServer(
    {
      tokens: {
        'token-public-user': {
          uid: 'uid-public-1',
          email: 'public@example.com',
          email_verified: true,
        },
        'token-unverified': {
          uid: 'uid-unverified-1',
          email: 'mahrahi774@gmail.com',
          email_verified: false,
        },
        'token-bootstrap-admin': {
          uid: 'uid-admin-1',
          email: 'mahrahi774@gmail.com',
          email_verified: true,
        },
        'token-scorer-1': {
          uid: 'uid-scorer-1',
          email: 'scorer@vcl-cricket.bd',
          email_verified: true,
        },
      },
      fetchHandler: async (url, init) => {
        if (url.includes('/users/uid-public-1')) {
          return new Response(JSON.stringify({}), { status: 404 });
        }
        if (url.includes('/users/uid-admin-1') && (!init || !init.method || init.method === 'GET')) {
          return new Response(JSON.stringify({}), { status: 404 });
        }
        if (url.endsWith(':commit') && init?.method === 'POST') {
          const authHeader = (init.headers as Record<string, string>)?.Authorization || '';
          const bodyStr = String(init.body || '');
          if (bodyStr.includes('dup-event-1')) {
            return new Response(JSON.stringify({ error: { status: 'ALREADY_EXISTS' } }), { status: 409 });
          }
          if (authHeader.includes('token-public-user')) {
            return new Response('PERMISSION_DENIED', { status: 403 });
          }
          return new Response(JSON.stringify({ writeResults: [{}] }), { status: 200 });
        }
        if (url.includes('/events/dup-event-1')) {
          return new Response(JSON.stringify({ name: 'existing' }), { status: 200 });
        }
        if (url.includes('/events/')) {
          const authHeader = (init?.headers as Record<string, string>)?.Authorization || '';
          if (authHeader.includes('token-public-user')) {
            return new Response('PERMISSION_DENIED', { status: 403 });
          }
          return new Response(JSON.stringify({}), { status: 404 });
        }
        return new Response(JSON.stringify({}), { status: 200 });
      },
    },
    async (baseUrl) => {
      // 1. Health check exposes config status without secrets
      const healthRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(healthRes.status, 200);
      const healthBody = (await healthRes.json()) as Record<string, unknown>;
      assert.equal(healthBody.status, 'ok');
      assert.equal(healthBody.firebaseProjectId, 'vcl-test-project');

      // 2. Unauthenticated request blocked with 401
      const unauthMe = await fetch(`${baseUrl}/api/auth/me`);
      assert.equal(unauthMe.status, 401);

      // 3. Unverified email spoofing admin blocked with 403
      const unverifiedMe = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: 'Bearer token-unverified' },
      });
      assert.equal(unverifiedMe.status, 403);

      // 4. Public user resolves as VIEWER (never ADMIN)
      const publicMe = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: 'Bearer token-public-user' },
      });
      assert.equal(publicMe.status, 200);
      const publicMeBody = (await publicMe.json()) as { role: string; isBootstrapAdmin: boolean };
      assert.equal(publicMeBody.role, 'VIEWER');
      assert.equal(publicMeBody.isBootstrapAdmin, false);

      // 5. Public user CANNOT bootstrap themselves as admin -> 403
      const publicBootstrap = await fetch(`${baseUrl}/api/auth/bootstrap-admin`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-public-user',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ displayName: 'Attacker' }),
      });
      assert.equal(publicBootstrap.status, 403);

      // 6. Designated initial admin CAN bootstrap -> 201
      const adminBootstrap = await fetch(`${baseUrl}/api/auth/bootstrap-admin`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-bootstrap-admin',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ displayName: 'Project Admin' }),
      });
      assert.equal(adminBootstrap.status, 201);
      const adminBootstrapBody = (await adminBootstrap.json()) as { role: string };
      assert.equal(adminBootstrapBody.role, 'ADMIN');

      // 7. Path poisoning matchId rejected with 400
      const badMatchRes = await fetch(`${baseUrl}/api/matches/bad$id/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-1',
          type: 'BALL',
          runsBat: 4,
          extraType: 'NONE',
          extraRuns: 0,
          isWicket: false,
          clientTimestamp: new Date().toISOString(),
        }),
      });
      assert.equal(badMatchRes.status, 400);

      // 8. Unauthorized viewer scoring rejected with 403
      const viewerScoreRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-public-user',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-unauth-1',
          type: 'BALL',
          runsBat: 1,
          extraType: 'NONE',
          extraRuns: 0,
          isWicket: false,
          clientTimestamp: new Date().toISOString(),
        }),
      });
      assert.equal(viewerScoreRes.status, 403);

      // 9. Authorized scorer idempotent scoring succeeds (201) & duplicate deduplicates (200)
      const okScoreRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-new-1',
          type: 'BALL',
          runsBat: 6,
          extraType: 'NONE',
          extraRuns: 0,
          isWicket: false,
          clientTimestamp: new Date().toISOString(),
        }),
      });
      assert.equal(okScoreRes.status, 201);

      const dupScoreRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'dup-event-1',
          type: 'BALL',
          runsBat: 6,
          extraType: 'NONE',
          extraRuns: 0,
          isWicket: false,
          clientTimestamp: new Date().toISOString(),
        }),
      });
      assert.equal(dupScoreRes.status, 200);
      const dupBody = (await dupScoreRes.json()) as { deduplicated: boolean };
      assert.equal(dupBody.deduplicated, true);

      // 10. Invalid broadcast payload rejected with 400
      const badBroadcastRes = await fetch(`${baseUrl}/api/matches/m-101/validate-broadcast`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          layoutMode: 'INVALID_LAYOUT',
          activeOverlayGraphic: 'NONE',
          showSponsorBanner: true,
        }),
      });
      assert.equal(badBroadcastRes.status, 400);
    }
  );
});

test('Cloud Run API rejects missing App Check token when ENFORCE_APP_CHECK=true', async () => {
  await withServer(
    {
      enforceAppCheck: true,
      tokens: {
        'token-scorer-1': {
          uid: 'uid-scorer-1',
          email: 'scorer@vcl-cricket.bd',
          email_verified: true,
        },
      },
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: 'Bearer token-scorer-1' },
      });
      assert.equal(res.status, 401);
    }
  );
});

test('Cloud Run scoring endpoint validates Phase 4 commands, Penalty extras, and commits event + delivery in a Firestore transaction', async () => {
  let sawBeginTx = false;
  let committedWritesCount = 0;
  let committedTxId = '';

  await withServer(
    {
      tokens: {
        'token-scorer-1': {
          uid: 'uid-scorer-1',
          email: 'scorer@vcl-cricket.bd',
          email_verified: true,
        },
      },
      fetchHandler: async (url, init) => {
        if (url.endsWith(':beginTransaction') && init?.method === 'POST') {
          sawBeginTx = true;
          return new Response(JSON.stringify({ transaction: 'tx-phase4-123' }), { status: 200 });
        }
        if (url.includes('/events/')) {
          return new Response(JSON.stringify({}), { status: 404 });
        }
        if (url.endsWith(':commit') && init?.method === 'POST') {
          const parsed = JSON.parse(String(init.body || '{}')) as {
            transaction?: string;
            writes?: unknown[];
          };
          committedTxId = parsed.transaction || '';
          committedWritesCount = Array.isArray(parsed.writes) ? parsed.writes.length : 0;
          return new Response(JSON.stringify({ writeResults: [{}, {}] }), { status: 200 });
        }
        return new Response(JSON.stringify({}), { status: 200 });
      },
    },
    async (baseUrl) => {
      // Invalid runsBat (7) rejected
      const badRunsRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-bad-runs',
          type: 'BALL',
          runsBat: 7,
          extraType: 'NONE',
          extraRuns: 0,
          isWicket: false,
          clientTimestamp: new Date().toISOString(),
        }),
      });
      assert.equal(badRunsRes.status, 400);

      // Invalid WIDE with bat runs rejected
      const badWideRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-bad-wide',
          type: 'BALL',
          runsBat: 2,
          extraType: 'WIDE',
          extraRuns: 0,
          isWicket: false,
          clientTimestamp: new Date().toISOString(),
        }),
      });
      assert.equal(badWideRes.status, 400);

      // Invalid dismissalType rejected
      const badDismissalRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-bad-wkt',
          type: 'BALL',
          runsBat: 0,
          extraType: 'NONE',
          extraRuns: 0,
          isWicket: true,
          dismissalType: 'FakeDismissal',
          clientTimestamp: new Date().toISOString(),
        }),
      });
      assert.equal(badDismissalRes.status, 400);

      // Valid PENALTY + atomic delivery write executes in Firestore transaction
      const penRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-pen-5',
          type: 'BALL',
          runsBat: 0,
          extraType: 'PENALTY',
          extraRuns: 5,
          isWicket: false,
          clientTimestamp: new Date().toISOString(),
          delivery: {
            deliveryId: 'del-evt-pen-5',
            eventId: 'evt-pen-5',
            inningsNumber: 1,
            overNumber: 0,
            ballInOver: 0,
            strikerName: 'Tanvir Ahmed',
            nonStrikerName: 'Rashedul Karim',
            bowlerName: 'Shakil Mia',
            runsBat: 0,
            extraType: 'PENALTY',
            extraRuns: 5,
            isLegalDelivery: false,
            isWicket: false,
            label: '5Pen',
          },
        }),
      });
      assert.equal(penRes.status, 201);
      const penBody = (await penRes.json()) as {
        ok: boolean;
        transactionUsed: boolean;
        deduplicated: boolean;
      };
      assert.equal(penBody.ok, true);
      assert.equal(penBody.transactionUsed, true);
      assert.equal(penBody.deduplicated, false);
      assert.equal(sawBeginTx, true);
      assert.equal(committedTxId, 'tx-phase4-123');
      assert.equal(committedWritesCount, 2);
    }
  );
});

test('Phase 9 API security: security headers, rate limiting, NoSQL/prototype injection blocking, RBAC enforcement, and audit logs', async () => {
  const auditEvents: AuditLogEntry[] = [];

  await withServer(
    {
      enforceAppCheck: true,
      rateLimitOptions: { windowMs: 60_000, publicMax: 3, authMax: 10, writeMax: 10 },
      onAuditLog: (entry) => auditEvents.push(entry),
      tokens: {
        'token-deactivated': {
          uid: 'uid-deactivated-1',
          email: 'deactivated@vcl-cricket.bd',
          email_verified: true,
        },
        'token-unassigned-scorer': {
          uid: 'uid-scorer-other',
          email: 'other@vcl-cricket.bd',
          email_verified: true,
        },
        'token-assigned-scorer': {
          uid: 'uid-scorer-ok',
          email: 'ok@vcl-cricket.bd',
          email_verified: true,
        },
      },
      fetchHandler: async (url, init) => {
        if (url.includes('/users/uid-deactivated-1')) {
          return new Response(
            JSON.stringify({
              fields: {
                role: { stringValue: 'SCORER' },
                active: { booleanValue: false },
                assignedMatchIds: { arrayValue: { values: [{ stringValue: 'm-101' }] } },
              },
            }),
            { status: 200 }
          );
        }
        if (url.includes('/users/uid-scorer-other')) {
          return new Response(
            JSON.stringify({
              fields: {
                role: { stringValue: 'SCORER' },
                active: { booleanValue: true },
                assignedMatchIds: { arrayValue: { values: [{ stringValue: 'm-999' }] } },
              },
            }),
            { status: 200 }
          );
        }
        if (url.includes('/users/uid-scorer-ok')) {
          return new Response(
            JSON.stringify({
              fields: {
                role: { stringValue: 'SCORER' },
                active: { booleanValue: true },
                assignedMatchIds: { arrayValue: { values: [{ stringValue: 'm-101' }] } },
              },
            }),
            { status: 200 }
          );
        }
        if (url.includes('/matches/m-101') && !url.includes('/events/') && !url.endsWith(':commit')) {
          return new Response(
            JSON.stringify({
              fields: {
                assignedScorerIds: { arrayValue: { values: [{ stringValue: 'uid-scorer-ok' }] } },
              },
            }),
            { status: 200 }
          );
        }
        if (url.endsWith(':commit') && init?.method === 'POST') {
          return new Response(JSON.stringify({ writeResults: [{}] }), { status: 200 });
        }
        return new Response(JSON.stringify({}), { status: 404 });
      },
    },
    async (baseUrl) => {
      // 1. Security headers verified and X-Powered-By stripped
      const h1 = await fetch(`${baseUrl}/api/health`);
      assert.equal(h1.status, 200);
      assert.equal(h1.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(h1.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.equal(h1.headers.get('x-powered-by'), null);

      // 2. Rate limiting triggers 429 on 4th request when publicMax=3
      await fetch(`${baseUrl}/api/health`);
      await fetch(`${baseUrl}/api/health`);
      const h4 = await fetch(`${baseUrl}/api/health`);
      assert.equal(h4.status, 429);
      assert.ok(Number(h4.headers.get('retry-after')) >= 1);

      // 3. Valid App Check required when ENFORCE_APP_CHECK=true
      const badAppCheck = await fetch(`${baseUrl}/api/auth/me`, {
        headers: {
          Authorization: 'Bearer token-assigned-scorer',
          'X-Firebase-AppCheck': 'invalid-app-check',
        },
      });
      assert.equal(badAppCheck.status, 401);

      // 4. Prototype pollution & NoSQL operator injection rejected with 400
      const nosqlInject = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-assigned-scorer',
          'X-Firebase-AppCheck': 'valid-app-check',
          'Content-Type': 'application/json',
        },
        body: '{"eventId":"evt-inj","type":"BALL","runsBat":0,"extraType":"NONE","extraRuns":0,"isWicket":false,"clientTimestamp":"2026-12-12T00:00:00Z","$where":"1==1"}',
      });
      assert.equal(nosqlInject.status, 400);

      const protoInject = await fetch(`${baseUrl}/api/matches/m-101/validate-broadcast`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-assigned-scorer',
          'X-Firebase-AppCheck': 'valid-app-check',
          'Content-Type': 'application/json',
        },
        body: '{"layoutMode":"16:9","activeOverlayGraphic":"NONE","showSponsorBanner":true,"__proto__":{"polluted":true}}',
      });
      assert.equal(protoInject.status, 400);

      // 5. Deactivated user blocked with 403 even with valid token & App Check
      const deactivatedRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-deactivated',
          'X-Firebase-AppCheck': 'valid-app-check',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-deact-1',
          type: 'BALL',
          runsBat: 1,
          extraType: 'NONE',
          extraRuns: 0,
          isWicket: false,
          clientTimestamp: '2026-12-12T00:00:00Z',
        }),
      });
      assert.equal(deactivatedRes.status, 403);

      // 6. Unassigned scorer blocked from m-101 with 403
      const unassignedRes = await fetch(`${baseUrl}/api/matches/m-101/validate-broadcast`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-unassigned-scorer',
          'X-Firebase-AppCheck': 'valid-app-check',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          layoutMode: '16:9',
          activeOverlayGraphic: 'OVER_COMPLETE',
          showSponsorBanner: true,
        }),
      });
      assert.equal(unassignedRes.status, 403);

      // 7. Assigned scorer can update broadcast settings including OVER_COMPLETE and valid overlayTheme
      const okBroadcastRes = await fetch(`${baseUrl}/api/matches/m-101/validate-broadcast`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-assigned-scorer',
          'X-Firebase-AppCheck': 'valid-app-check',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          layoutMode: '9:16',
          activeOverlayGraphic: 'OVER_COMPLETE',
          showSponsorBanner: false,
          overlayTheme: 'prime-broadcast',
        }),
      });
      assert.equal(okBroadcastRes.status, 200);
      const okBroadcastBody = (await okBroadcastRes.json()) as {
        overlayTheme?: string;
        overlayPath?: string;
      };
      assert.equal(okBroadcastBody.overlayTheme, 'prime-broadcast');
      assert.match(okBroadcastBody.overlayPath ?? '', /theme=prime-broadcast/);

      // 7a. New PRIME BROADCAST 2.0 theme royal-championship accepted
      const roseBroadcastRes = await fetch(`${baseUrl}/api/matches/m-101/validate-broadcast`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-assigned-scorer',
          'X-Firebase-AppCheck': 'valid-app-check',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          layoutMode: '16:9',
          activeOverlayGraphic: 'NONE',
          showSponsorBanner: true,
          overlayTheme: 'royal-championship',
        }),
      });
      assert.equal(roseBroadcastRes.status, 200);

      // 7b. Invalid overlayTheme rejected with 400
      const badThemeRes = await fetch(`${baseUrl}/api/matches/m-101/validate-broadcast`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-assigned-scorer',
          'X-Firebase-AppCheck': 'valid-app-check',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          layoutMode: '16:9',
          activeOverlayGraphic: 'NONE',
          showSponsorBanner: true,
          overlayTheme: 'neon-hack',
        }),
      });
      assert.equal(badThemeRes.status, 400);

      // 7c. Valid SQUAD_LIST + spotlightTeamId accepted; oversized spotlightPlayerId rejected with 400
      const squadOkRes = await fetch(`${baseUrl}/api/matches/m-101/validate-broadcast`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-assigned-scorer',
          'X-Firebase-AppCheck': 'valid-app-check',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          layoutMode: '16:9',
          activeOverlayGraphic: 'SQUAD_LIST',
          showSponsorBanner: false,
          spotlightTeamId: 'team-a',
        }),
      });
      assert.equal(squadOkRes.status, 200);

      const badSpotlightRes = await fetch(`${baseUrl}/api/matches/m-101/validate-broadcast`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-assigned-scorer',
          'X-Firebase-AppCheck': 'valid-app-check',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          layoutMode: '16:9',
          activeOverlayGraphic: 'PLAYER_CARD',
          showSponsorBanner: false,
          spotlightPlayerId: 'p'.repeat(130),
        }),
      });
      assert.equal(badSpotlightRes.status, 400);

      // 8. Structured audit logs captured security events without leaking tokens
      assert.ok(auditEvents.some((e) => e.outcome === 'RATE_LIMITED'));
      assert.ok(auditEvents.some((e) => e.action === 'SCORE_EVENT_AUTHZ' && e.outcome === 'DENIED'));
      assert.ok(auditEvents.some((e) => e.action === 'BROADCAST_UPDATE' && e.outcome === 'ALLOWED'));
      const serializedLogs = JSON.stringify(auditEvents);
      assert.equal(serializedLogs.includes('token-assigned-scorer'), false);
      assert.equal(serializedLogs.includes('valid-app-check'), false);
    }
  );
});

test('Cloud Run scoring endpoint falls back cleanly when beginTransaction returns 403 and flags restError on commit failure', async () => {
  await withServer(
    {
      tokens: {
        'token-scorer-1': {
          uid: 'uid-scorer-1',
          email: 'scorer@vcl-cricket.bd',
          email_verified: true,
        },
      },
      fetchHandler: async (url, init) => {
        if (url.endsWith(':beginTransaction') && init?.method === 'POST') {
          return new Response(JSON.stringify({ error: { message: 'Permission denied' } }), {
            status: 403,
          });
        }
        if (url.includes('/events/evt-tx-fallback')) {
          return new Response(JSON.stringify({}), { status: 404 });
        }
        if (url.includes('/events/evt-commit-fail')) {
          return new Response(JSON.stringify({}), { status: 404 });
        }
        if (url.endsWith(':commit') && init?.method === 'POST') {
          const bodyStr = String(init.body || '');
          if (bodyStr.includes('evt-commit-fail')) {
            return new Response(JSON.stringify({ error: { message: 'REST auth denied' } }), {
              status: 403,
            });
          }
          return new Response(JSON.stringify({ writeResults: [{}] }), { status: 200 });
        }
        return new Response(JSON.stringify({}), { status: 200 });
      },
    },
    async (baseUrl) => {
      const okRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-tx-fallback',
          type: 'BALL',
          runsBat: 4,
          extraType: 'NONE',
          extraRuns: 0,
          isWicket: false,
          clientTimestamp: '2026-12-20T12:00:00Z',
        }),
      });
      assert.equal(okRes.status, 201);
      const okBody = (await okRes.json()) as { ok: boolean; transactionUsed: boolean };
      assert.equal(okBody.ok, true);
      assert.equal(okBody.transactionUsed, false);

      const failRes = await fetch(`${baseUrl}/api/matches/m-101/score-events`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-scorer-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: 'evt-commit-fail',
          type: 'BALL',
          runsBat: 1,
          extraType: 'NONE',
          extraRuns: 0,
          isWicket: false,
          clientTimestamp: '2026-12-20T12:00:01Z',
        }),
      });
      assert.equal(failRes.status, 403);
      const failBody = (await failRes.json()) as { restError?: boolean };
      assert.equal(failBody.restError, true);
    }
  );
});

