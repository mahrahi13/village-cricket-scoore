import React from 'react';
import { motion } from 'motion/react';
import { TeamCrest } from '../VclLogo';
import {
  OverlayRenderData,
  computeRemainingRunsAndBalls,
  extractDisplayBowler,
  getBallBadgeTone,
} from './overlayUtils';

export const OverCompleteGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, battingTeam, bowlingTeam, scoreState } = data;
  const { totalOvers, target, runsNeeded, ballsRemaining } = computeRemainingRunsAndBalls(
    scoreState,
    match
  );
  const bowler = extractDisplayBowler(scoreState, match);
  const lastSix = scoreState.recentBalls.slice(-6);

  return (
    <motion.div
      data-testid="graphic-over-complete"
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 18, scale: 0.96 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[940px] mx-auto rounded-3xl bg-[#071426]/95 border-2 border-[#00D9FF]/55 shadow-[0_28px_72px_rgba(0,0,0,0.75)] overflow-hidden"
    >
      <div className="px-7 py-3.5 bg-[#0D213B] border-b border-white/10 flex items-center justify-between gap-4">
        <span className="font-display text-base font-bold tracking-wider uppercase text-[#00D9FF]">
          END OF OVER · {scoreState.oversDisplay} / {totalOvers} OVERS
        </span>
        <span className="text-xs font-semibold text-slate-300">
          {tournament?.shortCode ?? 'VCL'} · INNINGS {scoreState.inningsNumber}
        </span>
      </div>

      <div className="p-7 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
        <div className="sm:col-span-6 flex items-center gap-4">
          {battingTeam && (
            <TeamCrest
              shortCode={battingTeam.shortCode}
              primaryColor={battingTeam.primaryColor}
              secondaryColor={battingTeam.secondaryColor}
              logoUrl={battingTeam.logoUrl}
              size="lg"
            />
          )}
          <div>
            <p className="text-xs font-semibold text-[#FF8A24] uppercase tracking-wider">
              {battingTeam?.name ?? 'Batting'}
            </p>
            <p className="font-mono-tabular text-4xl font-bold text-white mt-0.5">
              {scoreState.runs}/{scoreState.wickets}{' '}
              <span className="text-lg text-[#00D9FF] font-semibold">
                ({scoreState.oversDisplay})
              </span>
            </p>
            <p className="font-mono-tabular text-xs text-slate-300 mt-1">
              CRR {scoreState.currentRunRate.toFixed(2)}
              {target !== undefined && runsNeeded !== undefined
                ? ` · Target ${target} · Need ${runsNeeded} off ${ballsRemaining}b`
                : ''}
            </p>
          </div>
        </div>

        <div className="sm:col-span-6 space-y-3 sm:border-l sm:border-white/10 sm:pl-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {bowlingTeam && (
                <TeamCrest
                  shortCode={bowlingTeam.shortCode}
                  primaryColor={bowlingTeam.primaryColor}
                  secondaryColor={bowlingTeam.secondaryColor}
                  logoUrl={bowlingTeam.logoUrl}
                  size="sm"
                />
              )}
              <span className="text-sm font-bold text-white truncate">{bowler.name}</span>
            </div>
            <span className="font-mono-tabular text-sm font-bold text-[#00D9FF] shrink-0">
              {bowler.wickets}-{bowler.runsConceded} ({bowler.overs})
            </span>
          </div>

          <div className="flex items-center gap-2">
            {lastSix.map((ball, idx) => (
              <span
                key={`${ball}-${idx}`}
                className={`min-w-8 h-8 px-2 rounded-lg flex items-center justify-center font-mono-tabular text-xs font-bold border ${getBallBadgeTone(
                  ball
                )}`}
              >
                {ball}
              </span>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
