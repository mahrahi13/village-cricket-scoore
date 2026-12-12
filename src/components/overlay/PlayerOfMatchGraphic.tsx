import React from 'react';
import { motion } from 'motion/react';
import { Award } from 'lucide-react';
import { TeamCrest } from '../VclLogo';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';

export const PlayerOfMatchGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teams, players, scoreState } = data;
  const { striker } = extractDisplayBatters(scoreState, match);
  const potmName = match.playerOfMatch?.trim() || striker.name || 'To Be Announced';

  const matchedPlayer = players.find(
    (p) => p.name.toLowerCase() === potmName.toLowerCase()
  );
  const playerTeam = matchedPlayer
    ? teams.find((t) => t.id === matchedPlayer.teamId)
    : teams.find((t) => t.id === (scoreState.battingTeamId ?? match.teamAId));

  return (
    <motion.div
      data-testid="graphic-potm"
      initial={{ opacity: 0, scale: 0.93, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 18 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[880px] mx-auto rounded-3xl bg-[#071426]/95 border-2 border-[#00D9FF] shadow-[0_28px_80px_rgba(0,217,255,0.22)] overflow-hidden"
    >
      <div className="px-7 py-3.5 bg-[#0D213B] border-b border-white/10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-[#00D9FF]">
          <Award className="w-5 h-5" />
          <span className="font-display text-base font-bold tracking-wider uppercase">
            PLAYER OF THE MATCH
          </span>
        </div>
        <span className="text-xs font-semibold text-slate-300">
          {tournament?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="p-8 flex flex-col sm:flex-row items-center gap-7">
        {matchedPlayer?.photoUrl ? (
          <img
            src={matchedPlayer.photoUrl}
            alt={potmName}
            className="w-28 h-28 rounded-2xl object-cover border-2 border-[#FF8A24] shrink-0"
          />
        ) : (
          <div className="w-28 h-28 rounded-2xl bg-[#10233D] border-2 border-[#FF8A24]/60 flex items-center justify-center shrink-0">
            {playerTeam ? (
              <TeamCrest
                shortCode={playerTeam.shortCode}
                primaryColor={playerTeam.primaryColor}
                secondaryColor={playerTeam.secondaryColor}
                logoUrl={playerTeam.logoUrl}
                size="lg"
              />
            ) : (
              <Award className="w-12 h-12 text-[#FF8A24]" />
            )}
          </div>
        )}

        <div className="flex-1 text-center sm:text-left space-y-2">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 text-xs font-semibold text-[#FF8A24] uppercase tracking-wider">
            <span>{playerTeam?.name ?? match.matchNumber}</span>
            {matchedPlayer && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  #{matchedPlayer.jerseyNumber} {matchedPlayer.role}
                </span>
              </>
            )}
          </div>
          <h2 className="font-display text-4xl font-bold text-white leading-tight">{potmName}</h2>
          <p className="font-mono-tabular text-sm text-slate-300">
            {matchedPlayer
              ? `Career: ${matchedPlayer.matches} Matches · ${matchedPlayer.runs} Runs · ${matchedPlayer.wickets} Wickets`
              : `${match.resultSummary || match.matchNumber} · ${match.venue}`}
          </p>
        </div>
      </div>
    </motion.div>
  );
};
