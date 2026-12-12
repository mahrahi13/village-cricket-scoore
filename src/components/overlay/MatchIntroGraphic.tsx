import React from 'react';
import { motion } from 'motion/react';
import { Calendar, MapPin } from 'lucide-react';
import { TeamCrest } from '../VclLogo';
import { OverlayRenderData } from './overlayUtils';

export const MatchIntroGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teamA, teamB } = data;

  return (
    <motion.div
      data-testid="graphic-match-intro"
      initial={{ opacity: 0, scale: 0.94, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 18 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[1040px] mx-auto rounded-3xl bg-[#071426]/95 border-2 border-[#00D9FF]/50 shadow-[0_30px_80px_rgba(0,0,0,0.75)] overflow-hidden"
    >
      <div className="px-8 py-4 bg-[#0D213B] border-b border-white/10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {tournament?.logoUrl && (
            <img
              src={tournament.logoUrl}
              alt={tournament.name}
              className="w-8 h-8 rounded object-cover border border-white/20"
            />
          )}
          <span className="font-display text-lg font-bold tracking-wide text-[#00D9FF] uppercase">
            {tournament?.name ?? 'VILLAGE CRICKET LIVE'}
          </span>
        </div>
        <span className="font-mono-tabular text-sm font-bold text-[#FF8A24] uppercase tracking-wider">
          MATCH INTRODUCTION · {match.matchNumber}
        </span>
      </div>

      <div className="p-8 sm:p-10 space-y-8">
        <div className="grid grid-cols-11 items-center gap-4">
          {/* Team A */}
          <div className="col-span-5 flex flex-col items-center text-center gap-3 p-5 rounded-2xl bg-[#10233D]/80 border border-white/10">
            {teamA && (
              <TeamCrest
                shortCode={teamA.shortCode}
                primaryColor={teamA.primaryColor}
                secondaryColor={teamA.secondaryColor}
                logoUrl={teamA.logoUrl}
                size="lg"
              />
            )}
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {teamA?.name ?? 'Team A'}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Captain: {teamA?.captainName ?? 'TBA'} · {teamA?.district ?? ''}
              </p>
            </div>
          </div>

          {/* VS */}
          <div className="col-span-1 flex items-center justify-center">
            <span className="font-display text-3xl font-black text-[#FF8A24] tracking-wider">
              VS
            </span>
          </div>

          {/* Team B */}
          <div className="col-span-5 flex flex-col items-center text-center gap-3 p-5 rounded-2xl bg-[#10233D]/80 border border-white/10">
            {teamB && (
              <TeamCrest
                shortCode={teamB.shortCode}
                primaryColor={teamB.primaryColor}
                secondaryColor={teamB.secondaryColor}
                logoUrl={teamB.logoUrl}
                size="lg"
              />
            )}
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {teamB?.name ?? 'Team B'}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Captain: {teamB?.captainName ?? 'TBA'} · {teamB?.district ?? ''}
              </p>
            </div>
          </div>
        </div>

        {/* Venue & Format Footer */}
        <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-200">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#00D9FF]" />
            <span>{match.venue}</span>
          </div>
          <div className="flex items-center gap-2 font-mono-tabular text-[#00D9FF] font-semibold">
            <span>{match.format}</span>
            <span aria-hidden="true">·</span>
            <span>{match.overs} Overs</span>
            <span aria-hidden="true">·</span>
            <span>{match.ballType}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Calendar className="w-4 h-4 text-[#FF8A24]" />
            <span>{match.scheduledAt}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
