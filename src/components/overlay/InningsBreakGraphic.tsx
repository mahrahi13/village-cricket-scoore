import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, computeRemainingRunsAndBalls } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem } from './HdOverlayPrimitives';

export const InningsBreakGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teamA, teamB, battingTeam, bowlingTeam, scoreState, inningsDocs, settings } =
    data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const firstInnings = inningsDocs.find((inn) => inn.inningsNumber === 1);
  const { totalOvers } = computeRemainingRunsAndBalls(scoreState, match);

  const inningsRuns = firstInnings?.runs ?? scoreState.runs;
  const inningsWickets = firstInnings?.wickets ?? scoreState.wickets;
  const inningsOvers = firstInnings?.oversDisplay ?? scoreState.oversDisplay;
  const computedTarget = scoreState.targetRuns ?? inningsRuns + 1;
  const firstBattingTeam =
    (firstInnings?.battingTeamId === teamA?.id ? teamA : teamB) ?? battingTeam ?? teamA;
  const chasingTeam = firstBattingTeam?.id === teamA?.id ? teamB : teamA ?? bowlingTeam;

  return (
    <motion.div
      data-testid="graphic-innings-break"
      data-theme={theme.id}
      initial={{ opacity: 0, y: 28, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full max-w-[1160px] mx-auto ${theme.shapeClass} ${theme.shellClass} overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      <div
        className={`px-9 py-4 ${theme.headerBarClass} flex items-center justify-between gap-4`}
      >
        <span
          style={{ color: theme.primaryAccent }}
          className="font-display text-xl font-extrabold tracking-wider uppercase"
        >
          INNINGS BREAK · MID-MATCH SUMMARY
        </span>
        <span className="text-sm font-bold text-slate-200 uppercase tracking-wider">
          {tournament?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="p-10 grid grid-cols-12 gap-8 items-center">
        <div className="col-span-7 flex items-center gap-6">
          <HdTeamEmblem team={firstBattingTeam} fallbackCode="INN1" size="xl" />
          <div>
            <p
              className={`text-sm font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}
            >
              {firstBattingTeam?.name ?? '1st Innings Batting'} INNINGS
            </p>
            <p
              className={`font-display text-[72px] font-extrabold leading-none mt-1 tabular-nums ${theme.titleTextClass}`}
            >
              {inningsRuns}/{inningsWickets}
              <span
                style={{ color: theme.primaryAccent }}
                className="font-mono-tabular text-3xl font-bold ml-3"
              >
                ({inningsOvers}/{totalOvers})
              </span>
            </p>
            <p className={`font-mono-tabular text-base font-bold mt-2 ${theme.mutedTextClass}`}>
              1st Innings CRR {scoreState.currentRunRate.toFixed(2)}
            </p>
          </div>
        </div>

        <div
          className={`col-span-5 p-7 rounded-2xl ${theme.insetPanelClass} text-center space-y-2`}
        >
          <p
            style={{ color: theme.secondaryAccent }}
            className="text-sm font-extrabold uppercase tracking-widest"
          >
            {chasingTeam?.name ?? 'Chasing Side'} NEED
          </p>
          <p
            className={`font-display text-[64px] font-extrabold leading-none tabular-nums ${theme.titleTextClass}`}
          >
            {computedTarget} RUNS
          </p>
          <p className={`font-mono-tabular text-base font-bold ${theme.mutedTextClass}`}>
            In {totalOvers} Overs · RRR {(computedTarget / Math.max(1, totalOvers)).toFixed(2)}
          </p>
        </div>
      </div>
    </motion.div>
  );
};
