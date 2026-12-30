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

export const CompactLowerThirdGraphic: React.FC<{
  data: OverlayRenderData;
  activeAlert?: OverlayAnimationEvent | null;
  showRunRate?: boolean;
  showRecentBalls?: boolean;
}> = ({ data, activeAlert, showRunRate = true, showRecentBalls = true }) => {
  const { match, battingTeam, bowlingTeam, players, scoreState, settings } = data;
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

  return (
    <div className="relative w-full max-w-[1780px] mx-auto">
      <div className="h-9 flex items-end pointer-events-none">
        <AnimatePresence>
          {fxPalette && activeAlert && (
            <ScoreboardEventRibbon
              key={`lt-ribbon-${activeAlert.eventId}`}
              eventId={activeAlert.eventId}
              eventType={activeAlert.type}
              themePrimary={theme.primaryAccent}
            />
          )}
        </AnimatePresence>
      </div>

      <motion.div
        data-testid="graphic-lower-third"
        data-theme={theme.id}
        data-fx={fxPalette && activeAlert ? activeAlert.type : undefined}
        initial={{ opacity: 0, y: 28 }}
        animate={{
          opacity: 1,
          y: 0,
          scale: fxPalette ? [1, 1.015, 1] : 1,
        }}
        exit={{ opacity: 0, y: 22 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        style={
          fxPalette
            ? {
                boxShadow: `0 0 38px ${fxPalette.accent}66, 0 18px 48px rgba(0,0,0,0.65)`,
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

        <BroadcastAccentSweep gradient={fxPalette ? fxPalette.gradient : theme.accentLineStyle} heightClass="h-[4px]" />

      <div className="flex items-stretch min-h-[88px]">
        {/* Compact Hero Score Block */}
        <div
          style={theme.scoreBlockClip ? { clipPath: theme.scoreBlockClip } : undefined}
          className={`${theme.scoreBlockClass} pl-5 pr-9 py-2.5 flex items-center gap-4 shrink-0`}
        >
          <HdTeamEmblem team={battingTeam} fallbackCode="BAT" size="md" />
          <div>
            <div className={`flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${theme.scoreTextClass} opacity-85`}>
              <span>{battingTeam?.shortCode ?? 'BAT'}</span>
              <span aria-hidden="true">v</span>
              <span>{bowlingTeam?.shortCode ?? 'BOWL'}</span>
              <span aria-hidden="true">·</span>
              <span>INN {scoreState.inningsNumber}</span>
            </div>
            <div className="flex items-baseline gap-3">
              <motion.span
                key={`lt-score-pop-${scoreState.runs}-${scoreState.wickets}-${fxPalette && activeAlert ? activeAlert.eventId : 'idle'}`}
                initial={fxPalette ? { scale: 1.07, opacity: 0.9 } : { scale: 1.03, opacity: 0.85 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                className={`font-display text-[48px] font-extrabold leading-none tracking-tight tabular-nums origin-left will-change-transform ${theme.scoreTextClass}`}
              >
                <AnimatedScoreTicker value={scoreState.runs} />
                <span className="opacity-70">/</span>
                <AnimatedScoreTicker value={scoreState.wickets} />
              </motion.span>
              <span className={`font-mono-tabular text-xl font-bold ${theme.scoreTextClass} opacity-90`}>
                ({scoreState.oversDisplay}/{totalOvers})
              </span>
            </div>
          </div>
        </div>

        {/* Batters & Bowler Stream */}
        <div className="flex-1 px-6 py-2.5 flex items-center justify-between gap-6 min-w-0">
          <div className="flex items-center gap-7 font-mono-tabular text-lg min-w-0">
            {striker.name && (
              <div className="flex items-center gap-2 min-w-0">
                <span style={{ color: theme.secondaryAccent }} className="text-sm leading-none">
                  ▶
                </span>
                <span className={`font-sans font-extrabold truncate ${theme.titleTextClass}`}>
                  {striker.name}
                </span>
                <span style={{ color: theme.primaryAccent }} className="font-extrabold shrink-0">
                  {striker.runs}({striker.balls})
                </span>
              </div>
            )}
            {nonStriker?.name && (
              <div className={`flex items-center gap-2 min-w-0 ${theme.mutedTextClass}`}>
                <span className="font-sans font-semibold truncate">{nonStriker.name}</span>
                <span className={`font-bold shrink-0 ${theme.titleTextClass}`}>
                  {nonStriker.runs}({nonStriker.balls})
                </span>
              </div>
            )}
          </div>

          <div
            className={`flex items-center gap-6 border-l ${theme.dividerClass} pl-6 font-mono-tabular shrink-0`}
          >
            <div>
              {bowler.name && (
                <p className={`font-sans text-lg font-extrabold leading-tight ${theme.titleTextClass}`}>
                  {bowler.name}{' '}
                  <span style={{ color: theme.primaryAccent }} className="font-mono-tabular ml-1">
                    {bowler.wickets}-{bowler.runsConceded} ({bowler.overs})
                  </span>
                </p>
              )}
              <p className={`text-sm font-bold mt-0.5 ${theme.mutedTextClass}`}>
                {showRunRate && (
                  <>
                    CRR <strong className={theme.titleTextClass}>{scoreState.currentRunRate.toFixed(2)}</strong>
                  </>
                )}
                {target !== undefined && runsNeeded !== undefined ? (
                  <span style={{ color: theme.secondaryAccent }} className={showRunRate ? 'ml-2' : ''}>
                    {showRunRate ? '· ' : ''}Target {target} (Need {runsNeeded}/{ballsRemaining}b
                    {showRunRate ? ` · RRR ${scoreState.requiredRunRate?.toFixed(2) ?? '0.00'}` : ''})
                  </span>
                ) : null}
              </p>
            </div>

            {showRecentBalls && (
              <div className="flex items-center gap-1.5">
                {visibleOverBalls.map((ball, i) => {
                  const isLatestFxBall = Boolean(fxPalette && i === visibleOverBalls.length - 1);
                  return (
                    <motion.span
                      key={`${ball}-${i}-${scoreState.legalBalls}`}
                      initial={false}
                      animate={
                        isLatestFxBall ? { scale: [1, 1.24, 1.08, 1] } : { scale: 1 }
                      }
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      style={
                        isLatestFxBall && fxPalette
                          ? { boxShadow: `0 0 0 3px ${fxPalette.accent}, 0 0 16px ${fxPalette.accent}` }
                          : undefined
                      }
                      className={`min-w-9 h-9 px-2 rounded-full flex items-center justify-center font-mono-tabular text-sm font-extrabold border-2 will-change-transform ${getThemedBallBadgeTone(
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
                    key={`lt-slot-${idx}`}
                    className={`w-8 h-8 rounded-full border-2 border-dashed flex items-center justify-center text-[10px] font-bold opacity-35 ${
                      theme.isLight ? 'border-slate-500 text-slate-600' : 'border-white/40 text-white/60'
                    }`}
                    aria-hidden="true"
                  >
                    ·
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      </motion.div>
    </div>
  );
};
