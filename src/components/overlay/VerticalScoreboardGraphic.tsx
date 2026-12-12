import React from 'react';
import { motion } from 'motion/react';
import { TeamCrest } from '../VclLogo';
import {
  OverlayRenderData,
  computeRemainingRunsAndBalls,
  extractDisplayBatters,
  extractDisplayBowler,
  getBallBadgeTone,
} from './overlayUtils';

export const VerticalScoreboardGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, battingTeam, bowlingTeam, scoreState } = data;
  const { totalOvers, target, runsNeeded, ballsRemaining } = computeRemainingRunsAndBalls(
    scoreState,
    match
  );
  const { striker, nonStriker } = extractDisplayBatters(scoreState, match);
  const bowler = extractDisplayBowler(scoreState, match);
  const lastSix = scoreState.recentBalls.slice(-6);

  return (
    <motion.div
      data-testid="graphic-vertical-scoreboard"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[920px] mx-auto rounded-2xl bg-[#071426]/95 border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.7)] overflow-hidden"
    >
      {/* Header Row */}
      <div className="px-5 py-3 bg-[#0D213B] border-b border-white/10 flex items-center justify-between gap-3">
        <span className="font-display text-sm font-bold text-[#00D9FF] truncate">
          {tournament?.shortCode ?? 'VCL'} · INN {scoreState.inningsNumber}
        </span>
        <span className="font-mono-tabular text-xs font-semibold text-[#FF8A24]">
          {match.ballType} · {totalOvers} OV
        </span>
      </div>

      {/* Main Score Row */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {battingTeam && (
              <TeamCrest
                shortCode={battingTeam.shortCode}
                primaryColor={battingTeam.primaryColor}
                secondaryColor={battingTeam.secondaryColor}
                logoUrl={battingTeam.logoUrl}
                size="lg"
              />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-300 truncate">
                {battingTeam?.name ?? 'Batting'} vs {bowlingTeam?.shortCode ?? 'BOWL'}
              </p>
              <div className="flex items-baseline gap-2.5 mt-0.5">
                <span className="font-mono-tabular text-4xl font-bold text-white leading-none">
                  {scoreState.runs}/{scoreState.wickets}
                </span>
                <span className="font-mono-tabular text-lg font-semibold text-[#00D9FF]">
                  {scoreState.oversDisplay}/{totalOvers}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right font-mono-tabular text-xs space-y-0.5 shrink-0">
            <p className="text-slate-200">
              CRR <strong className="text-[#00D9FF]">{scoreState.currentRunRate.toFixed(2)}</strong>
            </p>
            {scoreState.requiredRunRate !== undefined && (
              <p className="text-slate-200">
                RRR <strong className="text-[#FF8A24]">{scoreState.requiredRunRate.toFixed(2)}</strong>
              </p>
            )}
          </div>
        </div>

        {/* Target / Need Strip */}
        {target !== undefined && runsNeeded !== undefined && (
          <div className="px-3.5 py-2 rounded-xl bg-[#0D213B] border border-[#FF8A24]/35 font-mono-tabular text-xs font-bold text-[#FF8A24] flex items-center justify-between">
            <span>TARGET {target}</span>
            <span>
              NEED {runsNeeded} FROM {ballsRemaining} BALLS
            </span>
          </div>
        )}

        {/* Batters & Bowler */}
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs font-mono-tabular">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-sans font-bold text-white truncate">
                <span className="text-[#FF8A24] mr-1">*</span>
                {striker.name}
              </span>
              <span className="text-white font-bold shrink-0">
                {striker.runs}({striker.balls})
              </span>
            </div>
            {nonStriker && (
              <div className="flex items-center justify-between gap-2 text-slate-300">
                <span className="font-sans truncate pl-2.5">{nonStriker.name}</span>
                <span className="shrink-0">
                  {nonStriker.runs}({nonStriker.balls})
                </span>
              </div>
            )}
          </div>

          <div className="border-l border-white/10 pl-3 flex flex-col justify-center">
            <div className="flex items-center gap-2">
              {bowlingTeam && (
                <TeamCrest
                  shortCode={bowlingTeam.shortCode}
                  primaryColor={bowlingTeam.primaryColor}
                  secondaryColor={bowlingTeam.secondaryColor}
                  logoUrl={bowlingTeam.logoUrl}
                  size="sm"
                />
              )}
              <div className="min-w-0">
                <p className="font-sans font-semibold text-white truncate">{bowler.name}</p>
                <p className="text-[#00D9FF] font-bold">
                  {bowler.wickets}-{bowler.runsConceded} ({bowler.overs})
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Last 6 Balls */}
        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-wider text-slate-400">Last 6</span>
          <div className="flex items-center gap-1.5">
            {lastSix.length === 0 ? (
              <span className="text-xs text-slate-400 font-mono-tabular">First ball ready</span>
            ) : (
              lastSix.map((ball, i) => (
                <span
                  key={`${ball}-${i}`}
                  className={`min-w-7 h-7 px-1.5 rounded flex items-center justify-center font-mono-tabular text-xs font-bold border ${getBallBadgeTone(
                    ball
                  )}`}
                >
                  {ball}
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
