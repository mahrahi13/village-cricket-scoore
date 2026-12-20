import React from 'react';
import { motion } from 'motion/react';
import { Trophy } from 'lucide-react';
import { OverlayRenderData } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem } from './HdOverlayPrimitives';

export const MatchResultGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teamA, teamB, battingTeam, scoreState, inningsDocs, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const inn1 = inningsDocs.find((inn) => inn.inningsNumber === 1);
  const inn2 = inningsDocs.find((inn) => inn.inningsNumber === 2);

  const summaryText =
    match.resultSummary ||
    `${battingTeam?.name ?? 'Match Complete'} ${scoreState.runs}/${scoreState.wickets} (${scoreState.oversDisplay} ov)`;

  const winnerTeam =
    (teamA && summaryText.toLowerCase().includes(teamA.name.toLowerCase()) ? teamA : undefined) ??
    (teamB && summaryText.toLowerCase().includes(teamB.name.toLowerCase()) ? teamB : undefined);

  return (
    <motion.div
      data-testid="graphic-match-result"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.92, y: 26 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 18 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full max-w-[1160px] mx-auto ${theme.shapeClass} ${theme.shellClass} overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      <div
        className={`px-9 py-4 ${theme.headerBarClass} flex items-center justify-between gap-4`}
      >
        <div
          style={{ color: theme.secondaryAccent }}
          className="flex items-center gap-2.5"
        >
          <Trophy className="w-5 h-5" />
          <span className="font-display text-xl font-extrabold tracking-wider uppercase">
            OFFICIAL MATCH RESULT
          </span>
        </div>
        <span
          style={{ color: theme.primaryAccent }}
          className="text-sm font-bold uppercase tracking-wider"
        >
          {tournament?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="p-10 space-y-7 text-center">
        <div className="flex flex-col items-center gap-4">
          {winnerTeam && <HdTeamEmblem team={winnerTeam} fallbackCode="WIN" size="xl" />}
          <h2 className={`font-display text-5xl font-extrabold leading-tight ${theme.titleTextClass}`}>
            {summaryText}
          </h2>
          <p className={`text-lg font-medium ${theme.mutedTextClass}`}>
            {match.matchNumber} · {match.venue}
          </p>
        </div>

        <div className={`grid grid-cols-2 gap-6 pt-6 border-t ${theme.dividerClass} text-left`}>
          <div className={`p-5 rounded-2xl ${theme.insetPanelClass} flex items-center justify-between gap-4`}>
            <div className="flex items-center gap-4 min-w-0">
              <HdTeamEmblem team={teamA} fallbackCode="TMA" size="md" />
              <span className={`text-xl font-extrabold truncate ${theme.titleTextClass}`}>
                {teamA?.name ?? 'Team A'}
              </span>
            </div>
            <span
              style={{ color: theme.primaryAccent }}
              className="font-mono-tabular text-xl font-extrabold shrink-0"
            >
              {inn1 && inn1.battingTeamId === teamA?.id
                ? `${inn1.runs}/${inn1.wickets} (${inn1.oversDisplay})`
                : inn2 && inn2.battingTeamId === teamA?.id
                  ? `${inn2.runs}/${inn2.wickets} (${inn2.oversDisplay})`
                  : scoreState.battingTeamId === teamA?.id
                    ? `${scoreState.runs}/${scoreState.wickets} (${scoreState.oversDisplay})`
                    : `${match.overs} OV`}
            </span>
          </div>

          <div className={`p-5 rounded-2xl ${theme.insetPanelClass} flex items-center justify-between gap-4`}>
            <div className="flex items-center gap-4 min-w-0">
              <HdTeamEmblem team={teamB} fallbackCode="TMB" size="md" />
              <span className={`text-xl font-extrabold truncate ${theme.titleTextClass}`}>
                {teamB?.name ?? 'Team B'}
              </span>
            </div>
            <span
              style={{ color: theme.secondaryAccent }}
              className="font-mono-tabular text-xl font-extrabold shrink-0"
            >
              {inn1 && inn1.battingTeamId === teamB?.id
                ? `${inn1.runs}/${inn1.wickets} (${inn1.oversDisplay})`
                : inn2 && inn2.battingTeamId === teamB?.id
                  ? `${inn2.runs}/${inn2.wickets} (${inn2.oversDisplay})`
                  : scoreState.battingTeamId === teamB?.id
                    ? `${scoreState.runs}/${scoreState.wickets} (${scoreState.oversDisplay})`
                    : `${match.overs} OV`}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
