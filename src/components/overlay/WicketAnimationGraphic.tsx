import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBowler } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { HdTeamEmblem, StingerSweepOverlay } from './HdOverlayPrimitives';

export const WicketAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, bowlingTeam, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const bowler = extractDisplayBowler(scoreState, match);

  return (
    <motion.div
      data-testid="graphic-wicket-animation"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.8, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: -24 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow:
          '0 30px 90px rgba(0,0,0,0.82), 0 0 0 1.5px rgba(248,113,113,0.72), inset 0 1px 0 rgba(255,255,255,0.42)',
        background: theme.isLight
          ? 'linear-gradient(135deg, rgba(255,241,242,0.97) 0%, rgba(254,205,211,0.95) 100%)'
          : 'linear-gradient(135deg, rgba(52,6,14,0.96) 0%, rgba(20,5,10,0.97) 60%, rgba(220,38,38,0.42) 100%)',
      }}
      className="relative overflow-hidden px-12 py-9 rounded-[30px] backdrop-blur-md flex items-center gap-10 min-w-[800px]"
    >
      {/* Top glossy glass bevel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 opacity-30"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.05) 55%, rgba(255,255,255,0) 100%)',
        }}
      />

      {/* Crimson specular sweep */}
      <StingerSweepOverlay color="#EF4444" />

      {/* Crimson impact shockwave */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.35, opacity: 0.85 }}
        animate={{ scale: 2.5, opacity: 0 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-4 border-[#EF4444] will-change-transform"
      />

      {/* Glossy 3D OUT Emblem Tile */}
      <div className="relative z-10 shrink-0">
        <motion.div
          initial={{ scale: 0.55 }}
          animate={{ scale: [0.55, 1.14, 0.97, 1] }}
          transition={{ duration: 0.46, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: 'linear-gradient(145deg, #FB7185 0%, #DC2626 55%, #7F1D1D 100%)',
            boxShadow:
              '0 16px 40px rgba(220,38,38,0.62), inset 0 2px 1px rgba(255,255,255,0.68), inset 0 -4px 8px rgba(0,0,0,0.38)',
          }}
          className="relative w-36 h-36 rounded-[24px] text-white flex items-center justify-center font-display text-[64px] font-extrabold leading-none border border-red-200/70 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-white/45 to-transparent"
          />
          <span className="relative z-10 tracking-tight drop-shadow-sm">OUT</span>
        </motion.div>
      </div>

      {/* Broadcast Info Stack */}
      <div className="relative z-10 space-y-2.5 flex-1">
        <div className="flex items-center gap-3.5">
          <HdTeamEmblem team={bowlingTeam} fallbackCode="BWL" size="md" />
          <div
            className={`px-3.5 py-1 rounded-full border font-display text-base font-extrabold tracking-[0.18em] uppercase ${
              theme.isLight
                ? 'bg-rose-100 border-rose-300 text-[#9F1239]'
                : 'bg-red-500/25 border-red-400/60 text-[#FCA5A5]'
            }`}
          >
            BREAKTHROUGH · {bowlingTeam?.name ?? 'BOWLING SIDE'}
          </div>
        </div>

        <motion.h2
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className={`font-display text-[72px] font-extrabold leading-[0.94] tracking-tight ${
            theme.isLight ? 'text-[#881337]' : 'text-white'
          }`}
        >
          WICKET FALLS!
        </motion.h2>

        <div className="flex items-center gap-4 pt-1 font-mono-tabular">
          <span
            className={`text-2xl font-extrabold ${
              theme.isLight ? 'text-[#881337]' : 'text-white'
            }`}
          >
            {battingTeam?.shortCode ?? 'BAT'} {scoreState.runs}/{scoreState.wickets} ({scoreState.oversDisplay})
          </span>
          {bowler.name && (
            <span
              className={`px-3 py-1 rounded-lg text-lg font-bold ${
                theme.isLight
                  ? 'bg-rose-200/80 text-[#9F1239]'
                  : 'bg-white/12 text-red-200'
              }`}
            >
              {bowler.name} {bowler.wickets}-{bowler.runsConceded}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};
