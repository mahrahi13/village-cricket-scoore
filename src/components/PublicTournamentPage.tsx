import React, { useState } from 'react';
import { ArrowLeft, Calendar, Check, Copy, MapPin, Trophy } from 'lucide-react';
import { Match, Player, Team, Tournament } from '../types/vcl';
import { LanguageSwitcher, useLanguage } from '../utils/LanguageContext';
import { VclLogo } from './VclLogo';
import { TournamentAnalyticsPanel } from './TournamentAnalyticsPanel';

interface PublicTournamentPageProps {
  tournament: Tournament;
  tournaments: Tournament[];
  teams: Team[];
  players: Player[];
  matches: Match[];
  onSelectTournament: (tournamentId: string) => void;
  onBackHome: () => void;
  onOpenLiveHub: () => void;
  onOpenMatchLive: (matchId: string) => void;
  onOpenMatchScorecard: (matchId: string) => void;
}

function isSafeMediaUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/');
}

export const PublicTournamentPage: React.FC<PublicTournamentPageProps> = ({
  tournament,
  tournaments,
  teams,
  players,
  matches,
  onSelectTournament,
  onBackHome,
  onOpenLiveHub,
  onOpenMatchLive,
  onOpenMatchScorecard,
}) => {
  const { lang, t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/tournament/${encodeURIComponent(tournament.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      data-testid="public-tournament-page"
      className="min-h-screen bg-[#071426] text-white flex flex-col"
    >
      {/* Compact Read-Only Public Sticky Header */}
      <header className="sticky top-0 z-30 h-14 bg-[#071426]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-full flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'হোম' : 'Home'}</span>
            </button>
            <VclLogo size={24} compact />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#00D9FF]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {copied ? t('copiedUrl') : t('shareLink')}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenLiveHub}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'bn' ? 'লাইভ ম্যাচ' : 'Live Scores'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
        {/* Public Tournament Banner Summary */}
        <section className="rounded-2xl bg-[#10233D] border border-white/10 overflow-hidden">
          {isSafeMediaUrl(tournament.bannerUrl) && (
            <div className="h-32 sm:h-40 w-full bg-[#071426] overflow-hidden border-b border-white/10">
              <img
                src={tournament.bannerUrl}
                alt={`${tournament.name} banner`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80"
              />
            </div>
          )}

          <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              {isSafeMediaUrl(tournament.logoUrl) ? (
                <img
                  src={tournament.logoUrl}
                  alt={`${tournament.name} logo`}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-[#071426] border border-[#00D9FF]/30 flex items-center justify-center shrink-0">
                  <Trophy className="w-7 h-7 text-[#00D9FF]" />
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span
                    className={`font-bold ${
                      tournament.status === 'ACTIVE'
                        ? 'text-[#00D9FF]'
                        : tournament.status === 'UPCOMING'
                          ? 'text-[#FF8A24]'
                          : 'text-slate-300'
                    }`}
                  >
                    {tournament.status}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span>{tournament.shortCode}</span>
                  <span className="text-slate-500">·</span>
                  <span>
                    {tournament.stageFormat ?? 'League'} · {tournament.ballType}
                  </span>
                </div>

                <h1 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight">
                  {tournament.name}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 pt-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#00D9FF]" />
                    <span>
                      {tournament.venue}, {tournament.district}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                    <Calendar className="w-3.5 h-3.5 text-[#FF8A24]" />
                    <span>
                      {tournament.startDate}
                      {tournament.endDate ? ` → ${tournament.endDate}` : ''}
                    </span>
                  </span>
                  <span>Organizer: {tournament.organizer}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Strict Read-Only Public Analytics & Standings */}
        <TournamentAnalyticsPanel
          tournaments={tournaments}
          selectedTournamentId={tournament.id}
          onSelectTournament={onSelectTournament}
          teams={teams}
          players={players}
          matches={matches}
          isAdmin={false}
          onOpenMatchLive={onOpenMatchLive}
          onOpenMatchScorecard={onOpenMatchScorecard}
        />
      </main>
    </div>
  );
};
