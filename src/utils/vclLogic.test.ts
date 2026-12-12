import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_MATCHES,
  INITIAL_PLAYERS,
  INITIAL_TEAMS,
  INITIAL_TOURNAMENTS,
} from '../data/sampleData';
import {
  filterMatches,
  filterPlayers,
  filterTeams,
  filterTournaments,
} from './filters';
import {
  getDashboardStats,
  getFormatBreakdown,
  getPrimaryLiveMatch,
  getTournamentCompletionRate,
  getTournamentFixtures,
  getTournamentStandings,
} from './selectors';
import {
  buildTossSummary,
  formatMatchOversFormat,
  getFormatDefaultOvers,
  movePlayerInBattingOrder,
  removeEntityById,
  togglePlayerInPlayingXI,
  upsertEntityById,
} from './managementHelpers';
import {
  validateLoginCredentials,
  validateMatchDraft,
  validateOptionalMediaUrl,
  validatePlayerDraft,
  validateTeamDraft,
  validateTournamentDraft,
} from './validation';

test('getDashboardStats computes accurate match and entity totals', () => {
  const stats = getDashboardStats(
    INITIAL_TOURNAMENTS,
    INITIAL_TEAMS,
    INITIAL_PLAYERS,
    INITIAL_MATCHES
  );

  assert.equal(stats.totalTournaments, INITIAL_TOURNAMENTS.length);
  assert.equal(stats.totalTeams, INITIAL_TEAMS.length);
  assert.equal(stats.totalPlayers, INITIAL_PLAYERS.length);
  assert.equal(stats.totalMatches, INITIAL_MATCHES.length);
  assert.equal(
    stats.liveMatches + stats.upcomingMatches + stats.completedMatches,
    stats.totalMatches
  );
  assert.equal(stats.liveMatches, 2);
});

test('getFormatBreakdown percentages sum sensibly and track ball types', () => {
  const breakdown = getFormatBreakdown(INITIAL_TOURNAMENTS, INITIAL_MATCHES);
  assert.equal(breakdown.length, 3);
  const tape = breakdown.find((b) => b.ballType === 'Tape Tennis');
  assert.ok(tape);
  assert.equal(tape.tournamentsCount, 2);
  assert.equal(tape.matchesCount, 3);
  assert.equal(tape.percentage, 50);
});

test('getPrimaryLiveMatch prioritizes LIVE match and completion rate clamps 0-100', () => {
  const primary = getPrimaryLiveMatch(INITIAL_MATCHES);
  assert.ok(primary);
  assert.equal(primary.status, 'LIVE');

  assert.equal(getTournamentCompletionRate(INITIAL_TOURNAMENTS[3]), 100);
  assert.equal(getTournamentCompletionRate(INITIAL_TOURNAMENTS[2]), 0);
});

test('filter functions filter accurately by query and facet', () => {
  const tapeTournaments = filterTournaments(INITIAL_TOURNAMENTS, '', 'Tape Tennis', 'ALL');
  assert.equal(tapeTournaments.length, 2);

  const boguraSearch = filterTournaments(INITIAL_TOURNAMENTS, 'bogura', 'ALL', 'ALL');
  assert.equal(boguraSearch.length, 1);
  assert.equal(boguraSearch[0].shortCode, 'BPTT');

  const liveMatches = filterMatches(
    INITIAL_MATCHES,
    INITIAL_TEAMS,
    INITIAL_TOURNAMENTS,
    'rajshahi',
    'LIVE',
    'Hard Tennis'
  );
  assert.equal(liveMatches.length, 1);
  assert.equal(liveMatches[0].id, 'm-102');

  const filteredTeams = filterTeams(INITIAL_TEAMS, 'tigers', 'ALL');
  assert.equal(filteredTeams.length, 1);
  assert.equal(filteredTeams[0].shortCode, 'BGT');

  const bowlers = filterPlayers(INITIAL_PLAYERS, INITIAL_TEAMS, '', 'Bowler', 'ALL');
  assert.equal(bowlers.length, 3);
});

test('validation helpers reject invalid payloads and accept valid drafts', () => {
  const badLogin = validateLoginCredentials('invalid-email', '123');
  assert.equal(badLogin.valid, false);
  assert.ok(badLogin.errors.email);
  assert.ok(badLogin.errors.password);

  const goodLogin = validateLoginCredentials('admin@vcl.bd', 'vcl2026');
  assert.equal(goodLogin.valid, true);

  const badTournament = validateTournamentDraft({
    name: 'AB',
    shortCode: 'X',
    district: '',
    venue: '',
    ballType: 'Tape Tennis',
    format: 'T10',
    oversPerInnings: 0,
    teamCount: 1,
    startDate: '',
    organizer: '',
  });
  assert.equal(badTournament.valid, false);
  assert.ok(badTournament.errors.name);
  assert.ok(badTournament.errors.oversPerInnings);

  const sameTeamMatch = validateMatchDraft({
    matchNumber: 'Match 99',
    tournamentId: 'trn-bogura-tape',
    teamAId: 'team-bgt',
    teamBId: 'team-bgt',
    venue: 'Bogura Ground',
    scheduledAt: 'Tomorrow 15:00',
    overs: 10,
    ballType: 'Tape Tennis',
  });
  assert.equal(sameTeamMatch.valid, false);
  assert.ok(sameTeamMatch.errors.teams);

  const validTeam = validateTeamDraft({
    name: 'Dhaka Rangers',
    shortCode: 'DHR',
    district: 'Dhaka',
    tournamentId: 'trn-bogura-tape',
    captainName: 'Mehedi Hasan',
  });
  assert.equal(validTeam.valid, true);

  const validPlayer = validatePlayerDraft({
    name: 'Sakib Mahmud',
    teamId: 'team-bgt',
    role: 'All-Rounder',
    jerseyNumber: 75,
    bowlingStyle: 'Slow left-arm orthodox',
    matches: 12,
    runs: 245,
    wickets: 14,
    strikeRate: 145.5,
    economy: 6.4,
  });
  assert.equal(validPlayer.valid, true);

  const badDateTournament = validateTournamentDraft({
    name: 'Valid Tournament Name',
    shortCode: 'VTN',
    district: 'Dhaka',
    venue: 'Mirpur Ground',
    ballType: 'Tape Tennis',
    format: 'T10',
    oversPerInnings: 10,
    teamCount: 8,
    startDate: '2026-12-20',
    endDate: '2026-12-10',
    organizer: 'Dhaka Club',
  });
  assert.equal(badDateTournament.valid, false);
  assert.ok(badDateTournament.errors.endDate);

  const badCareerStatsPlayer = validatePlayerDraft({
    name: 'Test Player',
    teamId: 'team-bgt',
    role: 'Batter',
    jerseyNumber: 10,
    bowlingStyle: 'None',
    runs: -5,
  });
  assert.equal(badCareerStatsPlayer.valid, false);
  assert.ok(badCareerStatsPlayer.errors.runs);
});

test('Phase 3 tournament fixtures, standings, CRUD helpers, Playing XI, and toss helpers behave accurately', () => {
  const fixtures = getTournamentFixtures(INITIAL_MATCHES, 'trn-bogura-tape');
  assert.equal(fixtures.length, 2);
  assert.equal(fixtures[0].status, 'LIVE');

  const standings = getTournamentStandings(INITIAL_TEAMS, 'trn-bogura-tape');
  assert.equal(standings.length, 2);
  assert.equal(standings[0].team.shortCode, 'BGT');
  assert.equal(standings[0].points, 8);

  const added = upsertEntityById(INITIAL_TOURNAMENTS, {
    ...INITIAL_TOURNAMENTS[0],
    id: 'trn-new',
    name: 'Sylhet Night Cup',
  });
  assert.equal(added.length, INITIAL_TOURNAMENTS.length + 1);
  const edited = upsertEntityById(added, {
    ...INITIAL_TOURNAMENTS[0],
    id: 'trn-new',
    name: 'Sylhet Floodlight Cup',
  });
  assert.equal(edited.length, INITIAL_TOURNAMENTS.length + 1);
  assert.equal(edited.find((t) => t.id === 'trn-new')?.name, 'Sylhet Floodlight Cup');
  const removed = removeEntityById(edited, 'trn-new');
  assert.equal(removed.length, INITIAL_TOURNAMENTS.length);

  let xi = togglePlayerInPlayingXI([], 'plr-01');
  xi = togglePlayerInPlayingXI(xi, 'plr-02');
  assert.deepEqual(xi, ['plr-01', 'plr-02']);
  const reordered = movePlayerInBattingOrder(xi, 'plr-02', 'up');
  assert.deepEqual(reordered, ['plr-02', 'plr-01']);

  const toss = buildTossSummary('team-shs', 'BOWL', INITIAL_TEAMS, 'team-bgt', 'team-shs');
  assert.equal(toss.tossSummary, 'Sherpur Strikers won the toss and elected to bowl');
  assert.equal(toss.battingFirstTeamId, 'team-bgt');

  assert.equal(getFormatDefaultOvers('T12'), 12);
  assert.equal(getFormatDefaultOvers('T20'), 20);
  assert.equal(getFormatDefaultOvers('Custom'), null);
  assert.equal(formatMatchOversFormat(15), 'T15');
  assert.equal(formatMatchOversFormat(8), 'Custom');

  let cappedXI: string[] = [];
  for (let i = 1; i <= 13; i++) {
    cappedXI = togglePlayerInPlayingXI(cappedXI, `plr-${i}`, 11);
  }
  assert.equal(cappedXI.length, 11);
  assert.equal(cappedXI.includes('plr-12'), false);
});

test('validateOptionalMediaUrl accepts safe http/https URLs and rejects unsafe schemes or oversized values', () => {
  assert.equal(validateOptionalMediaUrl(''), undefined);
  assert.equal(validateOptionalMediaUrl('https://cdn.example.com/crest.png'), undefined);
  assert.equal(validateOptionalMediaUrl('/assets/local.png'), undefined);
  assert.ok(validateOptionalMediaUrl('javascript:alert(1)'));
  assert.ok(validateOptionalMediaUrl('ftp://example.com/logo.png'));
  assert.ok(validateOptionalMediaUrl(`https://example.com/${'a'.repeat(500)}.png`));

  const badMediaTeam = validateTeamDraft({
    name: 'Barishal Wave',
    shortCode: 'BWV',
    district: 'Barishal',
    tournamentId: 'trn-bogura-tape',
    captainName: 'Sabbir Rahman',
    logoUrl: 'javascript:alert(1)',
  });
  assert.equal(badMediaTeam.valid, false);
  assert.ok(badMediaTeam.errors.logoUrl);

  const badXI = validateMatchDraft({
    matchNumber: 'Match 88',
    tournamentId: 'trn-bogura-tape',
    teamAId: 'team-bgt',
    teamBId: 'team-shs',
    venue: 'Bogura Ground',
    scheduledAt: 'Tomorrow 16:00',
    overs: 10,
    ballType: 'Tape Tennis',
    teamAPlayingXI: Array.from({ length: 12 }, (_, idx) => `p-${idx}`),
  });
  assert.equal(badXI.valid, false);
  assert.ok(badXI.errors.teamAPlayingXI);
});
