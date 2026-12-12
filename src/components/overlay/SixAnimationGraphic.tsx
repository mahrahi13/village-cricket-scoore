import React from 'react';
import { motion } from 'motion/react';
import { TeamCrest } from '../VclLogo';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';

export const SixAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, scoreState, match } = data;
  const { striker } = extractDisplayBatters(scoreState, match);

  return (
    <motion.div
      data-testid="graphic-six-animation"
      initial={{ opacity: 0, scale: 0.78, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: -20 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="px-10 py-6 rounded-3xl bg-[#071426]/95 border-2 border-[#FF8A24] shadow-[0_24px_75px_rgba(255,138,36,0.32)] flex items-center gap-7"
    >
      <motion.div
        initial={{ scale: 0.65, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 16 }}
        className="w-24 h-24 rounded-2xl bg-[#FF8A24] text-[#071426] flex items-center justify-center font-display text-6xl font-black shrink-0"
      >
        6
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
          <span className="font-display text-sm font-bold tracking-widest uppercase text-[#FF8A24]">
            INTO THE STANDS · {battingTeam?.name ?? match.matchNumber}
          </span>
        </div>
        <h2 className="font-display text-4xl font-bold text-white tracking-tight">MAXIMUM SIX!</h2>
        <p className="font-mono-tabular text-base text-slate-200">
          {striker.name} · {striker.runs}* ({striker.balls}) · {striker.sixes} sixes
        </p>
      </div>
    </motion.div>
  );
};
