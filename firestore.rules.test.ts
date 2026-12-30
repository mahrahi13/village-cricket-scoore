import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const activePath = fs.existsSync(rulesPath) ? rulesPath : draftPath;
const rulesContent = fs.readFileSync(activePath, 'utf8');

const storageRulesPath = path.resolve(process.cwd(), 'storage.rules');
const storageRulesContent = fs.readFileSync(storageRulesPath, 'utf8');

const indexesPath = path.resolve(process.cwd(), 'firestore.indexes.json');
const indexesJson = JSON.parse(fs.readFileSync(indexesPath, 'utf8')) as {
  indexes: Array<{
    collectionGroup: string;
    queryScope: string;
    fields: Array<{ fieldPath: string; order?: string; arrayConfig?: string }>;
  }>;
};

const firebaseJsonPath = path.resolve(process.cwd(), 'firebase.json');
const firebaseJson = JSON.parse(fs.readFileSync(firebaseJsonPath, 'utf8')) as {
  firestore: { rules: string; indexes: string };
  storage: { rules: string };
};

test('firestore.rules enforces Eight Pillars security invariants and RBAC non-escalation', () => {
  assert.match(rulesContent, /rules_version = '2';/);
  // Pillar 4.1: Global default-deny safety net
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  // Pillar 2 & 3: ID poisoning guard & size bounds
  assert.match(rulesContent, /function isValidId\(id\)/);
  assert.match(rulesContent, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  // Pillar 6: Strict PII isolation on users
  assert.match(rulesContent, /match \/users\/\{uid\}/);
  assert.match(rulesContent, /allow get: if isValidId\(uid\) && \(isOwner\(uid\) \|\| isAdmin\(\)\)/);
  assert.match(rulesContent, /allow list: if isAdmin\(\);/);
  // Non-escalation: Public users can only create VIEWER profiles and cannot modify role/assignedMatchIds/active
  assert.match(
    rulesContent,
    /\(incoming\(\)\.role == 'VIEWER' \|\| \(isBootstrappedAdmin\(\) && incoming\(\)\.role == 'ADMIN'\)\)/
  );
  assert.match(
    rulesContent,
    /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['displayName', 'updatedAt'\]\)/
  );
  // Pillar 5: Email verification enforced for bootstrapped admin and writes
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  // Scorer authorization gated by assignedScorerIds or ADMIN
  assert.match(rulesContent, /function isScorerForMatch\(matchId\)/);
  assert.match(rulesContent, /assignedScorerIds/);
  // Player optional photoUrl support validated cleanly
  assert.match(rulesContent, /photoUrl/);
  // Immutable deliveries, events, and activity_logs
  assert.match(rulesContent, /match \/deliveries\/\{deliveryId\}[\s\S]*?allow update, delete: if false;/);
  assert.match(rulesContent, /match \/events\/\{eventId\}[\s\S]*?allow update, delete: if false;/);
  assert.match(rulesContent, /match \/activity_logs\/\{logId\}[\s\S]*?allow update, delete: if false;/);
  // Public viewer boundary: published == true only, never blanket allow read: if true
  assert.doesNotMatch(rulesContent, /allow read: if true;/);
  assert.doesNotMatch(rulesContent, /allow list: if isSignedIn\(\);/);
  // Temporal integrity
  assert.match(rulesContent, /request\.time/);
  // Phase 3 management fields validated
  assert.match(rulesContent, /bannerUrl/);
  assert.match(rulesContent, /managerName/);
  assert.match(rulesContent, /teamAPlayingXI/);
  assert.match(rulesContent, /battingOrderTeamA/);
  // Phase 4 scoring extras and commands validated
  assert.match(rulesContent, /'PENALTY'/);
  assert.match(rulesContent, /'EDIT_LAST_BALL'/);
  assert.match(rulesContent, /'SWAP_STRIKE'/);
  // Phase 6 broadcast_settings & ScoreState isolation: only assigned scorer/admin can control broadcast
  assert.match(rulesContent, /match \/broadcast_settings\/\{settingId\}[\s\S]*?isScorerForMatch\(matchId\)/);
  assert.match(rulesContent, /'OVER_COMPLETE'/);
  assert.match(rulesContent, /overlayTheme/);
  assert.match(rulesContent, /'prime-broadcast'/);
  assert.match(rulesContent, /'midnight-pro'/);
  assert.match(rulesContent, /'emerald-league'/);
  assert.match(rulesContent, /'neon-pulse'/);
  assert.match(rulesContent, /'glass-studio'/);
  assert.match(rulesContent, /'royal-championship'/);
  assert.match(rulesContent, /'scoreline-ultra'/);
  assert.match(rulesContent, /'data-grid-pro'/);
  assert.match(rulesContent, /'boundary-burst'/);
  assert.match(rulesContent, /'retro-modern'/);
  assert.match(rulesContent, /'NO_BALL'/);
  assert.match(rulesContent, /strikerName/);
  assert.match(rulesContent, /bowlerName/);
  assert.match(rulesContent, /currentOverBalls/);
  assert.match(rulesContent, /lastCompletedOverBalls/);
  assert.match(rulesContent, /'PLAYER_CARD'/);
  assert.match(rulesContent, /'BOWLER_CARD'/);
  assert.match(rulesContent, /'PARTNERSHIP'/);
  assert.match(rulesContent, /'SQUAD_LIST'/);
  assert.match(rulesContent, /spotlightPlayerId/);
  assert.match(rulesContent, /spotlightTeamId/);
  assert.match(rulesContent, /'NEW_BATTER'/);
  assert.match(rulesContent, /'NEW_BOWLER'/);
  assert.match(rulesContent, /'INNINGS_BREAK'/);
  // 5 clean broadcast themes & A-G visibility controls validated
  assert.match(rulesContent, /function isValidOverlayVisibility\(v\)/);
  assert.match(rulesContent, /templateId/);
  assert.match(rulesContent, /overlaySize/);
  assert.match(rulesContent, /overlayPlacement/);
  assert.match(rulesContent, /safeAreaPx/);
  assert.match(rulesContent, /animationIntensity/);
  assert.match(rulesContent, /sponsorText/);
  assert.match(rulesContent, /visibilityFlags/);
  // Phase 8 tournament analytics, ICC NRR summaries, No Result, and player leaderboard fields validated
  assert.match(rulesContent, /function isValidInningsSummary\(summary\)/);
  assert.match(rulesContent, /function isValidPlayerPerfItem\(item\)/);
  assert.match(rulesContent, /'NO_RESULT'/);
  assert.match(rulesContent, /winPoints/);
  assert.match(rulesContent, /formStreak/);
  assert.match(rulesContent, /potmAwards/);
  assert.match(rulesContent, /playerPerformances/);

  // Score state publisher sanitizes status, bounds, matchId, and retries once after ID token refresh
  const serviceSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/firestoreService.ts'), 'utf8');
  assert.match(serviceSrc, /export function buildSanitizedScoreStatePayload\(/);
  assert.match(serviceSrc, /VALID_SCORE_STATE_STATUSES/);
  assert.match(serviceSrc, /user\.getIdToken\(true\)/);
  assert.match(serviceSrc, /score_state\/current rejected payload shape:/);
});

test('storage.rules protects tournament, team, and player media uploads with size and MIME validation', () => {
  assert.match(storageRulesContent, /rules_version = '2';/);
  assert.match(storageRulesContent, /service firebase\.storage/);
  assert.match(storageRulesContent, /allow read, write: if false;/);
  assert.match(storageRulesContent, /match \/tournament-logos\/\{tournamentId\}\/\{fileName\}/);
  assert.match(storageRulesContent, /match \/tournament-banners\/\{tournamentId\}\/\{fileName\}/);
  assert.match(storageRulesContent, /match \/team-logos\/\{teamId\}\/\{fileName\}/);
  assert.match(storageRulesContent, /match \/player-photos\/\{playerId\}\/\{fileName\}/);
  assert.match(storageRulesContent, /request\.resource\.size <= 2 \* 1024 \* 1024/);
  assert.match(storageRulesContent, /image\/\(png\|jpeg\|jpg\|webp\)/);
  assert.match(storageRulesContent, /request\.auth\.token\.email_verified == true/);
});

test('firestore.indexes.json and firebase.json configure required composite indexes and rules', () => {
  assert.equal(firebaseJson.firestore.rules, 'firestore.rules');
  assert.equal(firebaseJson.firestore.indexes, 'firestore.indexes.json');
  assert.equal(firebaseJson.storage.rules, 'storage.rules');

  const collections = new Set(indexesJson.indexes.map((idx) => idx.collectionGroup));
  assert.ok(collections.has('tournaments'));
  assert.ok(collections.has('teams'));
  assert.ok(collections.has('players'));
  assert.ok(collections.has('matches'));
  assert.ok(collections.has('deliveries'));

  const scorerIndex = indexesJson.indexes.find(
    (idx) =>
      idx.collectionGroup === 'matches' &&
      idx.fields.some((f) => f.fieldPath === 'assignedScorerIds' && f.arrayConfig === 'CONTAINS')
  );
  assert.ok(scorerIndex, 'matches assignedScorerIds CONTAINS composite index must exist');
});

test('firebase-applet-config.json targets custom cricket-5a418 Firebase project cleanly', () => {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
    projectId: string;
    authDomain: string;
    storageBucket: string;
    firestoreDatabaseId: string;
    measurementId?: string;
  };
  assert.equal(config.projectId, 'cricket-5a418');
  assert.equal(config.authDomain, 'cricket-5a418.firebaseapp.com');
  assert.equal(config.storageBucket, 'cricket-5a418.firebasestorage.app');
  assert.equal(config.firestoreDatabaseId, '(default)');
  assert.equal(config.measurementId, 'G-CY4S7Z950X');
});

test('Phase 7 public read-only boundary: published-only reads and strict write denial for unauthenticated viewers', () => {
  // Public top-level read collections strictly enforce existing().published == true
  for (const col of ['tournaments', 'teams', 'players']) {
    const pattern = new RegExp(
      `match \\/${col}\\/\\{[^}]+\\}[\\s\\S]*?allow get: if isValidId\\([^)]+\\) && \\(existing\\(\\)\\.published == true \\|\\| isAdmin\\(\\)\\);[\\s\\S]*?allow list: if existing\\(\\)\\.published == true \\|\\| isAdmin\\(\\);`
    );
    assert.match(rulesContent, pattern, `${col} must restrict public reads to published == true`);
  }

  // Matches and public subcollections enforce published == true or isPublishedMatch(matchId)
  assert.match(
    rulesContent,
    /match \/matches\/\{matchId\}[\s\S]*?allow get: if isValidId\(matchId\) && \(existing\(\)\.published == true \|\| isScorerForMatch\(matchId\)\);/
  );
  for (const sub of ['innings', 'deliveries', 'score_state', 'broadcast_settings']) {
    const pattern = new RegExp(
      `match \\/${sub}\\/\\{[^}]+\\}[\\s\\S]*?allow get: if[\\s\\S]*?isPublishedMatch\\(matchId\\)[\\s\\S]*?allow list: if[\\s\\S]*?isPublishedMatch\\(matchId\\)`
    );
    assert.match(
      rulesContent,
      pattern,
      `${sub} must enforce isPublishedMatch(matchId) for public read access`
    );
  }

  // Internal scoring command ledger, activity logs, and user profiles must never allow unauthenticated reads
  assert.match(
    rulesContent,
    /match \/events\/\{eventId\}[\s\S]*?allow get: if isValidId\(matchId\) && isValidId\(eventId\) && isScorerForMatch\(matchId\);[\s\S]*?allow list: if isValidId\(matchId\) && isScorerForMatch\(matchId\);/
  );
  assert.match(
    rulesContent,
    /match \/activity_logs\/\{logId\}[\s\S]*?allow get: if isValidId\(logId\) && isAdmin\(\);[\s\S]*?allow list: if isAdmin\(\);/
  );

  // Every write rule requires verified auth (isAdmin, isScorerForMatch, or isVerifiedUser)
  assert.doesNotMatch(rulesContent, /allow (write|create|update|delete): if true;/);
});

test('Phase 9 Dirty Dozen adversarial invariants enforced in firestore.rules', () => {
  // 1 & 2. Self-role escalation blocked on create & update
  assert.match(rulesContent, /incoming\(\)\.assignedMatchIds\.size\(\) == 0/);
  assert.match(rulesContent, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['displayName', 'updatedAt'\]\)/);
  // 3. PII cross-read blocked on /users/{uid}
  assert.match(rulesContent, /allow get: if isValidId\(uid\) && \(isOwner\(uid\) \|\| isAdmin\(\)\);/);
  // 4. Unpublished match leak blocked
  assert.match(rulesContent, /allow list: if existing\(\)\.published == true \|\| isAdmin\(\) \|\|/);
  // 5 & 6. Public tampering & unassigned scorer blocked
  assert.match(rulesContent, /request\.auth\.uid in get\(\/databases\/\$\(database\)\/documents\/matches\/\$\(matchId\)\)\.data\.assignedScorerIds/);
  // 7. Immutable deliveries update/delete blocked
  assert.match(rulesContent, /match \/deliveries\/\{deliveryId\}[\s\S]*?allow update, delete: if false;/);
  // 8. Shadow field injection blocked via hasOnly + hasAll on every collection
  assert.match(rulesContent, /function isValidTournament\(data\)[\s\S]*?data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesContent, /function isValidTeam\(data\)[\s\S]*?data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesContent, /function isValidPlayer\(data\)[\s\S]*?data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesContent, /function isValidMatch\(data\)[\s\S]*?data\.keys\(\)\.hasOnly\(/);
  // 9. Spoofed unverified email blocked
  assert.match(rulesContent, /function isBootstrappedAdmin\(\) \{\s*return isVerifiedUser\(\) &&/);
  // 10. Path ID poisoning blocked
  assert.match(rulesContent, /id\.size\(\) <= 128 && id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  // 11. Client timestamp forgery blocked
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt == request\.time/);
  // 12. Unbounded array bomb blocked
  assert.match(rulesContent, /data\.recentBalls\.size\(\) <= 12/);
  assert.match(rulesContent, /data\.assignedScorerIds\.size\(\) <= 10/);
});
