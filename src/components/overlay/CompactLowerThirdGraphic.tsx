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

export const CompactLowerThirdGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, battingTeam, bowlingTeam, scoreState } = data;
  const { totalOvers, target, runsNeeded, ballsRemaining } = computeRemainingRunsAndBalls(
    scoreState,
    match
  );
  const { striker, nonStriker } = extractDisplayBatters(scoreState, match);
  const bowler = extractDisplayBowler(scoreState, match);
  const lastSix = scoreState.recentBalls.slice(-6);

  return (
    <motion.div
      data-testid="graphic-lower-third"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[1640px] mx-auto rounded-xl bg-[#071426]/95 border border-white/20 shadow-[0_18px_42px_rgba(0,0,0,0.65)] px-6 py-3 flex items-center justify-between gap-6"
    >
      {/* Team Crest + Score */}
      <div className="flex items-center gap-3.5 shrink-0">
        {battingTeam && (
          <TeamCrest
            shortCode={battingTeam.shortCode}
            primaryColor={battingTeam.primaryColor}
            secondaryColor={battingTeam.secondaryColor}
            logoUrl={battingTeam.logoUrl}
            size="md"
          />
        )}
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-bold text-[#FF8A24]">{battingTeam?.shortCode ?? 'BAT'}</span>
            <span aria-hidden="true">vs</span>
            <span>{bowlingTeam?.shortCode ?? 'BOWL'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#00D9FF] font-semibold">INN {scoreState.inningsNumber}</span>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-tabular text-3xl font-bold text-white leading-none">
              {scoreState.runs}/{scoreState.wickets}
            </span>
            <span className="font-mono-tabular text-base font-semibold text-slate-200">
              ({scoreState.oversDisplay}/{totalOvers})
            </span>
          </div>
        </div>
      </div>

      {/* Concise Batters */}
      <div className="flex items-center gap-6 font-mono-tabular text-sm border-l border-white/10 pl-5">
        <div>
          <span className="font-sans font-bold text-white">
            <span className="text-[#FF8A24] mr-1">*</span>
            {striker.name}
          </span>{' '}
          <span className="text-[#00D9FF] font-bold">
            {striker.runs}({striker.balls})
          </span>
        </div>
        {nonStriker && (
          <div className="text-slate-300">
            <span className="font-sans">{nonStriker.name}</span>{' '}
            <span className="font-semibold text-white">
              {nonStriker.runs}({nonStriker.balls})
            </span>
          </div>
        )}
      </div>

      {/* Bowler + CRR/RRR/Target */}
      <div className="flex items-center gap-5 border-l border-white/10 pl-5 font-mono-tabular text-xs shrink-0">
        <div>
          <p className="font-sans font-semibold text-white">
            {bowler.name}{' '}
            <span className="font-mono-tabular text-[#00D9FF]">
              {bowler.wickets}-{bowler.runsConceded} ({bowler.overs})
            </span>
          </p>
          <p className="text-slate-300 mt-0.5">
            CRR <strong className="text-white">{scoreState.currentRunRate.toFixed(2)}</strong>
            {target !== undefined && runsNeeded !== undefined ? (
              <span className="text-[#FF8A24] ml-2">
                · Target {target} (Need {runsNeeded}/{ballsRemaining}b · RRR{' '}
                {scoreState.requiredRunRate?.toFixed(2) ?? '0.00'})
              </span>
            ) : null}
          </p>
        </div>

        {/* Last 6 Balls */}
        {lastSix.length > 0 && (
          <div className="flex items-center gap-1.5">
            {lastSix.map((ball, i) => (
              <span
                key={`${ball}-${i}`}
                className={`min-w-7 h-7 px-1.5 rounded flex items-center justify-center font-mono-tabular text-xs font-bold border ${getBallBadgeTone(
                  ball
                )}`}
              >
                {ball}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};
