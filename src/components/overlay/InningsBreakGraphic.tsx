import React from 'react';
import { motion } from 'motion/react';
import { TeamCrest } from '../VclLogo';
import { OverlayRenderData, computeRemainingRunsAndBalls } from './overlayUtils';

export const InningsBreakGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teamA, teamB, battingTeam, bowlingTeam, scoreState, inningsDocs } = data;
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
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[960px] mx-auto rounded-3xl bg-[#071426]/95 border-2 border-[#00D9FF]/60 shadow-[0_28px_72px_rgba(0,0,0,0.75)] overflow-hidden"
    >
      <div className="px-7 py-3.5 bg-[#0D213B] border-b border-white/10 flex items-center justify-between gap-4">
        <span className="font-display text-base font-bold tracking-wider uppercase text-[#00D9FF]">
          INNINGS BREAK · MID-MATCH SUMMARY
        </span>
        <span className="text-xs font-semibold text-slate-300">
          {tournament?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="p-8 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
        <div className="sm:col-span-7 flex items-center gap-4">
          {firstBattingTeam && (
            <TeamCrest
              shortCode={firstBattingTeam.shortCode}
              primaryColor={firstBattingTeam.primaryColor}
              secondaryColor={firstBattingTeam.secondaryColor}
              logoUrl={firstBattingTeam.logoUrl}
              size="lg"
            />
          )}
          <div>
            <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              {firstBattingTeam?.name ?? '1st Innings Batting'} INNINGS
            </p>
            <p className="font-mono-tabular text-5xl font-bold text-white mt-1">
              {inningsRuns}/{inningsWickets}
              <span className="text-xl text-[#00D9FF] ml-2">({inningsOvers}/{totalOvers})</span>
            </p>
            <p className="font-mono-tabular text-xs text-slate-300 mt-1">
              1st Innings CRR {scoreState.currentRunRate.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="sm:col-span-5 p-5 rounded-2xl bg-[#10233D] border border-[#FF8A24]/45 text-center space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF8A24]">
            {chasingTeam?.name ?? 'Chasing Side'} NEED
          </p>
          <p className="font-mono-tabular text-4xl font-black text-white">{computedTarget} RUNS</p>
          <p className="font-mono-tabular text-xs text-slate-300">
            In {totalOvers} Overs (RRR {(computedTarget / Math.max(1, totalOvers)).toFixed(2)})
          </p>
        </div>
      </div>
    </motion.div>
  );
};
