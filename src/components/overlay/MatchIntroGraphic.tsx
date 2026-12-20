import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, MapPin } from 'lucide-react';
import { OverlayRenderData } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem } from './HdOverlayPrimitives';

export const MatchIntroGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teamA, teamB, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [tournament?.logoUrl]);

  return (
    <motion.div
      data-testid="graphic-match-intro"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.94, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 18 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full max-w-[1220px] mx-auto ${theme.shapeClass} ${theme.shellClass} overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      <div
        className={`px-9 py-4 ${theme.headerBarClass} flex items-center justify-between gap-4`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          {tournament?.logoUrl && !logoFailed && (
            <img
              src={tournament.logoUrl}
              alt={tournament.name}
              referrerPolicy="no-referrer"
              decoding="async"
              onError={() => setLogoFailed(true)}
              className="w-10 h-10 rounded-lg object-cover border border-white/25 shrink-0"
            />
          )}
          <span
            style={{ color: theme.primaryAccent }}
            className="font-display text-2xl font-extrabold tracking-wide uppercase truncate"
          >
            {tournament?.name ?? 'VILLAGE CRICKET LIVE'}
          </span>
        </div>
        <span
          style={{ color: theme.secondaryAccent }}
          className="font-mono-tabular text-base font-extrabold uppercase tracking-wider shrink-0"
        >
          MATCH INTRO · {match.matchNumber}
        </span>
      </div>

      <div className="p-10 space-y-8">
        <div className="grid grid-cols-11 items-center gap-6">
          {/* Team A */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.38, delay: 0.08 }}
            className={`col-span-5 flex flex-col items-center text-center gap-4 p-7 rounded-2xl ${theme.insetPanelClass}`}
          >
            <HdTeamEmblem team={teamA} fallbackCode="TMA" size="xl" />
            <div>
              <h2 className={`font-display text-4xl font-extrabold ${theme.titleTextClass}`}>
                {teamA?.name ?? 'Team A'}
              </h2>
              <p className={`text-base font-medium mt-1.5 ${theme.mutedTextClass}`}>
                Captain: {teamA?.captainName ?? 'TBA'}
                {teamA?.district ? ` · ${teamA.district}` : ''}
              </p>
            </div>
          </motion.div>

          {/* VS */}
          <div className="col-span-1 flex items-center justify-center">
            <span
              style={{ color: theme.secondaryAccent }}
              className="font-display text-5xl font-extrabold tracking-wider"
            >
              VS
            </span>
          </div>

          {/* Team B */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.38, delay: 0.08 }}
            className={`col-span-5 flex flex-col items-center text-center gap-4 p-7 rounded-2xl ${theme.insetPanelClass}`}
          >
            <HdTeamEmblem team={teamB} fallbackCode="TMB" size="xl" />
            <div>
              <h2 className={`font-display text-4xl font-extrabold ${theme.titleTextClass}`}>
                {teamB?.name ?? 'Team B'}
              </h2>
              <p className={`text-base font-medium mt-1.5 ${theme.mutedTextClass}`}>
                Captain: {teamB?.captainName ?? 'TBA'}
                {teamB?.district ? ` · ${teamB.district}` : ''}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Venue & Format Footer */}
        <div
          className={`pt-6 border-t ${theme.dividerClass} flex flex-wrap items-center justify-between gap-4 text-lg font-semibold ${theme.mutedTextClass}`}
        >
          <div className="flex items-center gap-2.5">
            <MapPin style={{ color: theme.primaryAccent }} className="w-5 h-5" />
            <span>{match.venue}</span>
          </div>
          <div
            style={{ color: theme.primaryAccent }}
            className="flex items-center gap-2.5 font-mono-tabular font-extrabold"
          >
            <span>{match.format}</span>
            <span aria-hidden="true">·</span>
            <span>{match.overs} Overs</span>
            <span aria-hidden="true">·</span>
            <span>{match.ballType}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar style={{ color: theme.secondaryAccent }} className="w-5 h-5" />
            <span>{match.scheduledAt}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
