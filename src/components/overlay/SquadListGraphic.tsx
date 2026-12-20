import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem } from './HdOverlayPrimitives';

export const SquadListGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teams, teamA, teamB, battingTeam, players, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);

  const selectedTeam =
    (settings.spotlightTeamId ? teams.find((t) => t.id === settings.spotlightTeamId) : undefined) ??
    battingTeam ??
    teamA ??
    teamB;

  const isTeamA = selectedTeam?.id === match.teamAId;
  const preferredXI = isTeamA ? match.teamAPlayingXI : match.teamBPlayingXI;
  const allTeamPlayers = players.filter((p) => p.teamId === selectedTeam?.id);

  const orderedSquad = (() => {
    if (!preferredXI || preferredXI.length === 0) return allTeamPlayers.slice(0, 11);
    const byId = new Map(allTeamPlayers.map((p) => [p.id, p]));
    const picked = preferredXI.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
    return picked.length > 0 ? picked : allTeamPlayers.slice(0, 11);
  })();

  return (
    <motion.div
      data-testid="graphic-squad-list"
      data-theme={theme.id}
      initial={{ opacity: 0, y: 34, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.95 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: '0 28px 82px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.34)',
      }}
      className={`relative w-full max-w-[1220px] mx-auto ${theme.shapeClass} ${theme.shellClass} backdrop-blur-md overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      <div className={`px-9 py-5 ${theme.headerBarClass} flex items-center justify-between gap-6`}>
        <div className="flex items-center gap-4 min-w-0">
          <HdTeamEmblem team={selectedTeam} fallbackCode="XI" size="md" />
          <div className="min-w-0">
            <p
              style={{ color: theme.primaryAccent }}
              className="font-display text-sm font-extrabold tracking-[0.2em] uppercase"
            >
              PLAYING XI · {tournament?.name ?? match.matchNumber}
            </p>
            <h2 className="font-display text-4xl font-extrabold text-white truncate leading-tight">
              {selectedTeam?.name ?? 'TEAM SQUAD'}
            </h2>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="font-mono-tabular text-sm font-bold text-slate-300 uppercase">
            {orderedSquad.length} PLAYERS
          </p>
          {selectedTeam?.captainName && (
            <p style={{ color: theme.secondaryAccent }} className="text-xs font-bold uppercase mt-0.5">
              CAPTAIN: {selectedTeam.captainName}
            </p>
          )}
        </div>
      </div>

      <div className="p-8">
        {orderedSquad.length === 0 ? (
          <p className={`text-center font-mono-tabular text-lg py-6 ${theme.mutedTextClass}`}>
            No squad players registered for this team yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3.5">
            {orderedSquad.map((player, index) => {
              const isCaptain =
                selectedTeam?.captainName &&
                player.name.toLowerCase() === selectedTeam.captainName.toLowerCase();
              const isWk = player.role === 'Wicketkeeper';
              return (
                <motion.div
                  key={player.id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: index * 0.03 }}
                  className={`px-4 py-3 rounded-xl ${theme.insetPanelClass} flex items-center justify-between gap-3`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      style={{
                        background: `${theme.primaryAccent}22`,
                        color: theme.primaryAccent,
                        borderColor: `${theme.primaryAccent}55`,
                      }}
                      className="w-8 h-8 rounded-lg border flex items-center justify-center font-mono-tabular text-sm font-extrabold shrink-0"
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className={`font-sans text-xl font-extrabold truncate leading-tight ${theme.titleTextClass}`}>
                        {player.name}
                        {isCaptain && (
                          <span
                            style={{ color: theme.secondaryAccent }}
                            className="ml-2 text-xs font-extrabold uppercase"
                          >
                            (C)
                          </span>
                        )}
                        {isWk && (
                          <span
                            style={{ color: theme.primaryAccent }}
                            className="ml-1.5 text-xs font-extrabold uppercase"
                          >
                            (WK)
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider shrink-0 ${
                      theme.isLight ? 'bg-slate-200 text-slate-700' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {player.role}
                  </span>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
};
