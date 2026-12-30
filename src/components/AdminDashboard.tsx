import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  LayoutDashboard,
  Trophy,
  Calendar,
  Shield,
  Users,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import {
  ActivityLogItem,
  AdminSession,
  AdminTab,
  Match,
  Player,
  Team,
  Tournament,
} from '../types/vcl';
import { ClearAllTestDataResult } from '../utils/firestoreService';
import { getDashboardStats, getFormatBreakdown } from '../utils/selectors';
import { LanguageSwitcher, useLanguage } from '../utils/LanguageContext';
import { VclLogo } from './VclLogo';
import { MatchPreviewModal } from './MatchPreviewModal';
import { OverviewSection } from './admin/OverviewSection';
import { TournamentsSection } from './admin/TournamentsSection';
import { TournamentAnalyticsPanel } from './TournamentAnalyticsPanel';
import { MatchesSection } from './admin/MatchesSection';
import { TeamsSection } from './admin/TeamsSection';
import { PlayersSection } from './admin/PlayersSection';
import { SettingsSection } from './admin/SettingsSection';
import {
  ConfirmDeleteModal,
  MatchFormModal,
  PlayerFormModal,
  TeamFormModal,
  TournamentFormModal,
} from './admin/AdminModals';
import {
  PlayerProfileModal,
  TeamSquadModal,
  TournamentDetailModal,
} from './admin/ManagementDrawers';

interface AdminDashboardProps {
  session: AdminSession;
  tournaments: Tournament[];
  teams: Team[];
  players: Player[];
  matches: Match[];
  activities: ActivityLogItem[];
  isFirestoreBacked: boolean;
  actionError?: string | null;
  onDismissActionError?: () => void;
  onSaveTournament: (
    tournament: Tournament,
    media?: { logoFile?: File; bannerFile?: File }
  ) => void;
  onDeleteTournament: (tournamentId: string) => void;
  onSaveTeam: (team: Team, logoFile?: File) => void;
  onDeleteTeam: (teamId: string) => void;
  onSaveMatch: (match: Match) => void;
  onDeleteMatch: (matchId: string) => void;
  onSavePlayer: (player: Player, photoFile?: File) => void;
  onDeletePlayer: (playerId: string) => void;
  onReassignPlayerTeam: (player: Player, targetTeamId: string) => void;
  onSeedFirestore: () => Promise<void>;
  onClearAllData?: () => Promise<ClearAllTestDataResult>;
  onMarkMatchNoResult?: (matchId: string) => void;
  onRecalculateTournamentStandings?: (tournamentId: string) => void;
  onOpenPublicTournament?: (tournamentId: string) => void;
  onOpenScorer: (matchId: string) => void;
  onOpenPublicLive: (matchId: string) => void;
  onOpenObsOverlay: (matchId: string) => void;
  onNavigateHome: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'tournaments', label: 'Tournaments', icon: Trophy },
  { id: 'analytics', label: 'Tournament Analytics', icon: BarChart3 },
  { id: 'matches', label: 'Matches', icon: Calendar },
  { id: 'teams', label: 'Teams', icon: Shield },
  { id: 'players', label: 'Players', icon: Users },
  { id: 'settings', label: 'Settings & Roadmap', icon: Settings },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  session,
  tournaments,
  teams,
  players,
  matches,
  activities,
  isFirestoreBacked,
  actionError,
  onDismissActionError,
  onSaveTournament,
  onDeleteTournament,
  onSaveTeam,
  onDeleteTeam,
  onSaveMatch,
  onDeleteMatch,
  onSavePlayer,
  onDeletePlayer,
  onReassignPlayerTeam,
  onSeedFirestore,
  onClearAllData,
  onMarkMatchNoResult,
  onRecalculateTournamentStandings,
  onOpenPublicTournament,
  onOpenScorer,
  onOpenPublicLive,
  onOpenObsOverlay,
  onNavigateHome,
  onSignOut,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [selectedAnalyticsTournamentId, setSelectedAnalyticsTournamentId] = useState<string>(
    tournaments[0]?.id ?? ''
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inspectedMatch, setInspectedMatch] = useState<Match | null>(null);

  const [tournamentModal, setTournamentModal] = useState<{
    editing: Tournament | null;
  } | null>(null);
  const [teamModal, setTeamModal] = useState<{
    editing: Team | null;
  } | null>(null);
  const [matchModal, setMatchModal] = useState<{
    editing: Match | null;
    tab: 'setup' | 'lineup' | 'toss';
    defaultTournamentId?: string;
  } | null>(null);
  const [playerModal, setPlayerModal] = useState<{
    editing: Player | null;
    defaultTeamId?: string;
  } | null>(null);

  const [detailTournamentId, setDetailTournamentId] = useState<string | null>(null);
  const [squadTeamId, setSquadTeamId] = useState<string | null>(null);
  const [profilePlayerId, setProfilePlayerId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'tournament' | 'team' | 'player' | 'match';
    id: string;
    label: string;
    detail: string;
  } | null>(null);

  const { t } = useLanguage();
  const isAdmin = session.role === 'ADMIN';

  const navLabelMap: Record<AdminTab, string> = {
    overview: t('adminNavOverview'),
    tournaments: t('adminNavTournaments'),
    analytics: t('adminNavAnalytics'),
    matches: t('adminNavMatches'),
    teams: t('adminNavTeams'),
    players: t('adminNavPlayers'),
    settings: t('adminNavSettings'),
  };

  const effectiveAnalyticsTournamentId = tournaments.some(
    (trn) => trn.id === selectedAnalyticsTournamentId
  )
    ? selectedAnalyticsTournamentId
    : (tournaments[0]?.id ?? '');

  const stats = useMemo(
    () => getDashboardStats(tournaments, teams, players, matches),
    [tournaments, teams, players, matches]
  );

  const formatBreakdown = useMemo(
    () => getFormatBreakdown(tournaments, matches),
    [tournaments, matches]
  );

  const detailTournament = useMemo(
    () => tournaments.find((trn) => trn.id === detailTournamentId) ?? null,
    [tournaments, detailTournamentId]
  );

  const squadTeam = useMemo(
    () => teams.find((tm) => tm.id === squadTeamId) ?? null,
    [teams, squadTeamId]
  );

  const profilePlayer = useMemo(
    () => players.find((plr) => plr.id === profilePlayerId) ?? null,
    [players, profilePlayerId]
  );

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const handleTabSelect = (tab: AdminTab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'tournament') {
      onDeleteTournament(deleteTarget.id);
      if (detailTournamentId === deleteTarget.id) setDetailTournamentId(null);
    } else if (deleteTarget.type === 'team') {
      onDeleteTeam(deleteTarget.id);
      if (squadTeamId === deleteTarget.id) setSquadTeamId(null);
    } else if (deleteTarget.type === 'player') {
      onDeletePlayer(deleteTarget.id);
      if (profilePlayerId === deleteTarget.id) setProfilePlayerId(null);
    } else if (deleteTarget.type === 'match') {
      onDeleteMatch(deleteTarget.id);
      if (inspectedMatch?.id === deleteTarget.id) setInspectedMatch(null);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <VclLogo size={30} compact />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Admin sidebar navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#00D9FF] text-[#071426] font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{navLabelMap[item.id]}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-white/10">
        <div className="px-3 py-2.5 rounded-lg bg-[#071426] border border-white/10">
          <p className="text-xs font-semibold text-white truncate">{session.displayName}</p>
          <p className="text-[11px] text-slate-400 truncate">{session.email}</p>
          <p className="text-[11px] font-mono-tabular text-[#00D9FF] mt-1">
            Role: {session.role}
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateHome}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{t('publicHomePage')}</span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#FF8A24] hover:bg-[#FF8A24]/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t('signOut')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#071426] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#10233D] border-r border-white/10 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#10233D] border-r border-white/10 h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#071426]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar navigation"
              className="lg:hidden p-2 rounded-lg border border-white/15 text-slate-200 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400 truncate">
                {t('brandName')} / Admin Console
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white leading-none truncate">
                {navLabelMap[currentNav.id]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher />
            {isAdmin && (
              <button
                type="button"
                onClick={() => setMatchModal({ editing: null, tab: 'setup' })}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {t('scheduleMatch')}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {actionError && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-[#10233D] border border-[#FF8A24]/50 text-xs text-[#FF8A24] flex items-center justify-between gap-3"
            >
              <span>{actionError}</span>
              {onDismissActionError && (
                <button
                  type="button"
                  onClick={onDismissActionError}
                  className="text-white hover:underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}
          {activeTab === 'overview' && (
            <OverviewSection
              stats={stats}
              formatBreakdown={formatBreakdown}
              tournaments={tournaments}
              teams={teams}
              matches={matches}
              activities={activities}
              isAdmin={isAdmin}
              onNavigateTab={setActiveTab}
              onInspectMatch={setInspectedMatch}
              onOpenScorer={onOpenScorer}
              onOpenPublicLive={onOpenPublicLive}
              onOpenCreateTournament={() => setTournamentModal({ editing: null })}
              onOpenScheduleMatch={() => setMatchModal({ editing: null, tab: 'setup' })}
              onOpenRegisterTeam={() => setTeamModal({ editing: null })}
              onOpenAddPlayer={() => setPlayerModal({ editing: null })}
            />
          )}
          {activeTab === 'tournaments' && (
            <TournamentsSection
              tournaments={tournaments}
              isAdmin={isAdmin}
              onOpenCreate={() => setTournamentModal({ editing: null })}
              onViewTournament={(trn) => setDetailTournamentId(trn.id)}
              onOpenAnalytics={(trn) => {
                setSelectedAnalyticsTournamentId(trn.id);
                setActiveTab('analytics');
              }}
              onEditTournament={(trn) => setTournamentModal({ editing: trn })}
              onDeleteTournament={(trn) =>
                setDeleteTarget({
                  type: 'tournament',
                  id: trn.id,
                  label: trn.name,
                  detail: `Delete tournament "${trn.name}" (${trn.shortCode}) permanently? Existing teams or fixtures linked to this ID should be reassigned or removed separately.`,
                })
              }
            />
          )}
          {activeTab === 'analytics' && (
            <TournamentAnalyticsPanel
              tournaments={tournaments}
              selectedTournamentId={effectiveAnalyticsTournamentId}
              onSelectTournament={setSelectedAnalyticsTournamentId}
              teams={teams}
              players={players}
              matches={matches}
              isAdmin={isAdmin}
              onRecalculateStandings={onRecalculateTournamentStandings}
              onMarkNoResult={onMarkMatchNoResult}
              onOpenScorer={onOpenScorer}
              onOpenMatchLive={onOpenPublicLive}
              onInspectMatch={setInspectedMatch}
              onOpenPublicTournament={onOpenPublicTournament}
            />
          )}
          {activeTab === 'matches' && (
            <MatchesSection
              matches={matches}
              teams={teams}
              tournaments={tournaments}
              isAdmin={isAdmin}
              onOpenSchedule={() => setMatchModal({ editing: null, tab: 'setup' })}
              onEditMatch={(m) => setMatchModal({ editing: m, tab: 'setup' })}
              onManageLineupToss={(m) => setMatchModal({ editing: m, tab: 'lineup' })}
              onDeleteMatch={(m) =>
                setDeleteTarget({
                  type: 'match',
                  id: m.id,
                  label: m.matchNumber,
                  detail: `Delete fixture "${m.matchNumber}" and its live scoreboard state permanently?`,
                })
              }
              onInspectMatch={setInspectedMatch}
              onOpenScorer={onOpenScorer}
              onOpenPublicLive={onOpenPublicLive}
              onOpenObsOverlay={onOpenObsOverlay}
            />
          )}
          {activeTab === 'teams' && (
            <TeamsSection
              teams={teams}
              tournaments={tournaments}
              players={players}
              isAdmin={isAdmin}
              onOpenRegister={() => setTeamModal({ editing: null })}
              onManageSquad={(tm) => setSquadTeamId(tm.id)}
              onEditTeam={(tm) => setTeamModal({ editing: tm })}
              onDeleteTeam={(tm) =>
                setDeleteTarget({
                  type: 'team',
                  id: tm.id,
                  label: tm.name,
                  detail: `Delete team "${tm.name}" (${tm.shortCode}) permanently?`,
                })
              }
            />
          )}
          {activeTab === 'players' && (
            <PlayersSection
              players={players}
              teams={teams}
              isAdmin={isAdmin}
              onOpenAddPlayer={() => setPlayerModal({ editing: null })}
              onViewPlayer={(plr) => setProfilePlayerId(plr.id)}
              onEditPlayer={(plr) => setPlayerModal({ editing: plr })}
              onDeletePlayer={(plr) =>
                setDeleteTarget({
                  type: 'player',
                  id: plr.id,
                  label: plr.name,
                  detail: `Remove player "${plr.name}" (#${plr.jerseyNumber}) permanently?`,
                })
              }
            />
          )}
          {activeTab === 'settings' && (
            <SettingsSection
              session={session}
              matches={matches}
              onSeedFirestore={onSeedFirestore}
              onClearAllData={onClearAllData}
              isFirestoreBacked={isFirestoreBacked}
            />
          )}
        </main>
      </div>

      <MatchPreviewModal
        match={inspectedMatch}
        teams={teams}
        tournaments={tournaments}
        onClose={() => setInspectedMatch(null)}
        onOpenPublicLive={onOpenPublicLive}
        onOpenObsOverlay={onOpenObsOverlay}
      />

      {detailTournament && (
        <TournamentDetailModal
          tournament={detailTournament}
          teams={teams}
          matches={matches}
          isAdmin={isAdmin}
          onClose={() => setDetailTournamentId(null)}
          onEditTournament={(trn) => setTournamentModal({ editing: trn })}
          onOpenAnalytics={(trn) => {
            setSelectedAnalyticsTournamentId(trn.id);
            setActiveTab('analytics');
          }}
          onScheduleMatch={() =>
            setMatchModal({
              editing: null,
              tab: 'setup',
              defaultTournamentId: detailTournament.id,
            })
          }
          onOpenScorer={onOpenScorer}
          onInspectMatch={setInspectedMatch}
        />
      )}

      {squadTeam && (
        <TeamSquadModal
          team={squadTeam}
          tournament={tournaments.find((trn) => trn.id === squadTeam.tournamentId)}
          players={players.filter((p) => p.teamId === squadTeam.id)}
          allPlayers={players}
          isAdmin={isAdmin}
          onClose={() => setSquadTeamId(null)}
          onEditTeam={(tm) => setTeamModal({ editing: tm })}
          onAddPlayerToTeam={(teamId) => setPlayerModal({ editing: null, defaultTeamId: teamId })}
          onEditPlayer={(plr) => setPlayerModal({ editing: plr })}
          onReassignPlayerTeam={onReassignPlayerTeam}
          onSetCaptain={(tm, captainName) => onSaveTeam({ ...tm, captainName })}
          onDeletePlayer={(plr) =>
            setDeleteTarget({
              type: 'player',
              id: plr.id,
              label: plr.name,
              detail: `Remove player "${plr.name}" (#${plr.jerseyNumber}) permanently?`,
            })
          }
        />
      )}

      {profilePlayer && (
        <PlayerProfileModal
          player={profilePlayer}
          team={teams.find((tm) => tm.id === profilePlayer.teamId)}
          isAdmin={isAdmin}
          onClose={() => setProfilePlayerId(null)}
          onEdit={(plr) => setPlayerModal({ editing: plr })}
        />
      )}

      {tournamentModal && (
        <TournamentFormModal
          initialTournament={tournamentModal.editing}
          onClose={() => setTournamentModal(null)}
          onSave={onSaveTournament}
        />
      )}

      {teamModal && (
        <TeamFormModal
          tournaments={tournaments}
          initialTeam={teamModal.editing}
          onClose={() => setTeamModal(null)}
          onSave={onSaveTeam}
        />
      )}

      {matchModal && (
        <MatchFormModal
          tournaments={tournaments}
          teams={teams}
          players={players}
          initialMatch={matchModal.editing}
          defaultTournamentId={matchModal.defaultTournamentId}
          initialTab={matchModal.tab}
          canEditDetails={isAdmin}
          onQuickAddPlayer={isAdmin ? (player) => onSavePlayer(player) : undefined}
          onClose={() => setMatchModal(null)}
          onSave={onSaveMatch}
        />
      )}

      {playerModal && (
        <PlayerFormModal
          teams={teams}
          initialPlayer={playerModal.editing}
          defaultTeamId={playerModal.defaultTeamId}
          onClose={() => setPlayerModal(null)}
          onSave={onSavePlayer}
          onSetCaptain={(tm, captainName) => onSaveTeam({ ...tm, captainName })}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          title={`Delete ${deleteTarget.label}`}
          description={deleteTarget.detail}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
};
