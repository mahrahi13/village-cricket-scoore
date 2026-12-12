import React from 'react';
import { motion } from 'motion/react';
import { TeamCrest } from '../VclLogo';
import { OverlayRenderData, extractDisplayBowler } from './overlayUtils';

export const WicketAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, bowlingTeam, scoreState, match } = data;
  const bowler = extractDisplayBowler(scoreState, match);

  return (
    <motion.div
      data-testid="graphic-wicket-animation"
      initial={{ opacity: 0, scale: 0.84, y: 22 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: -16 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="px-10 py-6 rounded-3xl bg-red-950/95 border-2 border-red-400 shadow-[0_24px_75px_rgba(239,68,68,0.38)] flex items-center gap-7"
    >
      <motion.div
        initial={{ scale: 0.7 }}
        animate={{ scale: [0.7, 1.08, 1] }}
        transition={{ duration: 0.35 }}
        className="w-24 h-24 rounded-2xl bg-red-500 text-white flex items-center justify-center font-display text-5xl font-black shrink-0"
      >
        OUT
      </motion.div>

      <div className="space-y-1.5">
        <div className="flex items-center gap-3">
          {bowlingTeam && (
            <TeamCrest
              shortCode={bowlingTeam.shortCode}
              primaryColor={bowlingTeam.primaryColor}
              secondaryColor={bowlingTeam.secondaryColor}
              logoUrl={bowlingTeam.logoUrl}
              size="sm"
            />
          )}
          <span className="font-display text-sm font-bold tracking-widest uppercase text-red-200">
            BREAKTHROUGH · {bowlingTeam?.name ?? 'BOWLING SIDE'}
          </span>
        </div>
        <h2 className="font-display text-4xl font-bold text-white tracking-tight">WICKET FALLS!</h2>
        <p className="font-mono-tabular text-base text-red-100">
          {battingTeam?.shortCode ?? 'BAT'} {scoreState.runs}/{scoreState.wickets} ({scoreState.oversDisplay}) ·{' '}
          {bowler.name} {bowler.wickets}-{bowler.runsConceded}
        </p>
      </div>
    </motion.div>
  );
};
