import React from 'react';
import { motion } from 'motion/react';
import { Coins } from 'lucide-react';
import { OverlayRenderData } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem } from './HdOverlayPrimitives';

export const TossResultGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teamA, teamB, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const tossWinner =
    (match.tossWinnerTeamId === teamA?.id ? teamA : undefined) ??
    (match.tossWinnerTeamId === teamB?.id ? teamB : undefined) ??
    teamA;

  return (
    <motion.div
      data-testid="graphic-toss-result"
      data-theme={theme.id}
      initial={{ opacity: 0, y: 28, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full max-w-[1120px] mx-auto ${theme.shapeClass} ${theme.shellClass} overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      <div
        className={`px-9 py-4 ${theme.headerBarClass} flex items-center justify-between gap-4`}
      >
        <div
          style={{ color: theme.secondaryAccent }}
          className="flex items-center gap-2.5"
        >
          <Coins className="w-5 h-5" />
          <span className="font-display text-xl font-extrabold tracking-wider uppercase">
            OFFICIAL TOSS RESULT
          </span>
        </div>
        <span
          style={{ color: theme.primaryAccent }}
          className="text-sm font-bold uppercase tracking-wider"
        >
          {tournament?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="p-10 flex items-center gap-8">
        <HdTeamEmblem team={tossWinner} fallbackCode="WIN" size="xl" />
        <div className="flex-1 space-y-2">
          <h2 className={`font-display text-5xl font-extrabold leading-tight ${theme.titleTextClass}`}>
            {match.tossSummary || `${tossWinner?.name ?? 'Home Team'} won the toss`}
          </h2>
          <p className={`text-lg font-medium ${theme.mutedTextClass}`}>
            {teamA?.name ?? 'Team A'} vs {teamB?.name ?? 'Team B'} · {match.venue} · {match.overs}{' '}
            Overs ({match.ballType})
          </p>
        </div>

        {match.tossDecision && (
          <div
            style={{ background: theme.secondaryAccent }}
            className="px-7 py-4 rounded-2xl text-[#051120] text-center shrink-0 shadow-xl"
          >
            <p className="text-xs font-extrabold uppercase tracking-widest">ELECTED TO</p>
            <p className="font-display text-4xl font-extrabold leading-none mt-1">
              {match.tossDecision}
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
};
