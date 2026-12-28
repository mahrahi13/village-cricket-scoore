import React from 'react';
import { motion } from 'motion/react';
import {
  OverlayRenderData,
  computeRemainingRunsAndBalls,
  extractCompletedOverSummary,
  extractDisplayBowler,
} from './overlayUtils';
import { getThemedBallBadgeTone, resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem } from './HdOverlayPrimitives';

export const OverCompleteGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, battingTeam, bowlingTeam, scoreState, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const { totalOvers, target, runsNeeded, ballsRemaining } = computeRemainingRunsAndBalls(
    scoreState,
    match
  );
  const bowler = extractDisplayBowler(scoreState, match);
  const completedOver = extractCompletedOverSummary(scoreState, match);
  const overBalls = completedOver.balls;

  return (
    <motion.div
      data-testid="graphic-over-complete"
      data-theme={theme.id}
      initial={{ opacity: 0, y: 30, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full max-w-[1140px] mx-auto ${theme.shapeClass} ${theme.shellClass} overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      <div
        className={`px-9 py-4 ${theme.headerBarClass} flex items-center justify-between gap-4`}
      >
        <span
          style={{ color: theme.primaryAccent }}
          className="font-display text-xl font-extrabold tracking-wider uppercase"
        >
          END OF OVER · {scoreState.oversDisplay} / {totalOvers} OVERS
        </span>
        <span className="text-sm font-bold text-slate-200 uppercase tracking-wider">
          {tournament?.shortCode ?? 'VCL'} · INNINGS {scoreState.inningsNumber}
        </span>
      </div>

      <div className="p-9 grid grid-cols-12 gap-8 items-center">
        <div className="col-span-6 flex items-center gap-5">
          <HdTeamEmblem team={battingTeam} fallbackCode="BAT" size="xl" />
          <div>
            <p
              style={{ color: theme.secondaryAccent }}
              className="text-sm font-extrabold uppercase tracking-widest"
            >
              {battingTeam?.name ?? 'Batting'}
            </p>
            <p
              className={`font-display text-[62px] font-extrabold leading-none mt-1 tabular-nums ${theme.titleTextClass}`}
            >
              {scoreState.runs}/{scoreState.wickets}{' '}
              <span
                style={{ color: theme.primaryAccent }}
                className="font-mono-tabular text-2xl font-bold"
              >
                ({scoreState.oversDisplay})
              </span>
            </p>
            <p className={`font-mono-tabular text-base font-bold mt-2 ${theme.mutedTextClass}`}>
              CRR {scoreState.currentRunRate.toFixed(2)}
              {target !== undefined && runsNeeded !== undefined
                ? ` · Target ${target} · Need ${runsNeeded} off ${ballsRemaining}b`
                : ''}
            </p>
          </div>
        </div>

        <div className={`col-span-6 space-y-4 border-l ${theme.dividerClass} pl-8`}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <HdTeamEmblem team={bowlingTeam} fallbackCode="BWL" size="md" />
              {completedOver.bowlerName && (
                <div className="min-w-0">
                  <p className={`text-[11px] font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}>
                    OVER BOWLED BY
                  </p>
                  <span className={`text-2xl font-extrabold truncate block ${theme.titleTextClass}`}>
                    {completedOver.bowlerName}
                  </span>
                </div>
              )}
            </div>
            <div className="text-right shrink-0">
              {completedOver.bowlerName && (
                <span
                  style={{ color: theme.primaryAccent }}
                  className="font-mono-tabular text-xl font-extrabold block"
                >
                  {bowler.wickets}-{bowler.runsConceded} ({bowler.overs})
                </span>
              )}
              {completedOver.runs !== undefined && (
                <span className={`font-mono-tabular text-xs font-bold ${theme.mutedTextClass}`}>
                  This Over: {completedOver.runs}R · {completedOver.wickets ?? 0}W
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {overBalls.map((ball, idx) => (
              <motion.span
                key={`${ball}-${idx}`}
                initial={{ scale: 0.65, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.22, delay: idx * 0.045 }}
                className={`min-w-12 h-12 px-2.5 rounded-full flex items-center justify-center font-mono-tabular text-base font-extrabold border-2 ${getThemedBallBadgeTone(
                  ball,
                  theme
                )}`}
              >
                {ball}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
