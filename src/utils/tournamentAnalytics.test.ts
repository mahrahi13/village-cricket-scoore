import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_MATCHES,
  INITIAL_PLAYERS,
  INITIAL_TEAMS,
  INITIAL_TOURNAMENTS,
} from '../data/sampleData';
import { Match, Player, Team, Tournament } from '../types/vcl';
import {
  buildUpdatedPlayersAfterMatch,
  buildUpdatedTeamsAfterMatch,
  calculateCricketNRR,
  computeStandingsFromMatchSummaries,
  computeTournamentAnalyticsStandings,
  computeTournamentLeaderboards,
  deriveMatchOutcomeMetadata,
  formatBallsAsOvers,
  getAdjustedInningsBalls,
  groupFixturesByStage,
  parseOversDisplayToBalls,
} from './tournamentAnalytics';

const SAMPLE_LEAGUE_TOURNAMENT: Tournament = {
  id: 'trn-test-league',
  name: 'Dhaka Division Tape Cup',
  shortCode: 'DDTC',
  district: 'Dhaka',
  venue: 'Mirpur Outer Ground',
  ballType: 'Tape Tennis',
  format: 'T10',
  stageFormat: 'League',
  oversPerInnings: 10,
  teamCount: 4,
  matchesTotal: 6,
  matchesCompleted: 4,
  status: 'ACTIVE',
  startDate: '2026-12-01',
  organizer: 'Dhaka Cricket Forum',
  winPoints: 2,
  tiePoints: 1,
  noResultPoints: 1,
};

const SAMPLE_TEAMS: Team[] = [
  {
    id: 't-alpha',
    name: 'Alpha Strikers',
    shortCode: 'ALP',
    district: 'Dhaka',
    tournamentId: 'trn-test-league',
    groupName: 'Group A',
    captainName: 'Captain Alpha',
    primaryColor: '#00D9FF',
    secondaryColor: '#071426',
    matchesPlayed: 0,
    wins: 0,
    losses: 0,
    nrr: 0,
  },
  {
    id: 't-bravo',
    name: 'Bravo Riders',
    shortCode: 'BRV',
    district: 'Dhaka',
    tournamentId: 'trn-test-league',
    groupName: 'Group A',
    captainName: 'Captain Bravo',
    primaryColor: '#FF8A24',
    secondaryColor: '#071426',
    matchesPlayed: 0,
    wins: 0,
    losses: 0,
    nrr: 0,
  },
  {
    id: 't-charlie',
    name: 'Charlie Kings',
    shortCode: 'CHK',
    district: 'Dhaka',
    tournamentId: 'trn-test-league',
    groupName: 'Group B',
    captainName: 'Captain Charlie',
    primaryColor: '#10B981',
    secondaryColor: '#071426',
    matchesPlayed: 0,
    wins: 0,
    losses: 0,
    nrr: 0,
  },
  {
    id: 't-delta',
    name: 'Delta Royals',
    shortCode: 'DLR',
    district: 'Dhaka',
    tournamentId: 'trn-test-league',
    groupName: 'Group B',
    captainName: 'Captain Delta',
    primaryColor: '#F59E0B',
    secondaryColor: '#071426',
    matchesPlayed: 0,
    wins: 0,
    losses: 0,
    nrr: 0,
  },
];

describe('tournamentAnalytics: ICC NRR, Fixtures, Standings & Leaderboards', () => {
  it('enforces official ICC all-out rule on NRR overs faced divisor', () => {
    // Bravo is bowled out for 72 in 6.2 overs (38 balls) of a 10-over match.
    // Official ICC rule: divisor MUST be full scheduled 10.0 overs (60 balls), NOT 6.333!
    const allOutAdjusted = getAdjustedInningsBalls({
      battingTeamId: 't-bravo',
      bowlingTeamId: 't-alpha',
      runs: 72,
      wickets: 10,
      legalBalls: 38,
      scheduledOvers: 10,
      isAllOut: true,
      oversDisplay: '6.2',
      maxWickets: 10,
    });
    assert.equal(allOutAdjusted, 60);

    // Alpha chases 73/2 in 5.4 overs (34 balls) — not all out -> exact 34 balls (5.6667 ov)
    const chaseAdjusted = getAdjustedInningsBalls({
      battingTeamId: 't-alpha',
      bowlingTeamId: 't-bravo',
      runs: 73,
      wickets: 2,
      legalBalls: 34,
      scheduledOvers: 10,
      isAllOut: false,
      oversDisplay: '5.4',
      maxWickets: 10,
    });
    assert.equal(chaseAdjusted, 34);

    // Alpha NRR = (73 / (34/6)) - (72 / 10) = 12.88235 - 7.200 = +5.682
    const alphaNrr = calculateCricketNRR({
      runsFor: 73,
      ballsFacedAdjusted: chaseAdjusted,
      runsAgainst: 72,
      ballsBowledAdjusted: allOutAdjusted,
    });
    assert.equal(alphaNrr, 5.682);

    // Bravo NRR = (72 / 10) - (73 / (34/6)) = -5.682
    const bravoNrr = calculateCricketNRR({
      runsFor: 72,
      ballsFacedAdjusted: allOutAdjusted,
      runsAgainst: 73,
      ballsBowledAdjusted: chaseAdjusted,
    });
    assert.equal(bravoNrr, -5.682);

    assert.equal(parseOversDisplayToBalls('7.4'), 46);
    assert.equal(formatBallsAsOvers(46), '7.4');
  });

  it('computes league standings with Wins, Losses, Ties, No Results, and ICC NRR accurately', () => {
    const matches: Match[] = [
      // Match 1: Alpha beats Bravo (Bravo bowled out in 6.2 ov of 10-over match)
      {
        id: 'm1',
        matchNumber: 'Match 01 · League',
        tournamentId: 'trn-test-league',
        teamAId: 't-alpha',
        teamBId: 't-bravo',
        venue: 'Mirpur',
        scheduledAt: '01 Dec',
        overs: 10,
        ballType: 'Tape Tennis',
        format: 'T10',
        stageLabel: 'League Stage',
        status: 'COMPLETED',
        tossSummary: 'Alpha bowled first',
        resultType: 'WIN',
        winnerTeamId: 't-alpha',
        loserTeamId: 't-bravo',
        resultSummary: 'Alpha Strikers won by 8 wickets',
        innings1Summary: {
          battingTeamId: 't-bravo',
          bowlingTeamId: 't-alpha',
          runs: 72,
          wickets: 10,
          legalBalls: 38,
          scheduledOvers: 10,
          isAllOut: true,
          oversDisplay: '6.2',
        },
        innings2Summary: {
          battingTeamId: 't-alpha',
          bowlingTeamId: 't-bravo',
          runs: 73,
          wickets: 2,
          legalBalls: 34,
          scheduledOvers: 10,
          isAllOut: false,
          oversDisplay: '5.4',
        },
      },
      // Match 2: Charlie vs Delta Tie (100/5 vs 100/6 in 10.0 ov each)
      {
        id: 'm2',
        matchNumber: 'Match 02 · League',
        tournamentId: 'trn-test-league',
        teamAId: 't-charlie',
        teamBId: 't-delta',
        venue: 'Mirpur',
        scheduledAt: '02 Dec',
        overs: 10,
        ballType: 'Tape Tennis',
        format: 'T10',
        stageLabel: 'League Stage',
        status: 'COMPLETED',
        tossSummary: 'Charlie batted first',
        resultType: 'TIE',
        resultSummary: 'Match Tied',
        innings1Summary: {
          battingTeamId: 't-charlie',
          bowlingTeamId: 't-delta',
          runs: 100,
          wickets: 5,
          legalBalls: 60,
          scheduledOvers: 10,
          isAllOut: false,
          oversDisplay: '10.0',
        },
        innings2Summary: {
          battingTeamId: 't-delta',
          bowlingTeamId: 't-charlie',
          runs: 100,
          wickets: 6,
          legalBalls: 60,
          scheduledOvers: 10,
          isAllOut: false,
          oversDisplay: '10.0',
        },
      },
      // Match 3: Alpha vs Charlie washed out (NO_RESULT) -> +1 match, +1 point each, NO effect on NRR
      {
        id: 'm3',
        matchNumber: 'Match 03 · League',
        tournamentId: 'trn-test-league',
        teamAId: 't-alpha',
        teamBId: 't-charlie',
        venue: 'Mirpur',
        scheduledAt: '03 Dec',
        overs: 10,
        ballType: 'Tape Tennis',
        format: 'T10',
        stageLabel: 'League Stage',
        status: 'COMPLETED',
        tossSummary: 'Rain delay',
        resultType: 'NO_RESULT',
        resultSummary: 'No Result (Rain Washout)',
      },
    ];

    const standings = computeStandingsFromMatchSummaries({
      tournament: SAMPLE_LEAGUE_TOURNAMENT,
      tournamentId: 'trn-test-league',
      teams: SAMPLE_TEAMS,
      matches,
    });

    const alpha = standings.find((r) => r.team.id === 't-alpha')!;
    const bravo = standings.find((r) => r.team.id === 't-bravo')!;
    const charlie = standings.find((r) => r.team.id === 't-charlie')!;
    const delta = standings.find((r) => r.team.id === 't-delta')!;

    assert.equal(alpha.played, 2);
    assert.equal(alpha.wins, 1);
    assert.equal(alpha.noResults, 1);
    assert.equal(alpha.points, 3);
    assert.equal(alpha.nrr, 5.682);
    assert.deepEqual(alpha.formStreak, ['W', 'NR']);

    assert.equal(charlie.played, 2);
    assert.equal(charlie.ties, 1);
    assert.equal(charlie.noResults, 1);
    assert.equal(charlie.points, 2);
    assert.equal(charlie.nrr, 0);

    assert.equal(delta.played, 1);
    assert.equal(delta.ties, 1);
    assert.equal(delta.points, 1);
    assert.equal(delta.nrr, 0);

    assert.equal(bravo.played, 1);
    assert.equal(bravo.losses, 1);
    assert.equal(bravo.points, 0);
    assert.equal(bravo.nrr, -5.682);

    // Ordering: Alpha (3 pts) > Charlie (2 pts) > Delta (1 pt) > Bravo (0 pts)
    assert.deepEqual(
      standings.map((r) => r.team.id),
      ['t-alpha', 't-charlie', 't-delta', 't-bravo']
    );
  });

  it('ranks Group + Knockout standings per group for qualification badges', () => {
    const groupTournament: Tournament = {
      ...SAMPLE_LEAGUE_TOURNAMENT,
      id: 'trn-group',
      stageFormat: 'Group + Knockout',
    };
    const groupedTeams = SAMPLE_TEAMS.map((t) => ({
      ...t,
      tournamentId: 'trn-group',
      matchesPlayed: 2,
      wins: t.id === 't-alpha' || t.id === 't-charlie' ? 2 : 0,
      losses: t.id === 't-alpha' || t.id === 't-charlie' ? 0 : 2,
      points: t.id === 't-alpha' || t.id === 't-charlie' ? 4 : 0,
      nrr: t.id === 't-alpha' || t.id === 't-charlie' ? 1.5 : -1.5,
      runsFor: 180,
      ballsFacedAdjusted: 120,
      runsAgainst: 150,
      ballsBowledAdjusted: 120,
    }));

    const standings = computeTournamentAnalyticsStandings({
      tournament: groupTournament,
      tournamentId: 'trn-group',
      teams: groupedTeams,
      matches: [],
    });

    assert.equal(standings.filter((s) => s.qualified).length, 4);
  });

  it('computes player leaderboards (Runs, Wickets, Strike Rate, Economy, POTM, MVP) with qualification filters', () => {
    const players: Player[] = [
      {
        id: 'p1',
        name: 'Tamim Open',
        teamId: 't-alpha',
        role: 'Batter',
        battingStyle: 'Left-hand bat',
        bowlingStyle: 'None',
        jerseyNumber: 28,
        matches: 3,
        runs: 145,
        ballsFaced: 80,
        fours: 14,
        sixes: 7,
        highestScore: 68,
        wickets: 0,
        oversBalls: 0,
        runsConceded: 0,
        maidens: 0,
        potmAwards: 2,
        strikeRate: 181.3,
        economy: 0,
      },
      {
        id: 'p2',
        name: 'Cameo Finisher',
        teamId: 't-alpha',
        role: 'Batter',
        battingStyle: 'Right-hand bat',
        bowlingStyle: 'None',
        jerseyNumber: 9,
        matches: 1,
        runs: 18,
        ballsFaced: 5, // Below 10-ball min qualification! SR = 360.0
        fours: 0,
        sixes: 3,
        highestScore: 18,
        wickets: 0,
        oversBalls: 0,
        runsConceded: 0,
        maidens: 0,
        potmAwards: 0,
        strikeRate: 360.0,
        economy: 0,
      },
      {
        id: 'p3',
        name: 'Mustafiz Ace',
        teamId: 't-bravo',
        role: 'Bowler',
        battingStyle: 'Left-hand bat',
        bowlingStyle: 'Left-arm fast',
        jerseyNumber: 90,
        matches: 3,
        runs: 12,
        ballsFaced: 14,
        fours: 1,
        sixes: 0,
        highestScore: 8,
        wickets: 8,
        oversBalls: 36, // 6.0 overs >= 2.0 ov min qualification
        runsConceded: 27, // Econ = 4.50
        maidens: 1,
        potmAwards: 1,
        strikeRate: 85.7,
        economy: 4.5,
      },
      {
        id: 'p4',
        name: 'Part Timer',
        teamId: 't-bravo',
        role: 'All-Rounder',
        battingStyle: 'Right-hand bat',
        bowlingStyle: 'Right-arm offbreak',
        jerseyNumber: 15,
        matches: 1,
        runs: 22,
        ballsFaced: 15,
        wickets: 1,
        oversBalls: 6, // Below 12-ball min qualification! Econ = 2.00
        runsConceded: 2,
        maidens: 0,
        potmAwards: 0,
        strikeRate: 146.7,
        economy: 2.0,
      },
    ];

    const matches: Match[] = [
      {
        id: 'm-potm-1',
        matchNumber: 'Final · DDTC',
        tournamentId: 'trn-test-league',
        teamAId: 't-alpha',
        teamBId: 't-bravo',
        venue: 'Mirpur',
        scheduledAt: '10 Dec',
        overs: 10,
        ballType: 'Tape Tennis',
        format: 'T10',
        status: 'COMPLETED',
        tossSummary: 'Alpha elected to bat',
        resultType: 'WIN',
        winnerTeamId: 't-alpha',
        resultSummary: 'Alpha Strikers won by 18 runs',
        playerOfMatch: 'Tamim Open (68 off 31)',
        potmPlayerId: 'p1',
        statsApplied: true,
      },
    ];

    const boards = computeTournamentLeaderboards({
      tournament: SAMPLE_LEAGUE_TOURNAMENT,
      tournamentId: 'trn-test-league',
      teams: SAMPLE_TEAMS,
      players,
      matches,
    });

    assert.equal(boards.topRunScorers[0].playerId, 'p1');
    assert.equal(boards.topWicketTakers[0].playerId, 'p3');
    // Best Strike Rate ignores p2 (only 5 balls < 10 min qualification)
    assert.equal(boards.bestStrikeRate[0].playerId, 'p1');
    // Best Economy ignores p4 (only 6 balls < 12 min qualification)
    assert.equal(boards.bestEconomy[0].playerId, 'p3');
    assert.equal(boards.potmLeaderboard[0].playerId, 'p1');
    assert.equal(boards.potmLeaderboard[0].potmAwards, 2);
    assert.equal(boards.potmMatches.length, 1);
    assert.equal(boards.mvpLeaderboard[0].playerId, 'p1');
  });

  it('builds deterministic team & player post-match updates and derives match outcome metadata', () => {
    const outcome = deriveMatchOutcomeMetadata({
      firstInnings: {
        battingTeamId: 't-alpha',
        bowlingTeamId: 't-bravo',
        runs: 112,
        wickets: 6,
        legalBalls: 60,
        scheduledOvers: 10,
        isAllOut: false,
        oversDisplay: '10.0',
      },
      secondInnings: {
        battingTeamId: 't-bravo',
        bowlingTeamId: 't-alpha',
        runs: 113,
        wickets: 4,
        legalBalls: 54,
        scheduledOvers: 10,
        isAllOut: false,
        oversDisplay: '9.0',
      },
      teamNames: { 't-alpha': 'Alpha Strikers', 't-bravo': 'Bravo Riders' },
    });
    assert.equal(outcome.resultType, 'WIN');
    assert.equal(outcome.winnerTeamId, 't-bravo');
    assert.equal(outcome.resultSummary, 'Bravo Riders won by 6 wickets');

    const updatedTeams = buildUpdatedTeamsAfterMatch({
      tournament: SAMPLE_LEAGUE_TOURNAMENT,
      teams: SAMPLE_TEAMS,
      match: {
        id: 'm-update',
        matchNumber: 'Match 05',
        tournamentId: 'trn-test-league',
        teamAId: 't-alpha',
        teamBId: 't-bravo',
        venue: 'Mirpur',
        scheduledAt: 'Today',
        overs: 10,
        ballType: 'Tape Tennis',
        format: 'T10',
        status: 'COMPLETED',
        tossSummary: 'Alpha batted',
        resultType: outcome.resultType,
        winnerTeamId: outcome.winnerTeamId,
        loserTeamId: outcome.loserTeamId,
        innings1Summary: {
          battingTeamId: 't-alpha',
          bowlingTeamId: 't-bravo',
          runs: 112,
          wickets: 6,
          legalBalls: 60,
          scheduledOvers: 10,
          isAllOut: false,
          oversDisplay: '10.0',
        },
        innings2Summary: {
          battingTeamId: 't-bravo',
          bowlingTeamId: 't-alpha',
          runs: 113,
          wickets: 4,
          legalBalls: 54,
          scheduledOvers: 10,
          isAllOut: false,
          oversDisplay: '9.0',
        },
      },
    });
    const updBravo = updatedTeams.find((t) => t.id === 't-bravo')!;
    const updAlpha = updatedTeams.find((t) => t.id === 't-alpha')!;
    assert.equal(updBravo.wins, 1);
    assert.equal(updBravo.points, 2);
    assert.equal(updBravo.nrr, 1.356);
    assert.equal(updAlpha.losses, 1);
    assert.equal(updAlpha.nrr, -1.356);

    const updatedPlayers = buildUpdatedPlayersAfterMatch({
      players: [
        {
          id: 'p1',
          name: 'Batter One',
          teamId: 't-bravo',
          role: 'Batter',
          battingStyle: 'Right-hand bat',
          bowlingStyle: 'None',
          jerseyNumber: 7,
          matches: 2,
          runs: 80,
          ballsFaced: 50,
          fours: 8,
          sixes: 2,
          highestScore: 45,
          wickets: 0,
          oversBalls: 0,
          runsConceded: 0,
          maidens: 0,
          potmAwards: 0,
          strikeRate: 160,
          economy: 0,
        },
      ],
      performances: [
        {
          playerId: 'p1',
          name: 'Batter One',
          teamId: 't-bravo',
          runs: 55,
          balls: 25,
          fours: 5,
          sixes: 3,
          isOut: false,
          oversBalls: 0,
          maidens: 0,
          runsConceded: 0,
          wickets: 0,
        },
      ],
      potmPlayerId: 'p1',
    });

    assert.equal(updatedPlayers.length, 1);
    assert.equal(updatedPlayers[0].matches, 3);
    assert.equal(updatedPlayers[0].runs, 135);
    assert.equal(updatedPlayers[0].ballsFaced, 75);
    assert.equal(updatedPlayers[0].highestScore, 55);
    assert.equal(updatedPlayers[0].potmAwards, 1);
    assert.equal(updatedPlayers[0].strikeRate, 180.0);
  });

  it('groups initial sample tournament fixtures & analytics accurately', () => {
    const groups = groupFixturesByStage(
      INITIAL_MATCHES.filter((m) => m.tournamentId === 'trn-bogura-tape')
    );
    assert.equal(groups.length, 2);
    const sylhetBoards = computeTournamentLeaderboards({
      tournament: INITIAL_TOURNAMENTS[3],
      tournamentId: 'trn-sylhet-knockout',
      teams: INITIAL_TEAMS,
      players: INITIAL_PLAYERS,
      matches: INITIAL_MATCHES,
    });
    assert.ok(sylhetBoards.topWicketTakers.length >= 1);
    assert.ok(sylhetBoards.potmMatches.length >= 1);
  });
});
