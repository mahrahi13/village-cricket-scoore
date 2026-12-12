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

export const MainScoreboardGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teamA, teamB, battingTeam, bowlingTeam, scoreState } = data;
  const { totalOvers, target, runsNeeded, ballsRemaining } = computeRemainingRunsAndBalls(
    scoreState,
    match
  );
  const { striker, nonStriker } = extractDisplayBatters(scoreState, match);
  const bowler = extractDisplayBowler(scoreState, match);
  const lastSix = scoreState.recentBalls.slice(-6);

  return (
    <motion.div
      data-testid="graphic-main-scoreboard"
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[1780px] mx-auto rounded-2xl bg-[#071426]/95 border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
    >
      {/* Top Broadcast Strip: Match & Target Summary */}
      <div className="px-7 py-2.5 bg-[#0D213B] border-b border-white/10 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display text-sm font-bold tracking-wider uppercase text-[#00D9FF] truncate">
            {tournament?.name ?? 'VILLAGE CRICKET LIVE'}
          </span>
          <span className="text-white/30" aria-hidden="true">
            |
          </span>
          <span className="text-sm font-semibold text-slate-200 truncate">
            {teamA?.name ?? 'Team A'} vs {teamB?.name ?? 'Team B'}
          </span>
          <span className="text-white/30" aria-hidden="true">
            |
          </span>
          <span className="text-xs font-medium text-slate-300 uppercase tracking-wider">
            INNINGS {scoreState.inningsNumber} · {match.ballType}
          </span>
        </div>

        <div className="flex items-center gap-6 font-mono-tabular text-sm font-semibold shrink-0">
          {target !== undefined && runsNeeded !== undefined ? (
            <span className="text-[#FF8A24]">
              TARGET {target} · NEED {runsNeeded} OFF {ballsRemaining} BALLS
            </span>
          ) : (
            <span className="text-slate-300">
              PARTNERSHIP {scoreState.partnershipRuns ?? 0} ({scoreState.partnershipBalls ?? 0})
            </span>
          )}
        </div>
      </div>

      {/* Main Broadcast Row */}
      <div className="px-7 py-4 grid grid-cols-12 items-center gap-6">
        {/* Batting & Bowling Team + Main Score */}
        <div className="col-span-4 flex items-center gap-4 min-w-0 border-r border-white/10 pr-5">
          {battingTeam && (
            <TeamCrest
              shortCode={battingTeam.shortCode}
              primaryColor={battingTeam.primaryColor}
              secondaryColor={battingTeam.secondaryColor}
              logoUrl={battingTeam.logoUrl}
              size="lg"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-display text-xl font-bold text-white truncate">
                {battingTeam?.name ?? 'Batting'}
              </span>
              <span className="text-xs font-bold text-[#FF8A24] uppercase tracking-wider shrink-0">
                v {bowlingTeam?.shortCode ?? 'BOWL'}
              </span>
            </div>
            <div className="flex items-baseline gap-3 mt-0.5">
              <span className="font-mono-tabular text-5xl font-bold text-white leading-none tracking-tight">
                {scoreState.runs}/{scoreState.wickets}
              </span>
              <span className="font-mono-tabular text-xl font-semibold text-[#00D9FF]">
                {scoreState.oversDisplay}/{totalOvers} OV
              </span>
            </div>
          </div>
        </div>

        {/* Batters Box */}
        <div className="col-span-3 space-y-1.5 border-r border-white/10 pr-5 font-mono-tabular">
          <div className="flex items-center justify-between gap-3 text-base">
            <span className="font-sans font-bold text-white truncate flex items-center gap-1.5">
              <span className="text-[#FF8A24] font-mono-tabular">▶</span>
              <span className="truncate">{striker.name}</span>
            </span>
            <span className="font-bold text-white shrink-0">
              {striker.runs}
              <span className="text-slate-400 text-sm font-normal ml-1">({striker.balls})</span>
            </span>
          </div>
          {nonStriker && (
            <div className="flex items-center justify-between gap-3 text-base">
              <span className="font-sans font-medium text-slate-300 truncate pl-4">
                {nonStriker.name}
              </span>
              <span className="font-semibold text-slate-200 shrink-0">
                {nonStriker.runs}
                <span className="text-slate-400 text-sm font-normal ml-1">
                  ({nonStriker.balls})
                </span>
              </span>
            </div>
          )}
          <div className="flex items-center gap-4 pt-1 text-xs text-slate-300">
            <span>
              CRR <strong className="text-[#00D9FF]">{scoreState.currentRunRate.toFixed(2)}</strong>
            </span>
            {scoreState.requiredRunRate !== undefined && (
              <span>
                RRR{' '}
                <strong className="text-[#FF8A24]">
                  {scoreState.requiredRunRate.toFixed(2)}
                </strong>
              </span>
            )}
          </div>
        </div>

        {/* Bowler & Last 6 Balls */}
        <div className="col-span-5 flex items-center justify-between gap-5 pl-1">
          <div className="min-w-0 space-y-1">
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
                <p className="text-[11px] uppercase tracking-wider text-slate-400">BOWLER</p>
                <p className="font-sans text-base font-bold text-white truncate">{bowler.name}</p>
              </div>
            </div>
            <p className="font-mono-tabular text-sm font-semibold text-[#00D9FF]">
              {bowler.wickets}-{bowler.runsConceded}{' '}
              <span className="text-slate-300 font-normal">
                ({bowler.overs} ov · M {bowler.maidens} · Econ {bowler.economy})
              </span>
            </p>
          </div>

          <div className="shrink-0 space-y-1.5 text-right">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">THIS OVER / LAST 6</p>
            <div className="flex items-center justify-end gap-2">
              {lastSix.length === 0 ? (
                <span className="text-xs text-slate-400 font-mono-tabular">Play underway</span>
              ) : (
                lastSix.map((ball, i) => (
                  <span
                    key={`${ball}-${i}`}
                    className={`min-w-9 h-9 px-2 rounded-lg flex items-center justify-center font-mono-tabular text-sm font-bold border ${getBallBadgeTone(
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
      </div>
    </motion.div>
  );
};
