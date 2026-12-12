import React from 'react';
import { motion } from 'motion/react';
import { Coins } from 'lucide-react';
import { TeamCrest } from '../VclLogo';
import { OverlayRenderData } from './overlayUtils';

export const TossResultGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teamA, teamB } = data;
  const tossWinner =
    (match.tossWinnerTeamId === teamA?.id ? teamA : undefined) ??
    (match.tossWinnerTeamId === teamB?.id ? teamB : undefined) ??
    teamA;

  return (
    <motion.div
      data-testid="graphic-toss-result"
      initial={{ opacity: 0, y: 28, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[920px] mx-auto rounded-3xl bg-[#071426]/95 border-2 border-[#FF8A24]/60 shadow-[0_28px_72px_rgba(0,0,0,0.72)] overflow-hidden"
    >
      <div className="px-7 py-3.5 bg-[#0D213B] border-b border-white/10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-[#FF8A24]">
          <Coins className="w-4 h-4" />
          <span className="font-display text-sm font-bold tracking-wider uppercase">
            OFFICIAL TOSS RESULT
          </span>
        </div>
        <span className="text-xs font-semibold text-[#00D9FF]">
          {tournament?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="p-8 flex flex-col sm:flex-row items-center gap-6">
        {tossWinner && (
          <TeamCrest
            shortCode={tossWinner.shortCode}
            primaryColor={tossWinner.primaryColor}
            secondaryColor={tossWinner.secondaryColor}
            logoUrl={tossWinner.logoUrl}
            size="lg"
          />
        )}
        <div className="flex-1 text-center sm:text-left space-y-2">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
            {match.tossSummary || `${tossWinner?.name ?? 'Home Team'} won the toss`}
          </h2>
          <p className="text-sm text-slate-300">
            {teamA?.name ?? 'Team A'} vs {teamB?.name ?? 'Team B'} · {match.venue} · {match.overs}{' '}
            Overs ({match.ballType})
          </p>
        </div>

        {match.tossDecision && (
          <div className="px-5 py-3 rounded-2xl bg-[#FF8A24] text-[#071426] text-center shrink-0">
            <p className="text-[11px] font-bold uppercase tracking-wider">ELECTED TO</p>
            <p className="font-display text-2xl font-black">{match.tossDecision}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};
