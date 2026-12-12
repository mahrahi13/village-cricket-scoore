import React from 'react';
import { motion } from 'motion/react';
import { Trophy } from 'lucide-react';
import { TeamCrest } from '../VclLogo';
import { OverlayRenderData } from './overlayUtils';

export const MatchResultGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teamA, teamB, battingTeam, scoreState, inningsDocs } = data;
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
      initial={{ opacity: 0, scale: 0.92, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 18 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[980px] mx-auto rounded-3xl bg-[#071426]/95 border-2 border-[#FF8A24] shadow-[0_28px_80px_rgba(0,0,0,0.78)] overflow-hidden"
    >
      <div className="px-7 py-3.5 bg-[#0D213B] border-b border-white/10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-[#FF8A24]">
          <Trophy className="w-4 h-4" />
          <span className="font-display text-base font-bold tracking-wider uppercase">
            OFFICIAL MATCH RESULT
          </span>
        </div>
        <span className="text-xs font-semibold text-[#00D9FF]">
          {tournament?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="p-8 space-y-6 text-center">
        <div className="flex flex-col items-center gap-4">
          {winnerTeam && (
            <TeamCrest
              shortCode={winnerTeam.shortCode}
              primaryColor={winnerTeam.primaryColor}
              secondaryColor={winnerTeam.secondaryColor}
              logoUrl={winnerTeam.logoUrl}
              size="lg"
            />
          )}
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
            {summaryText}
          </h2>
          <p className="text-sm text-slate-300">
            {match.matchNumber} · {match.venue}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/10 text-left">
          <div className="p-4 rounded-2xl bg-[#10233D] border border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {teamA && (
                <TeamCrest
                  shortCode={teamA.shortCode}
                  primaryColor={teamA.primaryColor}
                  secondaryColor={teamA.secondaryColor}
                  logoUrl={teamA.logoUrl}
                  size="sm"
                />
              )}
              <span className="font-semibold text-white truncate">{teamA?.name ?? 'Team A'}</span>
            </div>
            <span className="font-mono-tabular font-bold text-[#00D9FF] shrink-0">
              {inn1 && inn1.battingTeamId === teamA?.id
                ? `${inn1.runs}/${inn1.wickets} (${inn1.oversDisplay})`
                : inn2 && inn2.battingTeamId === teamA?.id
                  ? `${inn2.runs}/${inn2.wickets} (${inn2.oversDisplay})`
                  : scoreState.battingTeamId === teamA?.id
                    ? `${scoreState.runs}/${scoreState.wickets} (${scoreState.oversDisplay})`
                    : `${match.overs} OV`}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#10233D] border border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {teamB && (
                <TeamCrest
                  shortCode={teamB.shortCode}
                  primaryColor={teamB.primaryColor}
                  secondaryColor={teamB.secondaryColor}
                  logoUrl={teamB.logoUrl}
                  size="sm"
                />
              )}
              <span className="font-semibold text-white truncate">{teamB?.name ?? 'Team B'}</span>
            </div>
            <span className="font-mono-tabular font-bold text-[#FF8A24] shrink-0">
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
