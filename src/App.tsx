import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Loader2, ShieldAlert } from 'lucide-react';
import { auth } from './firebase';
import {
  INITIAL_ACTIVITY,
  INITIAL_MATCHES,
  INITIAL_PLAYERS,
  INITIAL_TEAMS,
  INITIAL_TOURNAMENTS,
} from './data/sampleData';
import {
  ActivityLogItem,
  AdminSession,
  Match,
  Player,
  RouteView,
  Team,
  Tournament,
} from './types/vcl';
import {
  LiveScoreStateDoc,
  MatchCompletionDetailsPayload,
  createMatchDoc,
  createPlayerDoc,
  createTeamDoc,
  createTournamentDoc,
  deleteMatchDoc,
  deletePlayerDoc,
  deleteTeamDoc,
  deleteTournamentDoc,
  ensureUserProfile,
  fetchAdminData,
  fetchPublishedPublicData,
  fetchScorerAssignedMatches,
  finalizeMatchCompletionBatch,
  logActivityDoc,
  recalculateTournamentStandingsBatch,
  seedSampleBangladeshData,
  updateMatchDoc,
  updatePlayerDoc,
  updateTeamDoc,
  updateTournamentDoc,
  uploadPlayerPhoto,
  uploadTeamLogo,
  uploadTournamentBanner,
  uploadTournamentLogo,
  verifySessionViaServer,
} from './utils/firestoreService';
import {
  buildUpdatedPlayersAfterMatch,
  buildUpdatedTeamsAfterMatch,
  computeStandingsFromMatchSummaries,
} from './utils/tournamentAnalytics';
import { removeEntityById, upsertEntityById } from './utils/managementHelpers';
import { LandingPage } from './components/LandingPage';
import { AdminLogin } from './components/AdminLogin';
import { AdminDashboard } from './components/AdminDashboard';
import { LiveScoringPanel } from './components/LiveScoringPanel';
import { PublicLivePage } from './components/PublicLivePage';
import { PublicMatchesHub } from './components/PublicMatchesHub';
import { PublicTournamentPage } from './components/PublicTournamentPage';
import { ObsOverlayPage } from './components/ObsOverlayPage';
import { applyDocumentSeoMetadata, buildPageSeoMetadata } from './utils/seoMetadata';

interface ParsedLocation {
  route: RouteView;
  matchId?: string;
}

function parseRouteFromPathname(pathname: string): ParsedLocation {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/login') return { route: 'login' };
  if (clean === '/admin') return { route: 'admin' };
  if (clean === '/live') return { route: 'liveHub' };
  if (clean.startsWith('/scoring/')) {
    return { route: 'scoring', matchId: decodeURIComponent(clean.slice('/scoring/'.length)) };
  }
  if (clean.startsWith('/live/')) {
    return { route: 'live', matchId: decodeURIComponent(clean.slice('/live/'.length)) };
  }
  if (clean.startsWith('/scorecard/')) {
    return { route: 'scorecard', matchId: decodeURIComponent(clean.slice('/scorecard/'.length)) };
  }
  if (clean.startsWith('/tournament/')) {
    return { route: 'tournament', matchId: decodeURIComponent(clean.slice('/tournament/'.length)) };
  }
  if (clean.startsWith('/overlay/')) {
    return { route: 'overlay', matchId: decodeURIComponent(clean.slice('/overlay/'.length)) };
  }
  return { route: 'home' };
}

export default function App() {
  const initialLocation = useMemo(
    () => parseRouteFromPathname(typeof window !== 'undefined' ? window.location.pathname : '/'),
    []
  );

  const [route, setRoute] = useState<RouteView>(initialLocation.route);
  const [activeMatchId, setActiveMatchId] = useState<string | undefined>(initialLocation.matchId);
  const [session, setSession] = useState<AdminSession | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [publicLoading, setPublicLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isFirestoreBacked, setIsFirestoreBacked] = useState(false);

  const [tournaments, setTournaments] = useState<Tournament[]>(INITIAL_TOURNAMENTS);
  const [teams, setTeams] = useState<Team[]>(INITIAL_TEAMS);
  const [players, setPlayers] = useState<Player[]>(INITIAL_PLAYERS);
  const [matches, setMatches] = useState<Match[]>(INITIAL_MATCHES);
  const [activities, setActivities] = useState<ActivityLogItem[]>(INITIAL_ACTIVITY);

  const navigate = useCallback((nextRoute: RouteView, matchId?: string) => {
    setRoute(nextRoute);
    setActiveMatchId(matchId);

    if (typeof window !== 'undefined') {
      let targetPath = '/';
      if (nextRoute === 'login') targetPath = '/login';
      else if (nextRoute === 'admin') targetPath = '/admin';
      else if (nextRoute === 'liveHub') targetPath = '/live';
      else if (nextRoute === 'scoring' && matchId) targetPath = `/scoring/${encodeURIComponent(matchId)}`;
      else if (nextRoute === 'live' && matchId) targetPath = `/live/${encodeURIComponent(matchId)}`;
      else if (nextRoute === 'scorecard' && matchId) {
        targetPath = `/scorecard/${encodeURIComponent(matchId)}`;
      } else if (nextRoute === 'tournament' && matchId) {
        targetPath = `/tournament/${encodeURIComponent(matchId)}`;
      } else if (nextRoute === 'overlay' && matchId) {
        targetPath = `/overlay/${encodeURIComponent(matchId)}`;
      }

      if (window.location.pathname !== targetPath) {
        window.history.pushState({ route: nextRoute, matchId }, '', targetPath);
      }
      if (nextRoute !== 'overlay') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromPathname(window.location.pathname);
      setRoute(parsed.route);
      setActiveMatchId(parsed.matchId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadPublishedData = useCallback(async () => {
    try {
      const pub = await fetchPublishedPublicData();
      if (pub.tournaments.length > 0 || pub.matches.length > 0 || pub.teams.length > 0) {
        setTournaments(pub.tournaments);
        setTeams(pub.teams);
        setPlayers(pub.players);
        setMatches(pub.matches);
        setIsFirestoreBacked(true);
      }
    } catch {
      // Retain sample fallback cleanly when Firestore is empty or offline
    } finally {
      setPublicLoading(false);
    }
  }, []);

  const loadWorkspaceForRole = useCallback(
    async (role: 'ADMIN' | 'SCORER', uid: string) => {
      try {
        if (role === 'ADMIN') {
          const data = await fetchAdminData();
          if (data.tournaments.length > 0 || data.matches.length > 0 || data.teams.length > 0) {
            setTournaments(data.tournaments);
            setTeams(data.teams);
            setPlayers(data.players);
            setMatches(data.matches);
            if (data.activities.length > 0) {
              setActivities(data.activities);
            }
            setIsFirestoreBacked(true);
          }
          return;
        }

        const [pub, assigned] = await Promise.all([
          fetchPublishedPublicData(),
          fetchScorerAssignedMatches(uid).catch(() => [] as Match[]),
        ]);
        const mergedMap = new Map<string, Match>();
        for (const m of pub.matches) mergedMap.set(m.id, m);
        for (const m of assigned) mergedMap.set(m.id, m);
        if (pub.tournaments.length > 0 || mergedMap.size > 0 || pub.teams.length > 0) {
          setTournaments(pub.tournaments);
          setTeams(pub.teams);
          setPlayers(pub.players);
          setMatches(Array.from(mergedMap.values()));
          setIsFirestoreBacked(true);
        }
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Unable to sync workspace.');
      }
    },
    []
  );

  useEffect(() => {
    void loadPublishedData();

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setSession((prev) => (prev?.isLocalPreview ? prev : null));
        setAuthLoading(false);
        return;
      }

      if (!fbUser.emailVerified) {
        setAuthError('Verified email address is required for Firebase operations.');
        setAuthLoading(false);
        return;
      }

      try {
        const profile = await ensureUserProfile(fbUser);
        const serverCheck = await verifySessionViaServer().catch(() => null);
        const active = serverCheck ? serverCheck.active : profile.active;
        const resolvedRole =
          serverCheck &&
          (serverCheck.role === 'ADMIN' ||
            serverCheck.role === 'SCORER' ||
            serverCheck.role === 'VIEWER')
            ? serverCheck.role
            : profile.role;

        if (active && (resolvedRole === 'ADMIN' || resolvedRole === 'SCORER')) {
          setAuthError(null);
          setSession({
            uid: profile.uid,
            email: profile.email,
            displayName: profile.displayName,
            role: resolvedRole,
            assignedMatchIds: serverCheck?.assignedMatchIds ?? profile.assignedMatchIds ?? [],
            signedInAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isLocalPreview: false,
          });
          await loadWorkspaceForRole(resolvedRole, profile.uid);
        } else {
          setSession(null);
          setAuthError(
            active
              ? `Signed in as ${profile.email} (VIEWER). An Administrator must assign ADMIN or SCORER access.`
              : 'This account is inactive.'
          );
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Firebase session verification failed.');
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, [loadPublishedData, loadWorkspaceForRole]);

  const pushActivity = (
    title: string,
    detail: string,
    category: ActivityLogItem['category']
  ) => {
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title,
        detail,
        category,
        timestampLabel: 'Just now',
      },
      ...prev,
    ]);
    if (auth.currentUser && !session?.isLocalPreview) {
      void logActivityDoc(title, detail, category).catch(() => undefined);
    }
  };

  const handleSaveTournament = (
    tournament: Tournament,
    media?: { logoFile?: File; bannerFile?: File }
  ) => {
    if (session?.role !== 'ADMIN') {
      setActionError('Only Administrators can manage tournaments.');
      return;
    }
    const isExisting = tournaments.some((t) => t.id === tournament.id);
    setActionError(null);
    setTournaments((prev) => upsertEntityById(prev, tournament));
    const detail = `${tournament.ballType} · ${tournament.oversPerInnings} overs in ${tournament.district}.`;
    pushActivity(
      isExisting ? `Tournament updated: ${tournament.name}` : `Tournament created: ${tournament.name}`,
      detail,
      'TOURNAMENT'
    );

    if (auth.currentUser && !session?.isLocalPreview) {
      void (async () => {
        try {
          let logoUrl = tournament.logoUrl;
          let bannerUrl = tournament.bannerUrl;
          let uploadWarning: string | null = null;
          if (media?.logoFile) {
            try {
              logoUrl = await uploadTournamentLogo(tournament.id, media.logoFile);
            } catch {
              uploadWarning =
                'Tournament saved, but logo upload skipped (Firebase Storage is not active). You can paste an image URL instead.';
            }
          }
          if (media?.bannerFile) {
            try {
              bannerUrl = await uploadTournamentBanner(tournament.id, media.bannerFile);
            } catch {
              uploadWarning =
                'Tournament saved, but banner upload skipped (Firebase Storage is not active). You can paste an image URL instead.';
            }
          }
          if (logoUrl !== tournament.logoUrl || bannerUrl !== tournament.bannerUrl) {
            setTournaments((prev) =>
              prev.map((t) => (t.id === tournament.id ? { ...t, logoUrl, bannerUrl } : t))
            );
          }
          if (isExisting) {
            await updateTournamentDoc(tournament, { logoUrl, bannerUrl });
          } else {
            await createTournamentDoc(tournament, { logoUrl, bannerUrl });
          }
          setIsFirestoreBacked(true);
          if (uploadWarning) setActionError(uploadWarning);
        } catch (err) {
          setActionError(err instanceof Error ? err.message : 'Tournament save failed.');
        }
      })();
    }
  };

  const handleDeleteTournament = (tournamentId: string) => {
    if (session?.role !== 'ADMIN') {
      setActionError('Only Administrators can delete tournaments.');
      return;
    }
    const existing = tournaments.find((t) => t.id === tournamentId);
    setActionError(null);
    setTournaments((prev) => removeEntityById(prev, tournamentId));
    if (existing) {
      pushActivity(
        `Tournament deleted: ${existing.name}`,
        `${existing.shortCode} removed from schedule.`,
        'TOURNAMENT'
      );
    }

    if (auth.currentUser && !session?.isLocalPreview) {
      void deleteTournamentDoc(tournamentId).catch((err) =>
        setActionError(err instanceof Error ? err.message : 'Tournament delete failed.')
      );
    }
  };

  const handleSaveTeam = (team: Team, logoFile?: File) => {
    if (session?.role !== 'ADMIN') {
      setActionError('Only Administrators can manage teams.');
      return;
    }
    const isExisting = teams.some((t) => t.id === team.id);
    setActionError(null);
    setTeams((prev) => upsertEntityById(prev, team));
    const detail = `Captain ${team.captainName}${team.managerName ? ` · Mgr ${team.managerName}` : ''} · ${team.district}.`;
    pushActivity(
      isExisting
        ? `Team updated: ${team.name} (${team.shortCode})`
        : `Team registered: ${team.name} (${team.shortCode})`,
      detail,
      'TEAM'
    );

    if (auth.currentUser && !session?.isLocalPreview) {
      void (async () => {
        try {
          let logoUrl = team.logoUrl;
          let uploadWarning: string | null = null;
          if (logoFile) {
            try {
              logoUrl = await uploadTeamLogo(team.id, logoFile);
              setTeams((prev) => prev.map((t) => (t.id === team.id ? { ...t, logoUrl } : t)));
            } catch {
              uploadWarning =
                'Team saved, but logo upload skipped (Firebase Storage is not active). You can paste an image URL instead.';
            }
          }
          if (isExisting) {
            await updateTeamDoc(team, logoUrl);
          } else {
            await createTeamDoc(team, logoUrl);
          }
          setIsFirestoreBacked(true);
          if (uploadWarning) setActionError(uploadWarning);
        } catch (err) {
          setActionError(err instanceof Error ? err.message : 'Team upload/save failed.');
        }
      })();
    }
  };

  const handleDeleteTeam = (teamId: string) => {
    if (session?.role !== 'ADMIN') {
      setActionError('Only Administrators can delete teams.');
      return;
    }
    const existing = teams.find((t) => t.id === teamId);
    setActionError(null);
    setTeams((prev) => removeEntityById(prev, teamId));
    if (existing) {
      pushActivity(
        `Team removed: ${existing.name} (${existing.shortCode})`,
        `${existing.district} club deleted.`,
        'TEAM'
      );
    }

    if (auth.currentUser && !session?.isLocalPreview) {
      void deleteTeamDoc(teamId).catch((err) =>
        setActionError(err instanceof Error ? err.message : 'Team delete failed.')
      );
    }
  };

  const handleSaveMatch = (match: Match) => {
    const isExisting = matches.some((m) => m.id === match.id);
    const isAdminUser = session?.role === 'ADMIN';
    const isAssignedScorer =
      session?.role === 'SCORER' &&
      isExisting &&
      (session.isLocalPreview ||
        (match.assignedScorerIds ?? []).includes(session.uid || '') ||
        (session.assignedMatchIds ?? []).includes(match.id));

    if (!isAdminUser && !isAssignedScorer) {
      setActionError('You do not have permission to create or modify this match.');
      return;
    }

    setActionError(null);
    setMatches((prev) => upsertEntityById(prev, match));
    const teamA = teams.find((t) => t.id === match.teamAId)?.shortCode ?? 'TBA';
    const teamB = teams.find((t) => t.id === match.teamBId)?.shortCode ?? 'TBA';
    pushActivity(
      isExisting ? `Match updated: ${teamA} vs ${teamB}` : `Match scheduled: ${teamA} vs ${teamB}`,
      `${match.matchNumber} · ${match.ballType} (${match.overs} ov) · ${match.tossSummary}`,
      'MATCH'
    );

    if (auth.currentUser && !session?.isLocalPreview) {
      const op = isExisting
        ? updateMatchDoc(match, isAdminUser)
        : createMatchDoc(match);
      void op
        .then(() => setIsFirestoreBacked(true))
        .catch((err) => setActionError(err instanceof Error ? err.message : 'Match save failed.'));
    }
  };

  const handleDeleteMatch = (matchId: string) => {
    if (session?.role !== 'ADMIN') {
      setActionError('Only Administrators can delete matches.');
      return;
    }
    const existing = matches.find((m) => m.id === matchId);
    setActionError(null);
    setMatches((prev) => removeEntityById(prev, matchId));
    if (existing) {
      pushActivity(
        `Match deleted: ${existing.matchNumber}`,
        `Fixture at ${existing.venue} removed.`,
        'MATCH'
      );
    }

    if (auth.currentUser && !session?.isLocalPreview) {
      void deleteMatchDoc(matchId).catch((err) =>
        setActionError(err instanceof Error ? err.message : 'Match delete failed.')
      );
    }
  };

  const handleSavePlayer = (player: Player, photoFile?: File) => {
    if (session?.role !== 'ADMIN') {
      setActionError('Only Administrators can manage players.');
      return;
    }
    const isExisting = players.some((p) => p.id === player.id);
    setActionError(null);
    setPlayers((prev) => upsertEntityById(prev, player));
    const team = teams.find((t) => t.id === player.teamId);
    const teamName = team?.name ?? 'Club Squad';
    pushActivity(
      isExisting ? `Player updated: ${player.name}` : `Player added: ${player.name}`,
      `${player.role} (#${player.jerseyNumber}) assigned to ${teamName}.`,
      'PLAYER'
    );

    if (auth.currentUser && !session?.isLocalPreview) {
      void (async () => {
        try {
          let photoUrl = player.photoUrl;
          let uploadWarning: string | null = null;
          if (photoFile) {
            try {
              photoUrl = await uploadPlayerPhoto(player.id, photoFile);
              setPlayers((prev) => prev.map((p) => (p.id === player.id ? { ...p, photoUrl } : p)));
            } catch {
              uploadWarning =
                'Player saved, but photo upload skipped (Firebase Storage is not active). You can paste an image URL instead.';
            }
          }
          const trnId = team?.tournamentId ?? tournaments[0]?.id ?? 'trn-1';
          if (isExisting) {
            await updatePlayerDoc(player, trnId, photoUrl);
          } else {
            await createPlayerDoc(player, trnId, photoUrl);
          }
          setIsFirestoreBacked(true);
          if (uploadWarning) setActionError(uploadWarning);
        } catch (err) {
          setActionError(err instanceof Error ? err.message : 'Player photo upload/save failed.');
        }
      })();
    }
  };

  const handleReassignPlayerTeam = (player: Player, targetTeamId: string) => {
    handleSavePlayer({ ...player, teamId: targetTeamId });
  };

  const handleDeletePlayer = (playerId: string) => {
    if (session?.role !== 'ADMIN') {
      setActionError('Only Administrators can delete players.');
      return;
    }
    const existing = players.find((p) => p.id === playerId);
    setActionError(null);
    setPlayers((prev) => removeEntityById(prev, playerId));
    if (existing) {
      pushActivity(
        `Player deleted: ${existing.name}`,
        `#${existing.jerseyNumber} (${existing.role}) removed from roster.`,
        'PLAYER'
      );
    }

    if (auth.currentUser && !session?.isLocalPreview) {
      void deletePlayerDoc(playerId).catch((err) =>
        setActionError(err instanceof Error ? err.message : 'Player delete failed.')
      );
    }
  };

  const handleSeedFirestore = async () => {
    if (session?.role !== 'ADMIN') {
      throw new Error('Only Administrators can seed Firestore.');
    }
    await seedSampleBangladeshData();
    if (session.uid) {
      await loadWorkspaceForRole('ADMIN', session.uid);
    }
  };

  const handleMatchStateUpdated = useCallback(
    (matchId: string, liveState: LiveScoreStateDoc) => {
      setMatches((prev) =>
        prev.map((m) =>
          m.id === matchId
            ? {
                ...m,
                status: liveState.status === 'COMPLETED' ? 'COMPLETED' : 'LIVE',
                inningsNumber: liveState.inningsNumber,
                battingTeamId: liveState.battingTeamId ?? m.battingTeamId,
                scoreRuns: liveState.runs,
                scoreWickets: liveState.wickets,
                oversBowled: liveState.oversDisplay,
                targetRuns: liveState.targetRuns,
                currentRunRate: liveState.currentRunRate,
                requiredRunRate: liveState.requiredRunRate,
                recentBalls: liveState.recentBalls,
              }
            : m
        )
      );
    },
    []
  );

  const handleMatchResultFinalized = useCallback(
    (
      matchId: string,
      resultSummary: string,
      details?: MatchCompletionDetailsPayload
    ) => {
      const existing = matches.find((m) => m.id === matchId);
      if (!existing) return;
      const isAdminUser = session?.role === 'ADMIN';
      const shouldApplyAggregates = isAdminUser && !existing.statsApplied;
      const effectiveDetails: MatchCompletionDetailsPayload = details ?? {
        resultType: existing.resultType ?? 'WIN',
        winnerTeamId: existing.winnerTeamId,
        loserTeamId: existing.loserTeamId,
        resultSummary,
        playerOfMatch: existing.playerOfMatch,
        potmPlayerId: existing.potmPlayerId,
        innings1Summary: existing.innings1Summary,
        innings2Summary: existing.innings2Summary,
        playerPerformances: existing.playerPerformances,
      };

      const completedMatch: Match = {
        ...existing,
        status: 'COMPLETED',
        resultType: effectiveDetails.resultType,
        winnerTeamId: effectiveDetails.winnerTeamId,
        loserTeamId: effectiveDetails.loserTeamId,
        resultSummary: effectiveDetails.resultSummary,
        playerOfMatch: effectiveDetails.playerOfMatch,
        potmPlayerId: effectiveDetails.potmPlayerId,
        innings1Summary: effectiveDetails.innings1Summary,
        innings2Summary: effectiveDetails.innings2Summary,
        playerPerformances: effectiveDetails.playerPerformances,
        statsApplied: shouldApplyAggregates ? true : existing.statsApplied,
      };

      setMatches((prev) => prev.map((m) => (m.id === matchId ? completedMatch : m)));

      const trn = tournaments.find((t) => t.id === existing.tournamentId);
      if (shouldApplyAggregates) {
        const updatedTeams = buildUpdatedTeamsAfterMatch({
          tournament: trn,
          teams,
          match: completedMatch,
        });
        const updatedTeamMap = new Map(updatedTeams.map((tm) => [tm.id, tm]));
        setTeams((prev) => prev.map((tm) => updatedTeamMap.get(tm.id) ?? tm));

        if (
          effectiveDetails.playerPerformances &&
          effectiveDetails.playerPerformances.length > 0
        ) {
          const updatedPlayers = buildUpdatedPlayersAfterMatch({
            players,
            performances: effectiveDetails.playerPerformances,
            potmPlayerId: effectiveDetails.potmPlayerId,
          });
          const updatedPlayerMap = new Map(updatedPlayers.map((pl) => [pl.id, pl]));
          setPlayers((prev) => prev.map((pl) => updatedPlayerMap.get(pl.id) ?? pl));
        }

        if (trn) {
          setTournaments((prev) =>
            prev.map((item) =>
              item.id === trn.id
                ? {
                    ...item,
                    matchesCompleted: Math.min(
                      Math.max(item.matchesTotal, item.matchesCompleted + 1),
                      item.matchesCompleted + 1
                    ),
                  }
                : item
            )
          );
        }
      }

      if (auth.currentUser && !session?.isLocalPreview) {
        void finalizeMatchCompletionBatch({
          tournament: trn,
          match: existing,
          teams,
          players,
          isAdminUser,
          details: effectiveDetails,
        }).catch((err) =>
          setActionError(err instanceof Error ? err.message : 'Match completion sync failed.')
        );
      }
    },
    [matches, teams, players, tournaments, session]
  );

  const handleMarkMatchNoResult = (matchId: string) => {
    if (session?.role !== 'ADMIN') {
      setActionError('Only Administrators can mark a fixture as No Result.');
      return;
    }
    const existing = matches.find((m) => m.id === matchId);
    if (!existing) return;
    setActionError(null);
    const details: MatchCompletionDetailsPayload = {
      resultType: 'NO_RESULT',
      resultSummary: 'Match Abandoned · No Result',
    };
    handleMatchResultFinalized(matchId, details.resultSummary, details);
    pushActivity(
      `No Result recorded: ${existing.matchNumber}`,
      'No Result points awarded; overs excluded from NRR calculations.',
      'MATCH'
    );
  };

  const handleRecalculateTournamentStandings = (tournamentId: string) => {
    if (session?.role !== 'ADMIN') {
      setActionError('Only Administrators can recalculate tournament standings.');
      return;
    }
    const trn = tournaments.find((t) => t.id === tournamentId);
    if (!trn) return;
    setActionError(null);

    const rows = computeStandingsFromMatchSummaries({
      tournament: trn,
      tournamentId,
      teams,
      matches,
    });
    const rowByTeamId = new Map(rows.map((r) => [r.team.id, r]));
    const completedCount = matches.filter(
      (m) => m.tournamentId === tournamentId && m.status === 'COMPLETED'
    ).length;

    setTeams((prev) =>
      prev.map((tm) => {
        const row = rowByTeamId.get(tm.id);
        if (!row) return tm;
        return {
          ...tm,
          matchesPlayed: row.played,
          wins: row.wins,
          losses: row.losses,
          ties: row.ties,
          noResults: row.noResults,
          points: row.points,
          nrr: row.nrr,
          runsFor: row.runsFor,
          ballsFacedAdjusted: row.ballsFacedAdjusted,
          runsAgainst: row.runsAgainst,
          ballsBowledAdjusted: row.ballsBowledAdjusted,
          highestScore: row.highestScore,
          formStreak: row.formStreak,
        };
      })
    );
    setMatches((prev) =>
      prev.map((m) =>
        m.tournamentId === tournamentId && m.status === 'COMPLETED'
          ? { ...m, statsApplied: true }
          : m
      )
    );
    setTournaments((prev) =>
      prev.map((item) =>
        item.id === tournamentId ? { ...item, matchesCompleted: completedCount } : item
      )
    );

    pushActivity(
      `Standings recalculated: ${trn.name}`,
      `Reconciled ${rows.length} teams across ${completedCount} completed fixtures using ICC NRR rules.`,
      'TOURNAMENT'
    );

    if (auth.currentUser && !session?.isLocalPreview) {
      void recalculateTournamentStandingsBatch({
        tournament: trn,
        teams,
        matches,
      }).catch((err) =>
        setActionError(err instanceof Error ? err.message : 'Standings recalculation sync failed.')
      );
    }
  };

  const handleNavigateAdmin = () => {
    if (!session) {
      navigate('login');
      return;
    }
    navigate('admin');
  };

  const handleLoginSuccess = (newSession: AdminSession) => {
    setAuthError(null);
    setActionError(null);
    setSession(newSession);
    if (!newSession.isLocalPreview && newSession.uid) {
      void loadWorkspaceForRole(newSession.role, newSession.uid);
    }
    if (route !== 'scoring') {
      navigate('admin');
    }
  };

  const handleSignOut = async () => {
    if (auth.currentUser) {
      await signOut(auth).catch(() => undefined);
    }
    setSession(null);
    setAuthError(null);
    setActionError(null);
    navigate('home');
  };

  const isWaitingForCustomMatch = useMemo(() => {
    if (!activeMatchId || !publicLoading) return false;
    const inLoaded = matches.some((m) => m.id === activeMatchId);
    const inSample = INITIAL_MATCHES.some((m) => m.id === activeMatchId);
    return !inLoaded && !inSample;
  }, [activeMatchId, publicLoading, matches]);

  const selectedMatch = useMemo(() => {
    if (!activeMatchId) return matches[0];
    return (
      matches.find((m) => m.id === activeMatchId) ??
      INITIAL_MATCHES.find((m) => m.id === activeMatchId) ??
      matches[0]
    );
  }, [activeMatchId, matches]);

  const resolvedTeamsForMatch = useMemo(() => {
    if (!selectedMatch) return teams;
    const hasA = teams.some((t) => t.id === selectedMatch.teamAId);
    const hasB = teams.some((t) => t.id === selectedMatch.teamBId);
    if (hasA && hasB) return teams;
    const map = new Map<string, Team>();
    for (const tm of INITIAL_TEAMS) map.set(tm.id, tm);
    for (const tm of teams) map.set(tm.id, tm);
    return Array.from(map.values());
  }, [selectedMatch, teams]);

  const selectedPublicTournament = useMemo(() => {
    if (route === 'tournament') {
      return (
        tournaments.find((t) => t.id === activeMatchId) ??
        INITIAL_TOURNAMENTS.find((t) => t.id === activeMatchId) ??
        tournaments[0]
      );
    }
    return undefined;
  }, [route, activeMatchId, tournaments]);

  const selectedTournament = useMemo(
    () =>
      route === 'tournament'
        ? selectedPublicTournament
        : tournaments.find((t) => t.id === selectedMatch?.tournamentId) ??
          INITIAL_TOURNAMENTS.find((t) => t.id === selectedMatch?.tournamentId),
    [route, selectedPublicTournament, selectedMatch?.tournamentId, tournaments]
  );

  const selectedTeamA = useMemo(
    () => resolvedTeamsForMatch.find((t) => t.id === selectedMatch?.teamAId),
    [selectedMatch?.teamAId, resolvedTeamsForMatch]
  );

  const selectedTeamB = useMemo(
    () => resolvedTeamsForMatch.find((t) => t.id === selectedMatch?.teamBId),
    [selectedMatch?.teamBId, resolvedTeamsForMatch]
  );

  useEffect(() => {
    if (route === 'overlay') return;
    applyDocumentSeoMetadata(
      buildPageSeoMetadata({
        route,
        match: selectedMatch,
        tournament: selectedTournament,
        teamA: selectedTeamA,
        teamB: selectedTeamB,
      })
    );
  }, [route, selectedMatch, selectedTournament, selectedTeamA, selectedTeamB]);

  if ((route === 'admin' || route === 'scoring') && authLoading) {
    return (
      <div className="min-h-screen bg-[#071426] text-white flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-7 h-7 text-[#00D9FF] animate-spin" />
        <p className="text-sm text-slate-300">Verifying Firebase Authentication session...</p>
      </div>
    );
  }

  if (
    isWaitingForCustomMatch &&
    (route === 'live' || route === 'scorecard' || route === 'scoring' || route === 'overlay')
  ) {
    return (
      <div className="min-h-screen bg-[#071426] text-white flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-7 h-7 text-[#00D9FF] animate-spin" />
        <p className="text-sm text-slate-300">Loading match center...</p>
      </div>
    );
  }

  if (route === 'overlay' && selectedMatch) {
    return (
      <ObsOverlayPage
        key={selectedMatch.id}
        match={selectedMatch}
        tournament={selectedTournament}
        teams={resolvedTeamsForMatch}
        players={players}
      />
    );
  }

  if (route === 'tournament' && selectedPublicTournament) {
    return (
      <PublicTournamentPage
        tournament={selectedPublicTournament}
        tournaments={tournaments}
        teams={teams}
        players={players}
        matches={matches}
        onSelectTournament={(id) => navigate('tournament', id)}
        onBackHome={() => navigate('home')}
        onOpenLiveHub={() => navigate('liveHub')}
        onOpenMatchLive={(id) => navigate('live', id)}
        onOpenMatchScorecard={(id) => navigate('scorecard', id)}
      />
    );
  }

  if (route === 'liveHub') {
    return (
      <PublicMatchesHub
        matches={matches}
        teams={teams}
        tournaments={tournaments}
        onBackHome={() => navigate('home')}
        onOpenMatchLive={(id) => navigate('live', id)}
        onOpenMatchScorecard={(id) => navigate('scorecard', id)}
        onOpenTournament={(id) => navigate('tournament', id)}
      />
    );
  }

  if ((route === 'live' || route === 'scorecard') && selectedMatch) {
    return (
      <PublicLivePage
        key={selectedMatch.id}
        match={selectedMatch}
        tournament={selectedTournament}
        teams={resolvedTeamsForMatch}
        matches={matches}
        mode={route === 'scorecard' ? 'scorecard' : 'live'}
        onBackHome={() => navigate('home')}
        onOpenLiveHub={() => navigate('liveHub')}
        onOpenMatchLive={(id) => navigate('live', id)}
        onOpenMatchScorecard={(id) => navigate('scorecard', id)}
        onOpenTournament={(id) => navigate('tournament', id)}
      />
    );
  }

  if (route === 'scoring') {
    if (!session) {
      return (
        <AdminLogin
          onSuccess={handleLoginSuccess}
          onBackHome={() => navigate('home')}
          initialAuthError={authError}
        />
      );
    }
    if (selectedMatch) {
      const scorerAuthorized =
        session.isLocalPreview ||
        session.role === 'ADMIN' ||
        (selectedMatch.assignedScorerIds ?? []).includes(session.uid || '') ||
        (session.assignedMatchIds ?? []).includes(selectedMatch.id);

      if (!scorerAuthorized) {
        return (
          <div className="min-h-screen bg-[#071426] text-white flex items-center justify-center p-6">
            <div className="max-w-md w-full p-6 rounded-xl bg-[#10233D] border border-[#FF8A24]/40 space-y-4">
              <div className="flex items-center gap-2 text-[#FF8A24]">
                <ShieldAlert className="w-5 h-5" />
                <h1 className="font-display text-xl font-bold">Scorer Authorization Required</h1>
              </div>
              <p className="text-sm text-slate-300">
                Your account ({session.email}) is not assigned to score{' '}
                <strong>{selectedMatch.matchNumber}</strong>. Ask an Administrator to assign your
                UID in Firebase Role Management.
              </p>
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#00D9FF] text-[#071426] cursor-pointer"
              >
                Return to Console
              </button>
            </div>
          </div>
        );
      }

      return (
        <LiveScoringPanel
          key={selectedMatch.id}
          match={selectedMatch}
          tournament={selectedTournament}
          teams={resolvedTeamsForMatch}
          players={players}
          session={session}
          onBackAdmin={() => navigate('admin')}
          onOpenPublicLive={(id) => navigate('live', id)}
          onOpenObsOverlay={(id) => navigate('overlay', id)}
          onMatchStateUpdated={handleMatchStateUpdated}
          onMatchResultFinalized={handleMatchResultFinalized}
        />
      );
    }
  }

  if (route === 'login') {
    return (
      <AdminLogin
        onSuccess={handleLoginSuccess}
        onBackHome={() => navigate('home')}
        initialAuthError={authError}
      />
    );
  }

  if (route === 'admin') {
    if (!session) {
      return (
        <AdminLogin
          onSuccess={handleLoginSuccess}
          onBackHome={() => navigate('home')}
          initialAuthError={authError}
        />
      );
    }
    return (
      <AdminDashboard
        session={session}
        tournaments={tournaments}
        teams={teams}
        players={players}
        matches={matches}
        activities={activities}
        isFirestoreBacked={isFirestoreBacked}
        actionError={actionError}
        onDismissActionError={() => setActionError(null)}
        onSaveTournament={handleSaveTournament}
        onDeleteTournament={handleDeleteTournament}
        onSaveTeam={handleSaveTeam}
        onDeleteTeam={handleDeleteTeam}
        onSaveMatch={handleSaveMatch}
        onDeleteMatch={handleDeleteMatch}
        onSavePlayer={handleSavePlayer}
        onDeletePlayer={handleDeletePlayer}
        onReassignPlayerTeam={handleReassignPlayerTeam}
        onSeedFirestore={handleSeedFirestore}
        onMarkMatchNoResult={handleMarkMatchNoResult}
        onRecalculateTournamentStandings={handleRecalculateTournamentStandings}
        onOpenPublicTournament={(id) => navigate('tournament', id)}
        onOpenScorer={(id) => navigate('scoring', id)}
        onOpenPublicLive={(id) => navigate('live', id)}
        onOpenObsOverlay={(id) => navigate('overlay', id)}
        onNavigateHome={() => navigate('home')}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  return (
    <LandingPage
      tournaments={tournaments}
      teams={teams}
      matches={matches}
      session={session}
      onNavigateLogin={() => navigate('login')}
      onNavigateAdmin={handleNavigateAdmin}
      onOpenLiveHub={() => navigate('liveHub')}
      onOpenPublicLive={(id) => navigate('live', id)}
      onOpenScorecard={(id) => navigate('scorecard', id)}
      onOpenTournament={(id) => navigate('tournament', id)}
      onOpenObsOverlay={(id) => navigate('overlay', id)}
    />
  );
}
