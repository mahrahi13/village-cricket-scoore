import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_MATCHES } from '../data/sampleData';
import { EngineMatchConfig, ScoringCommand, replayScoringHistory } from './cricketEngine';
import {
  engineStateToScoreStateDoc,
  fallbackScoreStateFromMatch,
  readLocalLiveSnapshot,
  readPublicMatchCache,
  saveLocalLiveSnapshot,
  savePublicMatchCache,
} from './liveSyncBridge';

function installMockLocalStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
}

test('Phase 9 realtime sync bridge: live ScoreState projection, snapshot cache, and bounded recentBalls', () => {
  installMockLocalStorage();
  const sampleMatch = INITIAL_MATCHES[0];
  assert.ok(sampleMatch);

  const config: EngineMatchConfig = {
    matchId: sampleMatch.id,
    oversPerInnings: 10,
    maxWickets: 10,
    inningsNumber: 1,
    battingTeamId: sampleMatch.teamAId,
    bowlingTeamId: sampleMatch.teamBId,
    initialStriker: { id: 'p-1', name: 'Rafiul Hasan' },
    initialNonStriker: { id: 'p-2', name: 'Naimur Rahman' },
    initialBowler: { id: 'p-3', name: 'Mehedi Hasan' },
  };

  // Apply 14 deliveries to verify recentBalls stays strictly bounded <= 12 (Firestore rules guard)
  const commands: ScoringCommand[] = Array.from({ length: 14 }, (_, idx) => ({
    eventId: `evt-rt-${idx + 1}`,
    type: 'BALL',
    runsBat: (idx + 1) % 2 === 0 ? 4 : 1,
    extraType: 'NONE',
    extraRuns: 0,
    isWicket: false,
    clientTimestamp: '2026-12-12T10:00:00.000Z',
  }));
  const state = replayScoringHistory(config, commands);

  const scoreDoc = engineStateToScoreStateDoc(state, 14);
  assert.equal(scoreDoc.matchId, sampleMatch.id);
  assert.equal(scoreDoc.version, 14);
  assert.equal(scoreDoc.recentBalls.length, 12);
  assert.equal(scoreDoc.lastAnimationEventId, 'evt-rt-14');
  assert.equal(scoreDoc.lastAnimationType, 'FOUR');

  saveLocalLiveSnapshot(sampleMatch.id, {
    scoreState: scoreDoc,
    engineState: state,
    updatedAtIso: '2026-12-12T10:01:00.000Z',
  });
  const loadedSnapshot = readLocalLiveSnapshot(sampleMatch.id);
  assert.equal(loadedSnapshot?.scoreState.runs, scoreDoc.runs);
  assert.equal(loadedSnapshot?.scoreState.version, 14);

  const fallback = fallbackScoreStateFromMatch(sampleMatch);
  assert.equal(fallback.matchId, sampleMatch.id);

  savePublicMatchCache(sampleMatch.id, {
    scoreState: scoreDoc,
    cachedAtIso: '2026-12-12T10:01:00.000Z',
  });
  const cachedPublic = readPublicMatchCache(sampleMatch.id);
  assert.equal(cachedPublic?.scoreState?.runs, scoreDoc.runs);

  // Verify Firestore realtime listeners bound collection reads with limit()
  const firestoreSvcSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/utils/firestoreService.ts'),
    'utf8'
  );
  assert.match(firestoreSvcSrc, /subscribeMatchDeliveries[\s\S]*?limit\(250\)/);
  assert.match(firestoreSvcSrc, /subscribePublishedMatches[\s\S]*?limit\(40\)/);
});

test('Phase 9 mobile responsiveness: viewport meta, touch targets >= 44px, and narrow-screen layout structure', () => {
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  assert.match(indexHtml, /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1\.0"\s*\/>/);

  const scoringSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/LiveScoringPanel.tsx'),
    'utf8'
  );
  assert.match(scoringSrc, /min-h-\[44px\]/);
  assert.match(scoringSrc, /min-h-\[48px\]/);
  assert.match(scoringSrc, /grid-cols-3/);
  assert.match(scoringSrc, /overflow-x-auto/);

  const publicLiveSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PublicLivePage.tsx'),
    'utf8'
  );
  assert.match(publicLiveSrc, /overflow-x-auto/);
  assert.match(publicLiveSrc, /grid-cols-1/);

  const tournamentPublicSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PublicTournamentPage.tsx'),
    'utf8'
  );
  assert.match(tournamentPublicSrc, /flex-wrap/);
  assert.match(tournamentPublicSrc, /min-w-0/);

  const analyticsPanelSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TournamentAnalyticsPanel.tsx'),
    'utf8'
  );
  assert.match(analyticsPanelSrc, /overflow-x-auto/);
  assert.match(analyticsPanelSrc, /grid-cols-1/);
});

test('Phase 9 deployment & secrets hygiene: Dockerfile, .dockerignore, Cloud Build, GitHub CI, and zero leaked secrets', () => {
  const dockerfile = fs.readFileSync(path.resolve(process.cwd(), 'Dockerfile'), 'utf8');
  assert.match(dockerfile, /COPY --from=builder \/app\/server\.ts \.\/server\.ts/);
  assert.match(dockerfile, /COPY --from=builder \/app\/serverApp\.ts \.\/serverApp\.ts/);
  assert.match(dockerfile, /USER node/);
  assert.match(dockerfile, /EXPOSE 8080/);
  assert.match(dockerfile, /HEALTHCHECK/);
  assert.match(dockerfile, /CMD \["node", "server\.ts"\]/);

  const dockerignore = fs.readFileSync(path.resolve(process.cwd(), '.dockerignore'), 'utf8');
  assert.match(dockerignore, /^\.env$/m);
  assert.match(dockerignore, /^\.env\.\*$/m);
  assert.match(dockerignore, /^!\.env\.example$/m);
  assert.match(dockerignore, /^\*\.test\.ts$/m);

  const cloudbuild = fs.readFileSync(path.resolve(process.cwd(), 'cloudbuild.yaml'), 'utf8');
  assert.match(cloudbuild, /_ALLOW_PUBLIC_DEPLOY:\s*'false'/);
  assert.match(cloudbuild, /npm test/);
  assert.match(cloudbuild, /npx eslint firestore\.rules/);

  const ghCi = fs.readFileSync(path.resolve(process.cwd(), '.github/workflows/ci.yml'), 'utf8');
  assert.match(ghCi, /npm run build/);
  assert.match(ghCi, /\/api\/health/);

  const serverTs = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  const serverAppTs = fs.readFileSync(path.resolve(process.cwd(), 'serverApp.ts'), 'utf8');
  assert.match(serverTs, /import type \{ Request, Response \} from 'express';/);
  assert.match(serverAppTs, /import type \{ Express, NextFunction, Request, Response \} from 'express';/);

  // Ensure no private secrets or static demo passwords appear in source files
  const filesToScan = [
    'server.ts',
    'serverApp.ts',
    'src/firebase.ts',
    'src/components/AdminLogin.tsx',
    'src/utils/firestoreService.ts',
  ];
  for (const relPath of filesToScan) {
    const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.doesNotMatch(content, /sk-[A-Za-z0-9]{20,}/, `${relPath} must not contain secret keys`);
    assert.doesNotMatch(content, /ghp_[A-Za-z0-9]{20,}/, `${relPath} must not contain GitHub PATs`);
    assert.doesNotMatch(content, /PRIVATE KEY-----/, `${relPath} must not contain private keys`);
    assert.doesNotMatch(content, /vcl2026demo/, `${relPath} must not contain static demo passwords`);
  }
});
