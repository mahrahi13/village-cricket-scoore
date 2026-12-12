import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildPageSeoMetadata } from './seoMetadata';
import { INITIAL_MATCHES, INITIAL_TEAMS, INITIAL_TOURNAMENTS } from '../data/sampleData';

describe('seoMetadata', () => {
  const match = INITIAL_MATCHES[0];
  const tournament = INITIAL_TOURNAMENTS.find((t) => t.id === match.tournamentId);
  const teamA = INITIAL_TEAMS.find((t) => t.id === match.teamAId);
  const teamB = INITIAL_TEAMS.find((t) => t.id === match.teamBId);

  it('builds SportsEvent metadata and canonical paths for /live/:matchId and /scorecard/:matchId', () => {
    const liveMeta = buildPageSeoMetadata({
      route: 'live',
      match,
      tournament,
      teamA,
      teamB,
    });
    assert.ok(liveMeta.title.includes('BGT vs SHS'));
    assert.ok(liveMeta.title.includes('Live Score'));
    assert.equal(liveMeta.canonicalPath, `/live/${match.id}`);
    assert.equal(liveMeta.structuredData['@type'], 'SportsEvent');

    const cardMeta = buildPageSeoMetadata({
      route: 'scorecard',
      match,
      tournament,
      teamA,
      teamB,
    });
    assert.ok(cardMeta.title.includes('Full Scorecard'));
    assert.equal(cardMeta.canonicalPath, `/scorecard/${match.id}`);
  });

  it('builds CollectionPage metadata for /live directory', () => {
    const hubMeta = buildPageSeoMetadata({ route: 'liveHub' });
    assert.ok(hubMeta.title.includes('Live Cricket Scores'));
    assert.equal(hubMeta.canonicalPath, '/live');
    assert.equal(hubMeta.structuredData['@type'], 'CollectionPage');
  });

  it('builds SportsEvent metadata and canonical path for /tournament/:tournamentId', () => {
    assert.ok(tournament);
    const trnMeta = buildPageSeoMetadata({ route: 'tournament', tournament });
    assert.ok(trnMeta.title.includes(tournament.name));
    assert.ok(trnMeta.title.includes('NRR'));
    assert.equal(trnMeta.canonicalPath, `/tournament/${tournament.id}`);
    assert.equal(trnMeta.structuredData['@type'], 'SportsEvent');
  });
});
