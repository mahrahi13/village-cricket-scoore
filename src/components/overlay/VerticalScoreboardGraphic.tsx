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

export const VerticalScoreboardGraphic: React.FC<{
  data: OverlayRenderData;
  activeAlert?: OverlayAnimationEvent | null;
  showRunRate?: boolean;
  showRecentBalls?: boolean;
}> = ({ data, activeAlert, showRunRate = true, showRecentBalls = true }) => {
  const { match, tournament, battingTeam, bowlingTeam, players, scoreState, settings } = data;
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
    <div className="relative w-full max-w-[980px] mx-auto">
      <div className="h-9 flex items-end pointer-events-none">
        <AnimatePresence>
          {fxPalette && activeAlert && (
            <ScoreboardEventRibbon
              key={`vt-ribbon-${activeAlert.eventId}`}
              eventId={activeAlert.eventId}
              eventType={activeAlert.type}
              themePrimary={theme.primaryAccent}
            />
          )}
        </AnimatePresence>
      </div>

      <motion.div
        data-testid="graphic-vertical-scoreboard"
        data-theme={theme.id}
        data-fx={fxPalette && activeAlert ? activeAlert.type : undefined}
        initial={{ opacity: 0, y: 28 }}
        animate={{
          opacity: 1,
          y: 0,
          scale: fxPalette ? [1, 1.018, 1] : 1,
        }}
        exit={{ opacity: 0, y: 22 }}
        transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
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

        <BroadcastAccentSweep gradient={fxPalette ? fxPalette.gradient : theme.accentLineStyle} heightClass="h-[6px]" />

      {/* Header Row */}
      <div className={`px-6 py-3 ${theme.headerBarClass} flex items-center justify-between gap-3`}>
        <span
          style={{ color: theme.primaryAccent }}
          className="font-display text-lg font-extrabold tracking-wide uppercase truncate"
        >
          {tournament?.shortCode ?? 'VCL'} · INNINGS {scoreState.inningsNumber}
        </span>
        <span
          style={{ color: theme.secondaryAccent }}
          className="font-mono-tabular text-sm font-bold uppercase tracking-wider shrink-0"
        >
          {match.ballType} · {totalOvers} OV
        </span>
      </div>

      {/* Hero Score Banner */}
      <div className={`${theme.scoreBlockClass} px-6 py-4 flex items-center justify-between gap-4`}>
        <div className="flex items-center gap-4 min-w-0">
          <HdTeamEmblem team={battingTeam} fallbackCode="BAT" size="lg" />
          <div className="min-w-0">
            <p className={`text-sm font-bold uppercase tracking-wide truncate ${theme.scoreTextClass} opacity-85`}>
              {battingTeam?.name ?? 'Batting'} v {bowlingTeam?.shortCode ?? 'BOWL'}
            </p>
            <div className="flex items-baseline gap-3 mt-0.5">
              <motion.span
                key={`vt-score-pop-${scoreState.runs}-${scoreState.wickets}-${fxPalette && activeAlert ? activeAlert.eventId : 'idle'}`}
                initial={fxPalette ? { scale: 1.07, opacity: 0.9 } : { scale: 1.03, opacity: 0.85 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                className={`font-display text-[62px] font-extrabold leading-[0.9] tracking-tight tabular-nums origin-left will-change-transform ${theme.scoreTextClass}`}
              >
                <AnimatedScoreTicker value={scoreState.runs} />
                <span className="opacity-70">/</span>
                <AnimatedScoreTicker value={scoreState.wickets} />
              </motion.span>
              <span className={`font-mono-tabular text-2xl font-bold ${theme.scoreTextClass} opacity-90`}>
                {scoreState.oversDisplay}/{totalOvers}
              </span>
            </div>
          </div>
        </div>

        {showRunRate && (
          <div className={`text-right font-mono-tabular text-sm space-y-1 shrink-0 ${theme.scoreTextClass}`}>
            <p className="font-bold opacity-90">
              CRR <strong className="text-lg ml-1">{scoreState.currentRunRate.toFixed(2)}</strong>
            </p>
            {scoreState.requiredRunRate !== undefined && (
              <p className="font-bold opacity-90">
                RRR <strong className="text-lg ml-1">{scoreState.requiredRunRate.toFixed(2)}</strong>
              </p>
            )}
          </div>
        )}
      </div>

      <div className="px-6 py-4 space-y-3.5">
        {target !== undefined && runsNeeded !== undefined && (
          <div
            className={`px-4 py-2.5 rounded-xl ${theme.targetStripClass} font-mono-tabular text-base font-extrabold flex items-center justify-between`}
          >
            <span>TARGET {target}</span>
            <span>
              NEED {runsNeeded} OFF {ballsRemaining} BALLS
            </span>
          </div>
        )}

        {/* Batters & Bowler */}
        <div className="grid grid-cols-2 gap-4 text-base font-mono-tabular">
          <div className="space-y-2">
            {striker.name && (
              <div className="flex items-center justify-between gap-2">
                <span className={`font-sans font-extrabold truncate flex items-center gap-1.5 ${theme.titleTextClass}`}>
                  <span style={{ color: theme.secondaryAccent }} className="text-xs leading-none">
                    ▶
                  </span>
                  <span className="truncate">{striker.name}</span>
                </span>
                <span className={`font-extrabold shrink-0 ${theme.titleTextClass}`}>
                  {striker.runs}({striker.balls})
                </span>
              </div>
            )}
            {nonStriker?.name && (
              <div className={`flex items-center justify-between gap-2 ${theme.mutedTextClass}`}>
                <span className="font-sans font-semibold truncate pl-4">{nonStriker.name}</span>
                <span className="font-bold shrink-0">
                  {nonStriker.runs}({nonStriker.balls})
                </span>
              </div>
            )}
          </div>

          <div className={`border-l ${theme.dividerClass} pl-4 flex flex-col justify-center`}>
            {bowler.name && (
              <div className="flex items-center gap-3">
                <HdTeamEmblem team={bowlingTeam} fallbackCode="BWL" size="sm" />
                <div className="min-w-0">
                  <p className={`font-sans text-lg font-extrabold truncate leading-tight ${theme.titleTextClass}`}>
                    {bowler.name}
                  </p>
                  <p style={{ color: theme.primaryAccent }} className="font-extrabold text-base">
                    {bowler.wickets}-{bowler.runsConceded} ({bowler.overs})
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* This Over */}
        {showRecentBalls && (
          <div
            className={`pt-3 border-t ${theme.dividerClass} flex items-center justify-between gap-3`}
          >
            <span className={`text-xs font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}>
              {currentOverBalls.length === 0 ? 'NEW OVER' : 'THIS OVER'}
            </span>
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {visibleOverBalls.map((ball, i) => {
                const isLatestFxBall = Boolean(fxPalette && i === visibleOverBalls.length - 1);
                return (
                  <motion.span
                    key={`${ball}-${i}-${scoreState.legalBalls}`}
                    initial={false}
                    animate={isLatestFxBall ? { scale: [1, 1.24, 1.08, 1] } : { scale: 1 }}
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
                  key={`vt-slot-${idx}`}
                  className={`w-9 h-9 rounded-full border-2 border-dashed flex items-center justify-center text-xs font-bold opacity-35 ${
                    theme.isLight ? 'border-slate-500 text-slate-600' : 'border-white/40 text-white/60'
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
      </motion.div>
    </div>
  );
};
