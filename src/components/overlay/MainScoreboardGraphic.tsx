import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  OverlayAnimationEvent,
  OverlayRenderData,
  computeRemainingRunsAndBalls,
  extractCurrentOverBalls,
  extractDisplayBatters,
  extractDisplayBowler,
} from './overlayUtils';
import { getThemedBallBadgeTone, resolveOverlayTheme } from './overlayThemes';
import {
  AnimatedScoreTicker,
  BroadcastAccentSweep,
  HdTeamEmblem,
  ScoreboardEventRibbon,
  ScoreboardEventWave,
  getEventFxPalette,
} from './HdOverlayPrimitives';

export const MainScoreboardGraphic: React.FC<{
  data: OverlayRenderData;
  activeAlert?: OverlayAnimationEvent | null;
  showRunRate?: boolean;
  showRecentBalls?: boolean;
}> = ({ data, activeAlert, showRunRate = true, showRecentBalls = true }) => {
  const { match, tournament, teamA, teamB, battingTeam, bowlingTeam, players, scoreState, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const fxPalette = getEventFxPalette(activeAlert?.type, theme.primaryAccent);
  const { totalOvers, target, runsNeeded, ballsRemaining } = computeRemainingRunsAndBalls(
    scoreState,
    match
  );
  const { striker, nonStriker } = extractDisplayBatters(scoreState, match, {
    players,
    battingTeam,
    bowlingTeam,
  });
  const bowler = extractDisplayBowler(scoreState, match, {
    players,
    battingTeam,
    bowlingTeam,
  });
  const currentOverBalls = extractCurrentOverBalls(scoreState);
  const visibleOverBalls = currentOverBalls.slice(-8);
  const legalInCurrentOver = currentOverBalls.filter(
    (b) => !b.includes('Wd') && !b.includes('Nb') && !b.includes('Pen') && b !== 'DB'
  ).length;
  const emptySlots = Math.max(0, 6 - legalInCurrentOver);
  const isFreshOver = currentOverBalls.length === 0;

  return (
    <div className="relative w-full max-w-[1820px] mx-auto">
      <div className="h-9 flex items-end pointer-events-none">
        <AnimatePresence>
          {fxPalette && activeAlert && (
            <ScoreboardEventRibbon
              key={`main-ribbon-${activeAlert.eventId}`}
              eventId={activeAlert.eventId}
              eventType={activeAlert.type}
              themePrimary={theme.primaryAccent}
            />
          )}
        </AnimatePresence>
      </div>

      <motion.div
        data-testid="graphic-main-scoreboard"
        data-theme={theme.id}
        data-fx={fxPalette && activeAlert ? activeAlert.type : undefined}
        initial={{ opacity: 0, y: 36 }}
        animate={{
          opacity: 1,
          y: 0,
          scale: fxPalette ? [1, 1.014, 1] : 1,
        }}
        exit={{ opacity: 0, y: 28 }}
        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        style={
          fxPalette
            ? {
                boxShadow: `0 0 42px ${fxPalette.accent}66, 0 22px 54px rgba(0,0,0,0.68)`,
              }
            : undefined
        }
        className={`relative w-full ${theme.shapeClass} ${theme.shellClass} overflow-hidden will-change-transform`}
      >
        {fxPalette && activeAlert && (
          <ScoreboardEventWave
            eventId={activeAlert.eventId}
            eventType={activeAlert.type}
            themePrimary={theme.primaryAccent}
          />
        )}

        {/* Sharp animated broadcast accent edge */}
        <BroadcastAccentSweep gradient={fxPalette ? fxPalette.gradient : theme.accentLineStyle} heightClass="h-[6px]" />

      {/* Top Broadcast Strip: Match & Target Summary */}
      <div
        className={`px-8 py-2.5 ${theme.headerBarClass} flex items-center justify-between gap-6`}
      >
        <div className="flex items-center gap-4 min-w-0">
          <span
            style={{ color: theme.primaryAccent }}
            className="font-display text-lg font-bold tracking-wider uppercase truncate"
          >
            {tournament?.name ?? 'VILLAGE CRICKET LIVE'}
          </span>
          <span className="text-white/35 text-lg" aria-hidden="true">
            |
          </span>
          <span className="text-base font-semibold text-white truncate">
            {teamA?.name ?? 'Team A'} vs {teamB?.name ?? 'Team B'}
          </span>
          <span className="text-white/35 text-lg" aria-hidden="true">
            |
          </span>
          <span className="text-sm font-semibold text-slate-200 uppercase tracking-wider whitespace-nowrap">
            INNINGS {scoreState.inningsNumber} · {match.ballType}
          </span>
        </div>

        <div className="flex items-center gap-6 font-mono-tabular text-base font-bold shrink-0">
          {target !== undefined && runsNeeded !== undefined ? (
            <span
              className={`px-4 py-0.5 rounded-md ${theme.targetStripClass} tracking-wide`}
            >
              TARGET {target} · NEED {runsNeeded} OFF {ballsRemaining} BALLS
            </span>
          ) : (
            <span className="text-slate-100">
              PARTNERSHIP{' '}
              <span style={{ color: theme.primaryAccent }}>
                {scoreState.partnershipRuns ?? 0}
              </span>{' '}
              <span className="text-slate-300 font-medium">
                ({scoreState.partnershipBalls ?? 0}b)
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Main HD Scoreboard Body */}
      <div className="grid grid-cols-12 items-stretch min-h-[126px]">
        {/* Left Hero Score Block (Angled broadcast polygon for crisp TV-network look) */}
        <div
          style={theme.scoreBlockClip ? { clipPath: theme.scoreBlockClip } : undefined}
          className={`col-span-4 ${theme.scoreBlockClass} px-7 py-4 pr-10 flex items-center gap-5 min-w-0`}
        >
          <HdTeamEmblem team={battingTeam} fallbackCode="BAT" size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <span
                className={`font-display text-2xl font-extrabold uppercase tracking-wide truncate ${theme.scoreTextClass}`}
              >
                {battingTeam?.name ?? 'Batting'}
              </span>
              <span
                className={`text-sm font-bold uppercase tracking-wider shrink-0 opacity-85 ${theme.scoreTextClass}`}
              >
                v {bowlingTeam?.shortCode ?? 'BOWL'}
              </span>
            </div>
            <div className="flex items-baseline gap-4 mt-0.5">
              <motion.span
                key={`main-score-pop-${scoreState.runs}-${scoreState.wickets}-${fxPalette && activeAlert ? activeAlert.eventId : 'idle'}`}
                initial={fxPalette ? { scale: 1.06, opacity: 0.9 } : { scale: 1.025, opacity: 0.85 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className={`font-display text-[68px] font-extrabold leading-[0.9] tracking-tight tabular-nums origin-left will-change-transform ${theme.scoreTextClass}`}
              >
                <AnimatedScoreTicker value={scoreState.runs} />
                <span className="opacity-70 mx-0.5">/</span>
                <AnimatedScoreTicker value={scoreState.wickets} />
              </motion.span>
              <span
                className={`font-mono-tabular text-2xl font-bold leading-none whitespace-nowrap ${theme.scoreTextClass} opacity-90`}
              >
                {scoreState.oversDisplay}
                <span className="text-lg opacity-75">/{totalOvers} OV</span>
              </span>
            </div>
          </div>
        </div>

        {/* Center Batters Panel */}
        <div
          className={`col-span-3 px-6 py-4 flex flex-col justify-center gap-2 border-r ${theme.dividerClass} font-mono-tabular`}
        >
          {striker.name && (
            <div className="flex items-center justify-between gap-3 text-xl">
              <span className={`font-sans font-extrabold truncate flex items-center gap-2 ${theme.titleTextClass}`}>
                <span style={{ color: theme.secondaryAccent }} className="text-base leading-none">
                  ▶
                </span>
                <span className="truncate">{striker.name}</span>
              </span>
              <span className={`font-extrabold shrink-0 ${theme.titleTextClass}`}>
                {striker.runs}
                <span className={`text-base font-medium ml-1 ${theme.mutedTextClass}`}>
                  ({striker.balls})
                </span>
              </span>
            </div>
          )}

          {nonStriker?.name && (
            <div className="flex items-center justify-between gap-3 text-xl">
              <span className={`font-sans font-semibold truncate pl-6 ${theme.mutedTextClass}`}>
                {nonStriker.name}
              </span>
              <span className={`font-bold shrink-0 ${theme.mutedTextClass}`}>
                {nonStriker.runs}
                <span className="text-base font-normal opacity-80 ml-1">
                  ({nonStriker.balls})
                </span>
              </span>
            </div>
          )}

          {showRunRate && (
            <div className="flex items-center gap-5 pt-1 text-sm font-bold">
              <span className={theme.mutedTextClass}>
                CRR{' '}
                <strong style={{ color: theme.primaryAccent }} className="text-base ml-1">
                  {scoreState.currentRunRate.toFixed(2)}
                </strong>
              </span>
              {scoreState.requiredRunRate !== undefined && (
                <span className={theme.mutedTextClass}>
                  RRR{' '}
                  <strong style={{ color: theme.secondaryAccent }} className="text-base ml-1">
                    {scoreState.requiredRunRate.toFixed(2)}
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right Bowler & Last 6 Deliveries */}
        <div className="col-span-5 px-7 py-4 flex items-center justify-between gap-6">
          <div className="min-w-0 space-y-1.5">
            {bowler.name && (
              <>
                <div className="flex items-center gap-3.5">
                  <HdTeamEmblem team={bowlingTeam} fallbackCode="BWL" size="md" />
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}
                    >
                      BOWLER
                    </p>
                    <p className={`font-sans text-2xl font-extrabold truncate leading-tight ${theme.titleTextClass}`}>
                      {bowler.name}
                    </p>
                  </div>
                </div>
                <p className="font-mono-tabular text-lg font-bold pl-1">
                  <span style={{ color: theme.primaryAccent }}>
                    {bowler.wickets}-{bowler.runsConceded}
                  </span>{' '}
                  <span className={`text-base font-semibold ${theme.mutedTextClass}`}>
                    ({bowler.overs} ov · Econ {bowler.economy})
                  </span>
                </p>
              </>
            )}
          </div>

          {showRecentBalls && (
            <div className="shrink-0 space-y-2 text-right">
              <p
                className={`text-xs font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}
              >
                {isFreshOver
                  ? scoreState.legalBalls > 0
                    ? `OVER ${Math.floor(scoreState.legalBalls / 6) + 1} · NEW BOWLER`
                    : 'THIS OVER'
                  : `THIS OVER (${Math.floor(scoreState.legalBalls / 6) + (scoreState.legalBalls > 0 && scoreState.legalBalls % 6 === 0 ? 0 : 1)})`}
              </p>
              <div className="flex items-center justify-end gap-2">
                {visibleOverBalls.map((ball, i) => {
                  const isLatestFxBall = Boolean(fxPalette && i === visibleOverBalls.length - 1);
                  return (
                    <motion.span
                      key={`${ball}-${i}-${scoreState.legalBalls}`}
                      initial={{ scale: 0.72, opacity: 0 }}
                      animate={
                        isLatestFxBall
                          ? { scale: [1, 1.24, 1.08, 1], opacity: 1 }
                          : { scale: 1, opacity: 1 }
                      }
                      transition={
                        isLatestFxBall
                          ? { duration: 0.55, ease: [0.16, 1, 0.3, 1] }
                          : { duration: 0.2, delay: i * 0.025, ease: [0.16, 1, 0.3, 1] }
                      }
                      style={
                        isLatestFxBall && fxPalette
                          ? { boxShadow: `0 0 0 3px ${fxPalette.accent}, 0 0 18px ${fxPalette.accent}` }
                          : undefined
                      }
                      className={`min-w-10 h-10 px-2 rounded-full flex items-center justify-center font-mono-tabular text-sm font-extrabold border-2 will-change-transform ${getThemedBallBadgeTone(
                        ball,
                        theme
                      )}`}
                    >
                      {ball}
                    </motion.span>
                  );
                })}
                {Array.from({ length: emptySlots }).map((_, idx) => (
                  <span
                    key={`slot-${idx}`}
                    className={`w-10 h-10 rounded-full border-2 border-dashed flex items-center justify-center font-mono-tabular text-xs font-bold opacity-40 ${
                      theme.isLight ? 'border-slate-500 text-slate-600' : 'border-white/45 text-white/60'
                    }`}
                    aria-hidden="true"
                  >
                    ·
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      </motion.div>
    </div>
  );
};
