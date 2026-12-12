import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildPublicScorecards } from './publicScorecard';
import { INITIAL_MATCHES } from '../data/sampleData';
import type { DeliveryDoc, InningsDoc, LiveScoreStateDoc } from './firestoreService';

describe('publicScorecard reconstruction', () => {
  const match = INITIAL_MATCHES[0];

  it('reconstructs batting, bowling, extras, fall of wickets, and partnerships from Firestore deliveries', () => {
    const scoreState: LiveScoreStateDoc = {
      matchId: match.id,
      status: 'LIVE',
      inningsNumber: 1,
      battingTeamId: match.teamAId,
      runs: 18,
      wickets: 1,
      legalBalls: 6,
      oversDisplay: '1.0',
      currentRunRate: 18.0,
      partnershipRuns: 4,
      partnershipBalls: 1,
      strikerName: 'Rashedul Karim',
      nonStrikerName: 'New Batter',
      recentBalls: ['4', 'Wd', '6', '1lb', 'W', '4'],
      version: 6,
    };

    // Stored desc by createdAt as returned by Firestore subscription
    const deliveriesDesc: DeliveryDoc[] = [
      {
        deliveryId: 'd-6',
        eventId: 'e-6',
        inningsNumber: 1,
        overNumber: 1,
        ballInOver: 6,
        strikerName: 'Rashedul Karim',
        nonStrikerName: 'New Batter',
        bowlerName: 'Imranuzzaman',
        runsBat: 4,
        extraType: 'NONE',
        extraRuns: 0,
        isLegalDelivery: true,
        isWicket: false,
        label: '4',
      },
      {
        deliveryId: 'd-5',
        eventId: 'e-5',
        inningsNumber: 1,
        overNumber: 1,
        ballInOver: 5,
        strikerName: 'Shakil Mia',
        nonStrikerName: 'Rashedul Karim',
        bowlerName: 'Imranuzzaman',
        runsBat: 0,
        extraType: 'NONE',
        extraRuns: 0,
        isLegalDelivery: true,
        isWicket: true,
        dismissalType: 'Bowled',
        label: 'W',
      },
      {
        deliveryId: 'd-4',
        eventId: 'e-4',
        inningsNumber: 1,
        overNumber: 1,
        ballInOver: 4,
        strikerName: 'Shakil Mia',
        nonStrikerName: 'Rashedul Karim',
        bowlerName: 'Imranuzzaman',
        runsBat: 0,
        extraType: 'LEG_BYE',
        extraRuns: 1,
        isLegalDelivery: true,
        isWicket: false,
        label: '1lb',
      },
      {
        deliveryId: 'd-3',
        eventId: 'e-3',
        inningsNumber: 1,
        overNumber: 1,
        ballInOver: 3,
        strikerName: 'Rashedul Karim',
        nonStrikerName: 'Shakil Mia',
        bowlerName: 'Imranuzzaman',
        runsBat: 6,
        extraType: 'NONE',
        extraRuns: 0,
        isLegalDelivery: true,
        isWicket: false,
        label: '6',
      },
      {
        deliveryId: 'd-2',
        eventId: 'e-2',
        inningsNumber: 1,
        overNumber: 1,
        ballInOver: 2,
        strikerName: 'Rashedul Karim',
        nonStrikerName: 'Shakil Mia',
        bowlerName: 'Imranuzzaman',
        runsBat: 0,
        extraType: 'WIDE',
        extraRuns: 0,
        isLegalDelivery: false,
        isWicket: false,
        label: 'Wd',
      },
      {
        deliveryId: 'd-1',
        eventId: 'e-1',
        inningsNumber: 1,
        overNumber: 1,
        ballInOver: 1,
        strikerName: 'Rashedul Karim',
        nonStrikerName: 'Shakil Mia',
        bowlerName: 'Imranuzzaman',
        runsBat: 4,
        extraType: 'NONE',
        extraRuns: 0,
        isLegalDelivery: true,
        isWicket: false,
        label: '4',
      },
    ];

    // Also provide another legal ball to reach 1.0 over cleanly (6 legal deliveries): add a dot ball before d-6 -> actually d-1,d-3,d-4,d-5,d-6 is 5 legal balls, let's check bowler legalBalls
    const inningsDocs: InningsDoc[] = [
      {
        inningsNumber: 1,
        battingTeamId: match.teamAId,
        bowlingTeamId: match.teamBId,
        runs: 16,
        wickets: 1,
        legalBalls: 5,
        oversDisplay: '0.5',
        status: 'IN_PROGRESS',
      },
    ];

    const cards = buildPublicScorecards({
      match,
      scoreState,
      deliveries: deliveriesDesc,
      inningsDocs,
    });

    assert.equal(cards.length, 1);
    const c = cards[0];
    assert.equal(c.extras.wides, 1);
    assert.equal(c.extras.legByes, 1);
    assert.equal(c.extras.total, 2);

    const rashedul = c.batters.find((b) => b.name === 'Rashedul Karim');
    assert.equal(rashedul?.runs, 14);
    assert.equal(rashedul?.balls, 3);
    assert.equal(rashedul?.fours, 2);
    assert.equal(rashedul?.sixes, 1);
    assert.equal(rashedul?.onStrike, true);

    const shakil = c.batters.find((b) => b.name === 'Shakil Mia');
    assert.equal(shakil?.isOut, true);
    assert.equal(shakil?.dismissalText, 'b Imranuzzaman');

    const imran = c.bowlers.find((bw) => bw.name === 'Imranuzzaman');
    assert.equal(imran?.wickets, 1);
    assert.equal(imran?.wides, 1);
    assert.equal(imran?.runsConceded, 15); // 4 + 1(wd) + 6 + 4 (leg bye excluded)

    assert.equal(c.fallOfWickets.length, 1);
    assert.equal(c.fallOfWickets[0].batterName, 'Shakil Mia');
    assert.equal(c.fallOfWickets[0].score, 12);
    assert.equal(c.partnership.runs, 4);
    assert.equal(c.partnerships.length, 2);
    assert.equal(c.partnerships[0].runs, 12);
    assert.equal(c.partnerships[0].isUnbeaten, false);
    assert.equal(c.partnerships[1].runs, 4);
    assert.equal(c.partnerships[1].isUnbeaten, true);
  });
});
