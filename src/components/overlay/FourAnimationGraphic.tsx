import React from 'react';
import { motion } from 'motion/react';
import { TeamCrest } from '../VclLogo';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';

export const FourAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, scoreState, match } = data;
  const { striker } = extractDisplayBatters(scoreState, match);

  return (
    <motion.div
      data-testid="graphic-four-animation"
      initial={{ opacity: 0, scale: 0.82, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: -18 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="px-10 py-6 rounded-3xl bg-[#071426]/95 border-2 border-[#00D9FF] shadow-[0_24px_70px_rgba(0,217,255,0.28)] flex items-center gap-7"
    >
      <motion.div
        initial={{ scale: 0.7, rotate: -6 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
        className="w-24 h-24 rounded-2xl bg-[#00D9FF] text-[#071426] flex items-center justify-center font-display text-6xl font-black shrink-0"
      >
        4
      </motion.div>

      <div className="space-y-1.5">
        <div className="flex items-center gap-3">
          {battingTeam && (
            <TeamCrest
              shortCode={battingTeam.shortCode}
              primaryColor={battingTeam.primaryColor}
              secondaryColor={battingTeam.secondaryColor}
              logoUrl={battingTeam.logoUrl}
              size="sm"
            />
          )}
          <span className="font-display text-sm font-bold tracking-widest uppercase text-[#00D9FF]">
            CRACKING BOUNDARY · {battingTeam?.name ?? match.matchNumber}
          </span>
        </div>
        <h2 className="font-display text-4xl font-bold text-white tracking-tight">FOUR RUNS!</h2>
        <p className="font-mono-tabular text-base text-slate-200">
          {striker.name} · {striker.runs}* ({striker.balls}) · {striker.fours} fours
        </p>
      </div>
    </motion.div>
  );
};
