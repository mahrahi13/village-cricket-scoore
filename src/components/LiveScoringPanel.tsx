import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  ClipboardList,
  CloudOff,
  Database,
  Edit3,
  ExternalLink,
  History,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trophy,
  Tv,
  Wifi,
  Zap,
} from 'lucide-react';
import { auth, getAppCheckHeaders } from '../firebase';
import {
  AdminSession,
  Match,
  MatchInningsSummary,
  MatchPlayerPerformance,
  MatchResultType,
  Player,
  PlayerRole,
  Team,
  Tournament,
} from '../types/vcl';
import {
  BallEventInput,
  DismissalType,
  EngineMatchConfig,
  ExtraType,
  InningsSummarySnapshot,
  ScoringCommand,
  computeMatchOutcome,
  createInitialEngineState,
  createSuperOverConfig,
  getTotalExtras,
  replayScoringHistory,
} from '../utils/cricketEngine';
import {
  checkBowlerOverLimit,
  getFormatRules,
  getPermittedDismissals,
} from '../utils/formatRules';
import {
  BroadcastSettingsDoc,
  LiveScoreStateDoc,
  MatchCompletionDetailsPayload,
  commitScoringEventTransaction,
  markMatchExistsInFirestore,
  matchExistsInFirestore,
  publishDeliveryDoc,
  publishInningsDoc,
  publishLiveScoreState,
  updateBroadcastSettingsDoc,
} from '../utils/firestoreService';
import {
  engineStateToScoreStateDoc,
  readLocalBroadcastSettings,
  saveLocalBroadcastSettings,
  saveLocalLiveSnapshot,
} from '../utils/liveSyncBridge';
import {
  QueuedScoringEvent,
  enqueueScoringEvent,
  flushMatchQueueSequentially,
  generateUniqueEventId,
  listMatchQueueEvents,
  recoverStaleSyncingEvents,
  retryFailedMatchEvents,
  retrySingleFailedEvent,
  summarizeQueueItems,
} from '../utils/offlineQueue';
import {
  MIN_BOWLERS_PER_TEAM,
  countTeamBowlers,
  evaluatePreMatchReadiness,
  formatPlayerRoleLabel,
  isBowlerRole,
  isPlayerCaptain,
  sortBowlingSquadCaptainFirst,
  sortSquadCaptainFirst,
} from '../utils/managementHelpers';
import { LanguageSwitcher, useLanguage } from '../utils/LanguageContext';
import { BroadcastControlPanel } from './BroadcastControlPanel';
import { TeamCrest } from './VclLogo';

interface LiveScoringPanelProps {
  match: Match;
  tournament?: Tournament;
  teams: Team[];
  players: Player[];
  session: AdminSession | null;
  onBackAdmin: () => void;
  onOpenPublicLive: (matchId: string) => void;
  onOpenObsOverlay: (matchId: string) => void;
  onMatchStateUpdated?: (matchId: string, state: LiveScoreStateDoc) => void;
  onMatchResultFinalized?: (
    matchId: string,
    resultSummary: string,
    details?: MatchCompletionDetailsPayload
  ) => void;
  onQuickAddPlayer?: (player: Player) => void;
}

const EXTRA_LABEL_MAP: Record<Exclude<ExtraType, 'NONE' | 'DEAD_BALL'>, string> = {
  WIDE: 'Wide',
  NO_BALL: 'No Ball',
  BYE: 'Bye',
  LEG_BYE: 'Leg Bye',
  PENALTY: 'Penalty Runs',
};

interface PersistedMatchPhase {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  targetRuns?: number;
  superOverRound: number;
  firstInningsSummary: InningsSummarySnapshot | null;
  firstInningsBatters?: Record<string, import('../utils/cricketEngine').BatterStats>;
  firstInningsBowlers?: Record<string, import('../utils/cricketEngine').BowlerStats>;
  finalizedResult?: string;
}

type MobileWorkspaceTab = 'score' | 'scorecard' | 'queue' | 'obs';

function orderSquadBySelection(
  squad: Player[],
  playingXI?: string[],
  battingOrder?: string[]
): Player[] {
  const priority = battingOrder?.length ? battingOrder : playingXI;
  if (!priority || priority.length === 0) return squad;
  const byId = new Map(squad.map((p) => [p.id, p]));
  const ordered: Player[] = [];
  for (const id of priority) {
    const found = byId.get(id);
    if (found) {
      ordered.push(found);
      byId.delete(id);
    }
  }
  for (const rest of byId.values()) {
    ordered.push(rest);
  }
  return ordered;
}

function getCmdStorageKeys(matchId: string, superOverRound: number, inningsNumber: 1 | 2): string[] {
  const phaseKey = `vcl_cmds_${matchId}_so${superOverRound}_inn${inningsNumber}`;
  if (superOverRound === 0) {
    return [phaseKey, `vcl_cmds_${matchId}_inn${inningsNumber}`];
  }
  return [phaseKey];
}

function describeQueuedCommand(cmd: ScoringCommand): string {
  switch (cmd.type) {
    case 'BALL': {
      const wicketSuffix = cmd.isWicket ? ` · Wicket (${cmd.dismissalType ?? 'Out'})` : '';
      if (cmd.extraType === 'NONE') {
        return `Ball · ${cmd.runsBat} run${cmd.runsBat === 1 ? '' : 's'}${wicketSuffix}`;
      }
      if (cmd.extraType === 'DEAD_BALL') {
        return 'Dead Ball';
      }
      if (cmd.extraType === 'PENALTY') {
        return `Penalty Runs · +${Math.max(1, cmd.extraRuns)}`;
      }
      return `${EXTRA_LABEL_MAP[cmd.extraType]} · bat ${cmd.runsBat} + ext ${cmd.extraRuns}${wicketSuffix}`;
    }
    case 'UNDO':
      return 'Undo Last Event';
    case 'EDIT_LAST_BALL':
      return `Edit Last Delivery${cmd.auditNote ? ` (${cmd.auditNote})` : ''}`;
    case 'SWAP_STRIKE':
      return 'Swap Strike';
    case 'CHANGE_STRIKER':
      return `Change Striker -> ${cmd.batterName}`;
    case 'CHANGE_NON_STRIKER':
      return `Change Non-Striker -> ${cmd.batterName}`;
    case 'CHANGE_BOWLER':
      return `Change Bowler -> ${cmd.bowlerName}`;
    case 'END_OVER':
      return 'End Over';
    case 'END_INNINGS':
      return 'End Innings';
  }
}

export const LiveScoringPanel: React.FC<LiveScoringPanelProps> = ({
  match,
  tournament,
  teams,
  players,
  session,
  onBackAdmin,
  onOpenPublicLive,
  onOpenObsOverlay,
  onMatchStateUpdated,
  onMatchResultFinalized,
  onQuickAddPlayer,
}) => {
  const teamA = useMemo(() => teams.find((t) => t.id === match.teamAId), [teams, match.teamAId]);
  const teamB = useMemo(() => teams.find((t) => t.id === match.teamBId), [teams, match.teamBId]);
  const { t } = useLanguage();

  const teamNames = useMemo(
    () => ({
      [match.teamAId]: teamA?.name ?? 'Team A',
      [match.teamBId]: teamB?.name ?? 'Team B',
    }),
    [match.teamAId, match.teamBId, teamA?.name, teamB?.name]
  );

  const phaseStorageKey = `vcl_match_phase_${match.id}`;
  const holdOfflineKey = `vcl_hold_offline_${match.id}`;
  const defaultBatTeamId = match.battingTeamId || match.battingFirstTeamId || match.teamAId;
  const defaultBowlTeamId = defaultBatTeamId === match.teamAId ? match.teamBId : match.teamAId;

  const [initialPhase] = useState<PersistedMatchPhase>(() => {
    try {
      const saved = window.localStorage.getItem(phaseStorageKey);
      if (saved) return JSON.parse(saved) as PersistedMatchPhase;
    } catch {
      // Ignore parse errors
    }
    return {
      inningsNumber: match.inningsNumber ?? 1,
      battingTeamId: defaultBatTeamId,
      bowlingTeamId: defaultBowlTeamId,
      targetRuns: match.targetRuns,
      superOverRound: 0,
      firstInningsSummary: null,
      finalizedResult: match.resultSummary,
    };
  });

  const [inningsNumber, setInningsNumber] = useState<1 | 2>(initialPhase.inningsNumber);
  const [battingTeamId, setBattingTeamId] = useState<string>(initialPhase.battingTeamId);
  const [bowlingTeamId, setBowlingTeamId] = useState<string>(initialPhase.bowlingTeamId);
  const [targetRuns, setTargetRuns] = useState<number | undefined>(initialPhase.targetRuns);
  const [superOverRound, setSuperOverRound] = useState<number>(initialPhase.superOverRound);
  const [firstInningsSummary, setFirstInningsSummary] = useState<InningsSummarySnapshot | null>(
    initialPhase.firstInningsSummary
  );
  const [firstInningsBatters, setFirstInningsBatters] = useState<
    Record<string, import('../utils/cricketEngine').BatterStats> | undefined
  >(initialPhase.firstInningsBatters);
  const [firstInningsBowlers, setFirstInningsBowlers] = useState<
    Record<string, import('../utils/cricketEngine').BowlerStats> | undefined
  >(initialPhase.firstInningsBowlers);
  const [selectedPotmId, setSelectedPotmId] = useState<string>(match.potmPlayerId ?? '');
  const [finalizedResult, setFinalizedResult] = useState<string | undefined>(
    initialPhase.finalizedResult
  );

  useEffect(() => {
    try {
      const payload: PersistedMatchPhase = {
        inningsNumber,
        battingTeamId,
        bowlingTeamId,
        targetRuns,
        superOverRound,
        firstInningsSummary,
        firstInningsBatters,
        firstInningsBowlers,
        finalizedResult,
      };
      window.localStorage.setItem(phaseStorageKey, JSON.stringify(payload));
    } catch {
      // Ignore quota
    }
  }, [
    phaseStorageKey,
    inningsNumber,
    battingTeamId,
    bowlingTeamId,
    targetRuns,
    superOverRound,
    firstInningsSummary,
    firstInningsBatters,
    firstInningsBowlers,
    finalizedResult,
  ]);

  const battingTeam = useMemo(
    () => teams.find((tm) => tm.id === battingTeamId) ?? teamA,
    [teams, battingTeamId, teamA]
  );
  const bowlingTeam = useMemo(
    () => teams.find((tm) => tm.id === bowlingTeamId) ?? teamB,
    [teams, bowlingTeamId, teamB]
  );

  const battingSquad = useMemo(() => {
    const raw = players.filter((p) => p.teamId === battingTeamId);
    const ordered =
      battingTeamId === match.teamAId
        ? orderSquadBySelection(raw, match.teamAPlayingXI, match.battingOrderTeamA)
        : orderSquadBySelection(raw, match.teamBPlayingXI, match.battingOrderTeamB);
    const hasExplicitOrder =
      battingTeamId === match.teamAId
        ? Boolean(match.battingOrderTeamA?.length)
        : Boolean(match.battingOrderTeamB?.length);
    return hasExplicitOrder ? ordered : sortSquadCaptainFirst(ordered, battingTeam?.captainName);
  }, [
    players,
    battingTeamId,
    battingTeam?.captainName,
    match.teamAId,
    match.teamAPlayingXI,
    match.teamBPlayingXI,
    match.battingOrderTeamA,
    match.battingOrderTeamB,
  ]);

  const bowlingSquad = useMemo(() => {
    const raw = players.filter((p) => p.teamId === bowlingTeamId);
    const ordered =
      bowlingTeamId === match.teamAId
        ? orderSquadBySelection(raw, match.teamAPlayingXI)
        : orderSquadBySelection(raw, match.teamBPlayingXI);
    return sortBowlingSquadCaptainFirst(ordered, bowlingTeam?.captainName);
  }, [
    players,
    bowlingTeamId,
    bowlingTeam?.captainName,
    match.teamAId,
    match.teamAPlayingXI,
    match.teamBPlayingXI,
  ]);

  const bowlingTeamBowlerCount = useMemo(
    () => countTeamBowlers(bowlingSquad, bowlingTeamId),
    [bowlingSquad, bowlingTeamId]
  );

  const config: EngineMatchConfig = useMemo(() => {
    const s1 = battingSquad[0] ?? {
      id: `${battingTeamId}-unset-1`,
      name: '',
    };
    const s2 = battingSquad[1] ?? {
      id: `${battingTeamId}-unset-2`,
      name: '',
    };
    const b1 = bowlingSquad[0] ?? {
      id: `${bowlingTeamId}-unset-1`,
      name: '',
    };

    if (superOverRound > 0) {
      return createSuperOverConfig({
        matchId: match.id,
        superOverRound,
        inningsNumber,
        battingTeamId,
        bowlingTeamId,
        targetRuns,
        initialStriker: { id: s1.id, name: s1.name },
        initialNonStriker: { id: s2.id, name: s2.name },
        initialBowler: { id: b1.id, name: b1.name },
      });
    }

    const maxWickets =
      battingSquad.length >= 5 && battingSquad.length < 11 ? battingSquad.length - 1 : 10;

    return {
      matchId: match.id,
      oversPerInnings: match.overs,
      maxWickets,
      inningsNumber,
      battingTeamId,
      bowlingTeamId,
      targetRuns,
      initialStriker: { id: s1.id, name: s1.name },
      initialNonStriker: { id: s2.id, name: s2.name },
      initialBowler: { id: b1.id, name: b1.name },
    };
  }, [
    match.id,
    match.overs,
    inningsNumber,
    superOverRound,
    battingTeamId,
    bowlingTeamId,
    targetRuns,
    teams,
    battingSquad,
    bowlingSquad,
  ]);

  const cmdKeys = useMemo(
    () => getCmdStorageKeys(match.id, superOverRound, inningsNumber),
    [match.id, superOverRound, inningsNumber]
  );
  const storageCmdKey = cmdKeys[0];

  const [commands, setCommands] = useState<ScoringCommand[]>(() => {
    for (const k of cmdKeys) {
      try {
        const saved = window.localStorage.getItem(k);
        if (saved) return JSON.parse(saved) as ScoringCommand[];
      } catch {
        // Ignore
      }
    }
    return [];
  });

  useEffect(() => {
    for (const k of cmdKeys) {
      try {
        const saved = window.localStorage.getItem(k);
        if (saved) {
          setCommands(JSON.parse(saved) as ScoringCommand[]);
          return;
        }
      } catch {
        // Ignore
      }
    }
    setCommands([]);
  }, [cmdKeys]);

  const engineState = useMemo(() => {
    const rawState =
      commands.length === 0 ? createInitialEngineState(config) : replayScoringHistory(config, commands);

    const playerNameById = new Map<string, string>();
    for (const p of players) {
      const trimmed = p.name?.trim();
      if (trimmed) playerNameById.set(p.id, trimmed);
    }

    let patchedBatters: typeof rawState.batters | null = null;
    for (const [id, b] of Object.entries(rawState.batters)) {
      if (b.name?.trim()) continue;
      let resolvedName = playerNameById.get(id) ?? '';
      if (!resolvedName && id.endsWith('-unset-1') && b.runs === 0 && b.balls === 0 && battingSquad[0]?.name?.trim()) {
        resolvedName = battingSquad[0].name.trim();
      } else if (!resolvedName && id.endsWith('-unset-2') && b.runs === 0 && b.balls === 0 && battingSquad[1]?.name?.trim()) {
        resolvedName = battingSquad[1].name.trim();
      }
      if (resolvedName) {
        if (!patchedBatters) patchedBatters = { ...rawState.batters };
        patchedBatters[id] = { ...b, name: resolvedName };
      }
    }

    let patchedBowlers: typeof rawState.bowlers | null = null;
    for (const [id, bw] of Object.entries(rawState.bowlers)) {
      if (bw.name?.trim()) continue;
      let resolvedName = playerNameById.get(id) ?? '';
      if (!resolvedName && id.endsWith('-unset-1') && bw.legalBalls === 0 && bw.runsConceded === 0 && bowlingSquad[0]?.name?.trim()) {
        resolvedName = bowlingSquad[0].name.trim();
      }
      if (resolvedName) {
        if (!patchedBowlers) patchedBowlers = { ...rawState.bowlers };
        patchedBowlers[id] = { ...bw, name: resolvedName };
      }
    }

    if (!patchedBatters && !patchedBowlers) return rawState;
    return {
      ...rawState,
      ...(patchedBatters ? { batters: patchedBatters } : {}),
      ...(patchedBowlers ? { bowlers: patchedBowlers } : {}),
    };
  }, [config, commands, players, battingSquad, bowlingSquad]);

  const matchOutcome = useMemo(() => {
    if (inningsNumber !== 2 || !engineState.inningsCompleted) return null;
    const inn1: InningsSummarySnapshot = firstInningsSummary ?? {
      inningsNumber: 1,
      battingTeamId: bowlingTeamId,
      bowlingTeamId: battingTeamId,
      runs: Math.max(0, (targetRuns ?? engineState.runs + 1) - 1),
      wickets: 0,
      legalBalls: 0,
      oversDisplay: '0.0',
      isSuperOver: superOverRound > 0,
      superOverRound,
    };
    return computeMatchOutcome({
      firstInnings: inn1,
      secondInnings: engineState,
      teamNames,
      maxWickets: engineState.maxWickets,
      isSuperOver: superOverRound > 0,
    });
  }, [
    inningsNumber,
    engineState,
    firstInningsSummary,
    bowlingTeamId,
    battingTeamId,
    targetRuns,
    teamNames,
    superOverRound,
  ]);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [holdOffline, setHoldOffline] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(holdOfflineKey) === '1';
    } catch {
      return false;
    }
  });
  const effectiveOnline = isOnline && !holdOffline;

  const [queueItems, setQueueItems] = useState<QueuedScoringEvent[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);
  const versionRef = useRef<number>(1);
  const lastAutoSyncedIdentityRef = useRef<string>('');
  const latestStateRef = useRef(engineState);
  latestStateRef.current = engineState;

  const [mobileTab, setMobileTab] = useState<MobileWorkspaceTab>('score');

  const [extraModal, setExtraModal] = useState<Exclude<ExtraType, 'NONE' | 'DEAD_BALL'> | null>(
    null
  );
  const [extraBonusRuns, setExtraBonusRuns] = useState<number>(0);

  const [wicketModalOpen, setWicketModalOpen] = useState(false);
  const [dismissalType, setDismissalType] = useState<DismissalType>('Caught');
  const [dismissedEnd, setDismissedEnd] = useState<'STRIKER' | 'NON_STRIKER'>('STRIKER');
  const [wicketExtraType, setWicketExtraType] = useState<
    'NONE' | 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE'
  >('NONE');
  const [wicketExtraRuns, setWicketExtraRuns] = useState<number>(0);
  const [nextBatterChoice, setNextBatterChoice] = useState<string>('');
  const [customNextBatter, setCustomNextBatter] = useState<string>('');
  const [wicketRuns, setWicketRuns] = useState<number>(0);

  const [playerModal, setPlayerModal] = useState<'STRIKER' | 'NON_STRIKER' | 'BOWLER' | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');
  const [customPlayerName, setCustomPlayerName] = useState<string>('');
  const [customPlayerRole, setCustomPlayerRole] = useState<PlayerRole>('Bowler');
  const lastPromptedOverRef = useRef<number | null>(null);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editRunsBat, setEditRunsBat] = useState(0);
  const [editExtraType, setEditExtraType] = useState<ExtraType>('NONE');
  const [editExtraRuns, setEditExtraRuns] = useState(0);
  const [editIsWicket, setEditIsWicket] = useState(false);
  const [editDismissalType, setEditDismissalType] = useState<DismissalType>('Caught');
  const [editAuditNote, setEditAuditNote] = useState('');

  const [ledgerTab, setLedgerTab] = useState<'scorecard' | 'overs' | 'audit'>('scorecard');

  const [confirmAction, setConfirmAction] = useState<
    null | 'END_OVER_EARLY' | 'END_INNINGS' | 'FINALIZE_WIN' | 'FINALIZE_TIE'
  >(null);
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState<string>(
    initialPhase.targetRuns !== undefined ? String(initialPhase.targetRuns) : ''
  );

  // Close active modals / inline confirmations with Escape key for keyboard accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (extraModal) setExtraModal(null);
      else if (wicketModalOpen) setWicketModalOpen(false);
      else if (playerModal) setPlayerModal(null);
      else if (editModalOpen) setEditModalOpen(false);
      else if (editingTarget) setEditingTarget(false);
      else if (confirmAction) setConfirmAction(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmAction, editModalOpen, editingTarget, extraModal, playerModal, wicketModalOpen]);

  const [broadcastSettings, setBroadcastSettings] = useState<BroadcastSettingsDoc>(() => {
    return (
      readLocalBroadcastSettings(match.id) ?? {
        layoutMode: '16:9',
        activeOverlayGraphic: 'NONE',
        showSponsorBanner: true,
        overlayTheme: 'prime-broadcast',
      }
    );
  });
  const broadcastSettingsRef = useRef<BroadcastSettingsDoc>(broadcastSettings);
  const autoBroadcastTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    broadcastSettingsRef.current = broadcastSettings;
  }, [broadcastSettings]);

  useEffect(() => {
    return () => {
      if (autoBroadcastTimerRef.current !== undefined) {
        window.clearTimeout(autoBroadcastTimerRef.current);
      }
    };
  }, []);

  const toggleHoldOffline = () => {
    const next = !holdOffline;
    setHoldOffline(next);
    try {
      window.localStorage.setItem(holdOfflineKey, next ? '1' : '0');
    } catch {
      // Ignore
    }
    if (next) {
      setSyncBanner('Offline hold enabled. Events will queue durably in IndexedDB.');
    }
  };

  const refreshQueue = useCallback(async () => {
    try {
      const items = await listMatchQueueEvents(match.id);
      setQueueItems(items);
    } catch {
      // IndexedDB unavailable
    }
  }, [match.id]);

  // Recover any stale SYNCING events from interrupted reload on mount
  useEffect(() => {
    void (async () => {
      try {
        await recoverStaleSyncingEvents(match.id);
      } catch {
        // IndexedDB unavailable
      } finally {
        await refreshQueue();
      }
    })();
  }, [match.id, refreshQueue]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setSyncBanner('Connection lost: Scoring events are safely queued in IndexedDB.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncNow = useCallback(
    async (
      latestState?: typeof engineState,
      options?: {
        finalizedResultSummary?: string;
        forceCompleted?: boolean;
        fromReconnect?: boolean;
        pendingEnqueue?: Promise<unknown>;
      }
    ) => {
      const activeState = latestState ?? latestStateRef.current;
      const version = versionRef.current + 1;
      versionRef.current = version;

      const isTiedAwaitingSuperOver =
        activeState.inningsCompleted &&
        activeState.inningsNumber === 2 &&
        activeState.targetRuns !== undefined &&
        activeState.runs === activeState.targetRuns - 1 &&
        !options?.forceCompleted &&
        !options?.finalizedResultSummary;

      const matchCompleted =
        options?.forceCompleted ??
        (activeState.inningsCompleted &&
          activeState.inningsNumber === 2 &&
          !isTiedAwaitingSuperOver);

      const scoreStateDoc = engineStateToScoreStateDoc(activeState, version, {
        matchCompleted,
      });

      const sName = activeState.batters[activeState.strikerId]?.name?.trim() ?? '';
      const nsName = activeState.batters[activeState.nonStrikerId]?.name?.trim() ?? '';
      const bwName = activeState.bowlers[activeState.bowlerId]?.name?.trim() ?? '';
      if (sName || nsName || bwName) {
        lastAutoSyncedIdentityRef.current = [
          match.id,
          activeState.inningsNumber,
          activeState.runs,
          activeState.wickets,
          activeState.legalBalls,
          sName,
          nsName,
          bwName,
        ].join('|');
      }

      // 1. Instant 0ms local broadcast (BroadcastChannel + localStorage) for same-device OBS
      saveLocalLiveSnapshot(match.id, {
        scoreState: scoreStateDoc,
        engineState: activeState,
        updatedAtIso: new Date().toISOString(),
      });
      onMatchStateUpdated?.(match.id, scoreStateDoc);

      if (!effectiveOnline) {
        setSyncBanner('Offline: Scoring events saved in IndexedDB and will sync automatically when online.');
        if (options?.pendingEnqueue) await options.pendingEnqueue.catch(() => undefined);
        await refreshQueue();
        return;
      }

      if (!auth.currentUser || session?.isLocalPreview) {
        if (options?.pendingEnqueue) await options.pendingEnqueue.catch(() => undefined);
        await refreshQueue();
        return;
      }

      // Mark match known in cache once loaded from Firestore so we skip redundant getDoc checks
      if (match.published === true) {
        markMatchExistsInFirestore(match.id);
      }

      setSyncing(true);
      try {
        const existsInCloud = await matchExistsInFirestore(match.id);
        if (!existsInCloud) {
          setSyncBanner(
            'Sample/local match is not saved in Cloud Firestore yet. Events stay safely queued in IndexedDB.'
          );
          return;
        }

        // 2. FAST PATH: Immediately dispatch live score_state/current onto the Firestore wire
        // BEFORE waiting for getIdToken(), App Check, IndexedDB enqueue, innings, deliveries, or API flush!
        let livePublishErr: unknown = null;
        const scorePublishPromise = publishLiveScoreState(
          match.id,
          scoreStateDoc,
          options?.finalizedResultSummary ?? finalizedResult
        ).catch((err) => {
          livePublishErr = err;
        });

        // 3. Fire innings & latest delivery writes in parallel (never blocking score_state/current!)
        const inningsDocId =
          activeState.superOverRound > 0
            ? `so-${activeState.superOverRound}-${activeState.inningsNumber}`
            : String(activeState.inningsNumber);
        const inningsPublishPromise = publishInningsDoc(
          match.id,
          {
            inningsNumber: activeState.inningsNumber,
            battingTeamId: activeState.battingTeamId,
            bowlingTeamId: activeState.bowlingTeamId,
            runs: activeState.runs,
            wickets: activeState.wickets,
            legalBalls: activeState.legalBalls,
            oversDisplay: activeState.oversDisplay,
            status: activeState.inningsCompleted ? 'COMPLETED' : 'IN_PROGRESS',
          },
          inningsDocId
        ).catch((err) => {
          if (!livePublishErr) livePublishErr = err;
        });

        const latestDelivery = activeState.deliveries[activeState.deliveries.length - 1];
        const deliveryPublishPromise = latestDelivery
          ? publishDeliveryDoc(match.id, {
              deliveryId: latestDelivery.deliveryId,
              eventId: latestDelivery.eventId,
              inningsNumber: latestDelivery.inningsNumber,
              overNumber: latestDelivery.overNumber,
              ballInOver: latestDelivery.ballInOver,
              strikerName: latestDelivery.strikerName.trim() || 'Batter',
              nonStrikerName: latestDelivery.nonStrikerName.trim() || 'Batter',
              bowlerName: latestDelivery.bowlerName.trim() || 'Bowler',
              runsBat: latestDelivery.runsBat,
              extraType: latestDelivery.extraType,
              extraRuns: latestDelivery.extraRuns,
              isLegalDelivery: latestDelivery.isLegalDelivery,
              isWicket: latestDelivery.isWicket,
              dismissalType: latestDelivery.dismissalType,
              label: latestDelivery.label,
            }).catch((err) => {
              if (!livePublishErr) livePublishErr = err;
            })
          : Promise.resolve();

        // Prepare token/headers & wait for local IndexedDB enqueue in parallel with score publish
        const [idToken, appCheckHeaders] = await Promise.all([
          auth.currentUser.getIdToken(),
          getAppCheckHeaders(),
          scorePublishPromise,
          options?.pendingEnqueue ? options.pendingEnqueue.catch(() => undefined) : Promise.resolve(),
        ]);

        if (livePublishErr) {
          setSyncBanner(
            livePublishErr instanceof Error
              ? livePublishErr.message
              : 'Live score publish failed. Check Firestore permissions.'
          );
        }

        const deliveryByEventId = new Map(activeState.deliveries.map((d) => [d.eventId, d]));

        const [result] = await Promise.all([
          flushMatchQueueSequentially(match.id, async (queuedItem) => {
            const matchedDelivery = deliveryByEventId.get(queuedItem.eventId);
            const deliveryPayload = matchedDelivery
              ? {
                  deliveryId: matchedDelivery.deliveryId,
                  eventId: matchedDelivery.eventId,
                  inningsNumber: matchedDelivery.inningsNumber,
                  overNumber: matchedDelivery.overNumber,
                  ballInOver: matchedDelivery.ballInOver,
                  strikerName: matchedDelivery.strikerName,
                  nonStrikerName: matchedDelivery.nonStrikerName,
                  bowlerName: matchedDelivery.bowlerName,
                  runsBat: matchedDelivery.runsBat,
                  extraType: matchedDelivery.extraType,
                  extraRuns: matchedDelivery.extraRuns,
                  isLegalDelivery: matchedDelivery.isLegalDelivery,
                  isWicket: matchedDelivery.isWicket,
                  ...(matchedDelivery.dismissalType
                    ? { dismissalType: matchedDelivery.dismissalType }
                    : {}),
                  label: matchedDelivery.label,
                }
              : undefined;
            const payloadBody = deliveryPayload
              ? { ...queuedItem.command, delivery: deliveryPayload }
              : queuedItem.command;

            let serverRes: Response | null = null;
            try {
              serverRes = await fetch(`/api/matches/${encodeURIComponent(match.id)}/score-events`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${idToken}`,
                  ...appCheckHeaders,
                },
                body: JSON.stringify(payloadBody),
              });
            } catch {
              serverRes = null;
            }

            if (serverRes?.ok) {
              const ackJson = await serverRes.json().catch(() => ({}));
              return { ok: true, deduplicated: Boolean(ackJson.deduplicated) };
            }

            const payload = serverRes ? await serverRes.json().catch(() => ({})) : {};
            const errMsg = String(payload.error || '');
            const isRestFallbackEligible =
              !serverRes ||
              serverRes.status === 404 ||
              serverRes.status >= 500 ||
              payload.restError === true ||
              errMsg.includes('start a scoring transaction') ||
              errMsg.includes('Firestore rejected scoring event');

            if (isRestFallbackEligible) {
              try {
                const txRes = await commitScoringEventTransaction(
                  match.id,
                  queuedItem.command,
                  deliveryPayload
                );
                return { ok: true, deduplicated: txRes.deduplicated };
              } catch (txErr) {
                return {
                  ok: false,
                  retryable: false,
                  error:
                    txErr instanceof Error
                      ? txErr.message
                      : errMsg || 'Firestore transaction rejected event.',
                };
              }
            }

            if (!serverRes) {
              return {
                ok: false,
                retryable: true,
                error: errMsg || 'Network error while verifying event.',
              };
            }
            const isRetryable =
              serverRes.status === 408 || serverRes.status === 429 || serverRes.status >= 500;
            return {
              ok: false,
              retryable: isRetryable,
              error: errMsg || `HTTP ${serverRes.status} rejected event`,
            };
          }),
          inningsPublishPromise,
          deliveryPublishPromise,
        ]);

        if (result.failedCount > 0) {
          setSyncBanner(`${result.failedCount} event(s) failed verification. Review Queue tab to retry.`);
        } else if (result.remainingPending > 0) {
          setSyncBanner(`${result.remainingPending} event(s) still queued; waiting for stable connection.`);
        } else if (result.syncedCount > 0) {
          setSyncBanner(
            options?.fromReconnect
              ? `Reconnected: synced ${result.syncedCount} queued event(s) sequentially.`
              : `Synced ${result.syncedCount} scoring event(s) to Cloud Firestore.`
          );
        }
      } catch (err) {
        setSyncBanner(err instanceof Error ? err.message : 'Sync paused due to connectivity.');
      } finally {
        setSyncing(false);
        await refreshQueue();
      }
    },
    [
      effectiveOnline,
      finalizedResult,
      match.id,
      match.published,
      onMatchStateUpdated,
      refreshQueue,
      session?.isLocalPreview,
    ]
  );

  // Automatic reconnection sync when online returns, hold is released, or mobile screen wakes
  useEffect(() => {
    if (!effectiveOnline || !auth.currentUser || session?.isLocalPreview) return;

    const triggerReconnectSync = async () => {
      try {
        await recoverStaleSyncingEvents(match.id);
        const items = await listMatchQueueEvents(match.id);
        const hasPending = items.some((item) => item.status === 'PENDING');
        if (hasPending && (await matchExistsInFirestore(match.id))) {
          await syncNow(latestStateRef.current, { fromReconnect: true });
        }
      } catch {
        // IndexedDB or network unavailable
      }
    };

    void triggerReconnectSync();

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        void triggerReconnectSync();
      }
    };

    window.addEventListener('focus', handleResume);
    document.addEventListener('visibilitychange', handleResume);
    return () => {
      window.removeEventListener('focus', handleResume);
      document.removeEventListener('visibilitychange', handleResume);
    };
  }, [effectiveOnline, match.id, session?.isLocalPreview, syncNow]);

  // Auto-sync real striker/non-striker/bowler names to OBS overlay & Firestore when opening a match
  // or when squad players finish loading asynchronously (guarded against duplicate writes).
  useEffect(() => {
    const sName = engineState.batters[engineState.strikerId]?.name?.trim() ?? '';
    const nsName = engineState.batters[engineState.nonStrikerId]?.name?.trim() ?? '';
    const bwName = engineState.bowlers[engineState.bowlerId]?.name?.trim() ?? '';
    if (!sName && !nsName && !bwName) return;

    const identityKey = [
      match.id,
      engineState.inningsNumber,
      engineState.runs,
      engineState.wickets,
      engineState.legalBalls,
      sName,
      nsName,
      bwName,
    ].join('|');
    if (lastAutoSyncedIdentityRef.current === identityKey) return;
    lastAutoSyncedIdentityRef.current = identityKey;

    void syncNow(engineState);
  }, [engineState, match.id, syncNow]);

  const dispatchCommand = async (cmd: ScoringCommand) => {
    const nextCommands = [...commands, cmd];
    const nextState = replayScoringHistory(config, nextCommands);

    // Stamp identity synchronously BEFORE setCommands so the auto-sync useEffect
    // never fires a duplicate overlapping syncNow() call for the same ball.
    const nextSName = nextState.batters[nextState.strikerId]?.name?.trim() ?? '';
    const nextNsName = nextState.batters[nextState.nonStrikerId]?.name?.trim() ?? '';
    const nextBwName = nextState.bowlers[nextState.bowlerId]?.name?.trim() ?? '';
    if (nextSName || nextNsName || nextBwName) {
      lastAutoSyncedIdentityRef.current = [
        match.id,
        nextState.inningsNumber,
        nextState.runs,
        nextState.wickets,
        nextState.legalBalls,
        nextSName,
        nextNsName,
        nextBwName,
      ].join('|');
    }

    setCommands(nextCommands);
    try {
      window.localStorage.setItem(storageCmdKey, JSON.stringify(nextCommands));
    } catch {
      // Ignore quota
    }

    // Start IndexedDB enqueue without blocking the instant BroadcastChannel / Firestore score publish!
    const pendingEnqueue = enqueueScoringEvent(match.id, cmd).catch(() => undefined);

    await syncNow(nextState, { pendingEnqueue });

    // Auto-show Innings Break broadcast card when 1st innings ends
    if (nextState.inningsCompleted && nextState.inningsNumber === 1) {
      void handleBroadcastUpdate({ activeOverlayGraphic: 'INNINGS_BREAK' });
    } else if (nextState.inningsCompleted && nextState.inningsNumber === 2 && firstInningsSummary) {
      // Automatically display Champion Winner Card + Fireworks celebration on the winning ball
      const teamNameMap: Record<string, string> = {};
      if (teamA) teamNameMap[teamA.id] = teamA.name;
      if (teamB) teamNameMap[teamB.id] = teamB.name;
      const outcome = computeMatchOutcome({
        firstInnings: firstInningsSummary,
        secondInnings: nextState,
        teamNames: teamNameMap,
        maxWickets: nextState.maxWickets,
      });
      if (outcome.status === 'COMPLETED' || outcome.status === 'TIED_SUPER_OVER_REQUIRED') {
        const winEventId = `auto-win-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        const delayMs =
          cmd.type === 'BALL' &&
          (cmd.runsBat === 4 || cmd.runsBat === 6 || cmd.isWicket)
            ? 2400
            : 250;
        if (autoBroadcastTimerRef.current !== undefined) {
          window.clearTimeout(autoBroadcastTimerRef.current);
        }
        autoBroadcastTimerRef.current = window.setTimeout(() => {
          autoBroadcastTimerRef.current = undefined;
          void handleBroadcastUpdate({
            activeOverlayGraphic: 'RESULT',
            manualAnimationEventId: winEventId,
            manualAnimationType: 'MATCH_RESULT',
          });
        }, delayMs);
      }
    } else if (cmd.type === 'BALL' && cmd.isWicket && cmd.nextBatterName && !nextState.inningsCompleted) {
      // Show WICKET first, then automatically display New Batter summary card 3.8s later
      const nbEventId = `auto-nb-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const nbPlayerId = cmd.nextBatterId;
      if (autoBroadcastTimerRef.current !== undefined) {
        window.clearTimeout(autoBroadcastTimerRef.current);
      }
      autoBroadcastTimerRef.current = window.setTimeout(() => {
        autoBroadcastTimerRef.current = undefined;
        void handleBroadcastUpdate({
          manualAnimationEventId: nbEventId,
          manualAnimationType: 'NEW_BATTER',
          ...(nbPlayerId ? { spotlightPlayerId: nbPlayerId } : {}),
        });
      }, 3800);
    }
  };

  const handleRunTap = (runs: number) => {
    if (engineState.needsNewBowler && !engineState.inningsCompleted && !finalizedResult) {
      setCustomPlayerRole('Bowler');
      setPlayerModal('BOWLER');
      return;
    }
    const cmd: BallEventInput = {
      eventId: generateUniqueEventId(),
      type: 'BALL',
      runsBat: runs,
      extraType: 'NONE',
      extraRuns: 0,
      isWicket: false,
      clientTimestamp: new Date().toISOString(),
    };
    void dispatchCommand(cmd);
  };

  const handleDeadBall = () => {
    if (engineState.needsNewBowler && !engineState.inningsCompleted && !finalizedResult) {
      setCustomPlayerRole('Bowler');
      setPlayerModal('BOWLER');
      return;
    }
    const cmd: BallEventInput = {
      eventId: generateUniqueEventId(),
      type: 'BALL',
      runsBat: 0,
      extraType: 'DEAD_BALL',
      extraRuns: 0,
      isWicket: false,
      clientTimestamp: new Date().toISOString(),
    };
    void dispatchCommand(cmd);
  };

  const handleConfirmExtra = () => {
    if (!extraModal) return;
    const isNoBall = extraModal === 'NO_BALL';
    const isPenalty = extraModal === 'PENALTY';
    const cmd: BallEventInput = {
      eventId: generateUniqueEventId(),
      type: 'BALL',
      runsBat: isNoBall ? extraBonusRuns : 0,
      extraType: extraModal,
      extraRuns: isNoBall
        ? 0
        : isPenalty
          ? Math.max(1, extraBonusRuns || 5)
          : extraModal === 'BYE' || extraModal === 'LEG_BYE'
            ? Math.max(1, extraBonusRuns)
            : extraBonusRuns,
      isWicket: false,
      clientTimestamp: new Date().toISOString(),
    };
    setExtraModal(null);
    setExtraBonusRuns(0);
    void dispatchCommand(cmd);
  };

  const handleConfirmWicket = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenPlayer = battingSquad.find((p) => p.id === nextBatterChoice);
    const nextId = chosenPlayer
      ? chosenPlayer.id
      : customNextBatter.trim()
        ? `custom-${Date.now()}`
        : undefined;
    const nextName = chosenPlayer ? chosenPlayer.name : customNextBatter.trim() || undefined;

    const dismissedBatterId =
      dismissedEnd === 'NON_STRIKER' ? engineState.nonStrikerId : engineState.strikerId;

    const safeBatRuns =
      wicketExtraType === 'NONE' || wicketExtraType === 'NO_BALL' ? wicketRuns : 0;

    const cmd: BallEventInput = {
      eventId: generateUniqueEventId(),
      type: 'BALL',
      runsBat: safeBatRuns,
      extraType: wicketExtraType,
      extraRuns: wicketExtraType === 'NONE' ? 0 : wicketExtraRuns,
      isWicket: true,
      dismissalType,
      dismissedBatterId,
      nextBatterId: nextId,
      nextBatterName: nextName,
      clientTimestamp: new Date().toISOString(),
    };
    setWicketModalOpen(false);
    setWicketRuns(0);
    setWicketExtraType('NONE');
    setWicketExtraRuns(0);
    setCustomNextBatter('');
    setNextBatterChoice('');
    void dispatchCommand(cmd);
  };

  const dispatchPlayerSelection = (
    target: 'STRIKER' | 'NON_STRIKER' | 'BOWLER',
    finalId: string,
    finalName: string
  ) => {
    const ts = new Date().toISOString();
    if (target === 'STRIKER') {
      void dispatchCommand({
        eventId: generateUniqueEventId(),
        type: 'CHANGE_STRIKER',
        batterId: finalId,
        batterName: finalName,
        clientTimestamp: ts,
      });
    } else if (target === 'NON_STRIKER') {
      void dispatchCommand({
        eventId: generateUniqueEventId(),
        type: 'CHANGE_NON_STRIKER',
        batterId: finalId,
        batterName: finalName,
        clientTimestamp: ts,
      });
    } else {
      void dispatchCommand({
        eventId: generateUniqueEventId(),
        type: 'CHANGE_BOWLER',
        bowlerId: finalId,
        bowlerName: finalName,
        clientTimestamp: ts,
      });
    }

    setPlayerModal(null);
    setSelectedPlayerId('');
    setCustomPlayerName('');
  };

  const handleConfirmPlayerChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerModal) return;
    const sourceSquad = playerModal === 'BOWLER' ? bowlingSquad : battingSquad;
    const found = sourceSquad.find((p) => p.id === selectedPlayerId);
    if (found) {
      dispatchPlayerSelection(playerModal, found.id, found.name);
      return;
    }

    const trimmed = customPlayerName.trim();
    if (!trimmed) return;

    const targetTeamId = playerModal === 'BOWLER' ? bowlingTeamId : battingTeamId;
    const newId = onQuickAddPlayer ? `plr-${Date.now()}-${Math.floor(Math.random() * 1000)}` : `custom-${Date.now()}`;
    if (onQuickAddPlayer && targetTeamId) {
      const nextJersey =
        Math.max(
          0,
          ...players.filter((p) => p.teamId === targetTeamId).map((p) => Number(p.jerseyNumber) || 0)
        ) + 1;
      onQuickAddPlayer({
        id: newId,
        name: trimmed,
        teamId: targetTeamId,
        jerseyNumber: nextJersey,
        role: customPlayerRole,
        battingStyle: 'Right-hand bat',
        bowlingStyle: customPlayerRole === 'Bowler' || customPlayerRole === 'All-Rounder' ? 'Right-arm medium' : 'None',
        matches: 0,
        runs: 0,
        wickets: 0,
        strikeRate: 0,
        economy: 0,
      });
    }

    dispatchPlayerSelection(playerModal, newId, trimmed);
  };

  const handleOpenEditLastBall = () => {
    const lastDelivery = engineState.deliveries[engineState.deliveries.length - 1];
    if (!lastDelivery) return;
    setEditRunsBat(lastDelivery.runsBat);
    setEditExtraType(lastDelivery.extraType);
    setEditExtraRuns(
      lastDelivery.extraType === 'WIDE' || lastDelivery.extraType === 'NO_BALL'
        ? Math.max(0, lastDelivery.extraRuns - 1)
        : lastDelivery.extraRuns
    );
    setEditIsWicket(lastDelivery.isWicket);
    setEditDismissalType(lastDelivery.dismissalType ?? 'Caught');
    setEditAuditNote('');
    setEditModalOpen(true);
  };

  const handleConfirmEditLastBall = (e: React.FormEvent) => {
    e.preventDefault();
    setEditModalOpen(false);
    void dispatchCommand({
      eventId: generateUniqueEventId(),
      type: 'EDIT_LAST_BALL',
      patch: {
        runsBat: editExtraType === 'NONE' || editExtraType === 'NO_BALL' ? editRunsBat : 0,
        extraType: editExtraType,
        extraRuns: editExtraRuns,
        isWicket: editExtraType === 'PENALTY' ? false : editIsWicket,
        dismissalType: editIsWicket ? editDismissalType : undefined,
      },
      auditNote: editAuditNote.trim() || undefined,
      clientTimestamp: new Date().toISOString(),
    });
  };

  const handleStartSecondInnings = () => {
    const summary: InningsSummarySnapshot = {
      inningsNumber: 1,
      battingTeamId,
      bowlingTeamId,
      runs: engineState.runs,
      wickets: engineState.wickets,
      legalBalls: engineState.legalBalls,
      oversDisplay: engineState.oversDisplay,
      isSuperOver: superOverRound > 0,
      superOverRound,
    };
    setFirstInningsSummary(summary);
    setFirstInningsBatters(engineState.batters);
    setFirstInningsBowlers(engineState.bowlers);
    const newTarget = engineState.runs + 1;
    const prevBatting = battingTeamId;
    const prevBowling = bowlingTeamId;
    setTargetRuns(newTarget);
    setBattingTeamId(prevBowling);
    setBowlingTeamId(prevBatting);
    setInningsNumber(2);
    setFinalizedResult(undefined);
    void handleBroadcastUpdate({ activeOverlayGraphic: 'NONE' });
  };

  const handleStartSuperOver = () => {
    const nextRound = superOverRound + 1;
    setSuperOverRound(nextRound);
    setInningsNumber(1);
    setTargetRuns(undefined);
    setFirstInningsSummary(null);
    setFirstInningsBatters(undefined);
    setFirstInningsBowlers(undefined);
    setFinalizedResult(undefined);
    setSyncBanner(
      `Super Over ${nextRound > 1 ? `#${nextRound} ` : ''}initialized: 1 Over · Max 2 Wickets.`
    );
  };

  const matchSquadPlayers = useMemo(
    () => players.filter((p) => p.teamId === match.teamAId || p.teamId === match.teamBId),
    [players, match.teamAId, match.teamBId]
  );

  const handleFinalizeResult = async (resultText: string, explicitType?: MatchResultType) => {
    setFinalizedResult(resultText);

    const isRegulationFinal = superOverRound === 0 && firstInningsSummary !== null;
    const inn1MaxWickets = (() => {
      const batLen =
        (firstInningsSummary?.battingTeamId === match.teamAId
          ? players.filter((p) => p.teamId === match.teamAId).length
          : players.filter((p) => p.teamId === match.teamBId).length) || 11;
      return batLen >= 5 && batLen < 11 ? batLen - 1 : 10;
    })();

    const innings1Summary: MatchInningsSummary | undefined = isRegulationFinal && firstInningsSummary
      ? {
          battingTeamId: firstInningsSummary.battingTeamId,
          bowlingTeamId: firstInningsSummary.bowlingTeamId,
          runs: firstInningsSummary.runs,
          wickets: firstInningsSummary.wickets,
          legalBalls: firstInningsSummary.legalBalls,
          scheduledOvers: match.overs,
          isAllOut: firstInningsSummary.wickets >= inn1MaxWickets,
          oversDisplay: firstInningsSummary.oversDisplay,
          maxWickets: inn1MaxWickets,
        }
      : undefined;

    const innings2Summary: MatchInningsSummary | undefined = isRegulationFinal
      ? {
          battingTeamId: engineState.battingTeamId,
          bowlingTeamId: engineState.bowlingTeamId,
          runs: engineState.runs,
          wickets: engineState.wickets,
          legalBalls: engineState.legalBalls,
          scheduledOvers: match.overs,
          isAllOut: engineState.wickets >= engineState.maxWickets,
          oversDisplay: engineState.oversDisplay,
          maxWickets: engineState.maxWickets,
        }
      : undefined;

    const perfMap = new Map<string, MatchPlayerPerformance>();
    const playerTeamLookup = new Map(matchSquadPlayers.map((p) => [p.id, p.teamId]));
    const mergeBatters = (
      battersMap: Record<string, import('../utils/cricketEngine').BatterStats> | undefined,
      teamId: string
    ) => {
      if (!battersMap) return;
      for (const b of Object.values(battersMap)) {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(b.playerId)) continue;
        const resolvedTeamId = playerTeamLookup.get(b.playerId) ?? teamId;
        const prev = perfMap.get(b.playerId);
        if (!prev) {
          perfMap.set(b.playerId, {
            playerId: b.playerId,
            name: b.name.slice(0, 80),
            teamId: resolvedTeamId,
            runs: b.runs,
            balls: b.balls,
            fours: b.fours,
            sixes: b.sixes,
            isOut: b.isOut,
            oversBalls: 0,
            maidens: 0,
            runsConceded: 0,
            wickets: 0,
          });
        } else {
          prev.runs += b.runs;
          prev.balls += b.balls;
          prev.fours += b.fours;
          prev.sixes += b.sixes;
          prev.isOut = prev.isOut || b.isOut;
        }
      }
    };
    const mergeBowlers = (
      bowlersMap: Record<string, import('../utils/cricketEngine').BowlerStats> | undefined,
      teamId: string
    ) => {
      if (!bowlersMap) return;
      for (const bw of Object.values(bowlersMap)) {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(bw.playerId)) continue;
        const resolvedTeamId = playerTeamLookup.get(bw.playerId) ?? teamId;
        const prev = perfMap.get(bw.playerId);
        if (!prev) {
          perfMap.set(bw.playerId, {
            playerId: bw.playerId,
            name: bw.name.slice(0, 80),
            teamId: resolvedTeamId,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            isOut: false,
            oversBalls: bw.legalBalls,
            maidens: bw.maidens,
            runsConceded: bw.runsConceded,
            wickets: bw.wickets,
          });
        } else {
          prev.oversBalls += bw.legalBalls;
          prev.maidens += bw.maidens;
          prev.runsConceded += bw.runsConceded;
          prev.wickets += bw.wickets;
        }
      }
    };

    if (firstInningsSummary) {
      mergeBatters(firstInningsBatters, firstInningsSummary.battingTeamId);
      mergeBowlers(firstInningsBowlers, firstInningsSummary.bowlingTeamId);
    }
    mergeBatters(engineState.batters, engineState.battingTeamId);
    mergeBowlers(engineState.bowlers, engineState.bowlingTeamId);

    const playerPerformances = Array.from(perfMap.values()).slice(0, 30);
    const derivedType: MatchResultType =
      explicitType ??
      (matchOutcome?.winnerTeamId
        ? 'WIN'
        : resultText.toLowerCase().includes('tied')
          ? 'TIE'
          : 'WIN');

    const winnerId =
      derivedType === 'WIN' ? matchOutcome?.winnerTeamId : undefined;
    const loserId =
      winnerId ? (winnerId === match.teamAId ? match.teamBId : match.teamAId) : undefined;

    const chosenPotm = matchSquadPlayers.find((p) => p.id === selectedPotmId);
    const potmPerf = selectedPotmId ? perfMap.get(selectedPotmId) : undefined;
    const potmLabel = chosenPotm
      ? potmPerf
        ? `${chosenPotm.name} (${
            potmPerf.runs > 0 ? `${potmPerf.runs}(${potmPerf.balls})` : `${potmPerf.wickets}/${potmPerf.runsConceded}`
          })`
        : chosenPotm.name
      : match.playerOfMatch;

    const details: MatchCompletionDetailsPayload = {
      resultType: derivedType,
      winnerTeamId: winnerId,
      loserTeamId: loserId,
      resultSummary: resultText,
      playerOfMatch: potmLabel,
      potmPlayerId: chosenPotm?.id,
      innings1Summary,
      innings2Summary,
      playerPerformances,
    };

    onMatchResultFinalized?.(match.id, resultText, details);
    await syncNow(engineState, {
      finalizedResultSummary: resultText,
      forceCompleted: true,
    });
    void handleBroadcastUpdate({
      activeOverlayGraphic: 'RESULT',
      manualAnimationEventId: `final-win-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      manualAnimationType: 'MATCH_RESULT',
    });
    setSyncBanner(`Match result saved & Winner Card triggered: ${resultText}`);
  };

  const handleBroadcastUpdate = async (patch: Partial<BroadcastSettingsDoc>) => {
    const next = { ...broadcastSettingsRef.current, ...patch };
    broadcastSettingsRef.current = next;
    setBroadcastSettings(next);
    saveLocalBroadcastSettings(match.id, next);
    if (auth.currentUser && !session?.isLocalPreview && effectiveOnline) {
      try {
        await updateBroadcastSettingsDoc(match.id, next);
      } catch (err) {
        setSyncBanner(err instanceof Error ? err.message : 'Broadcast settings update failed.');
      }
    }
  };

  const handleRetryFailed = async () => {
    await retryFailedMatchEvents(match.id);
    await refreshQueue();
    await syncNow();
  };

  const handleRetrySingleEvent = async (eventId: string) => {
    await retrySingleFailedEvent(eventId);
    await refreshQueue();
    await syncNow();
  };

  const queueStats = useMemo(() => summarizeQueueItems(queueItems), [queueItems]);
  const currentOverDeliveries = useMemo(
    () => engineState.currentOverBalls ?? [],
    [engineState.currentOverBalls]
  );
  const preMatchReadiness = useMemo(() => {
    const teamAPlayers = players.filter((p) => p.teamId === match.teamAId);
    const teamBPlayers = players.filter((p) => p.teamId === match.teamBId);
    const teamACount = match.teamAPlayingXI?.length || teamAPlayers.length;
    const teamBCount = match.teamBPlayingXI?.length || teamBPlayers.length;
    return evaluatePreMatchReadiness(
      teamACount,
      teamBCount,
      match.tossWinnerTeamId,
      match.tossDecision,
      2,
      countTeamBowlers(teamAPlayers, match.teamAId),
      countTeamBowlers(teamBPlayers, match.teamBId),
      MIN_BOWLERS_PER_TEAM
    );
  }, [match.teamAId, match.teamAPlayingXI, match.teamBId, match.teamBPlayingXI, match.tossDecision, match.tossWinnerTeamId, players]);
  const preMatchLocked =
    match.status === 'UPCOMING' && commands.length === 0 && !preMatchReadiness.readyToGoLive;
  const bowlerSelectionRequired = Boolean(
    engineState.needsNewBowler && !engineState.inningsCompleted && !finalizedResult
  );

  useEffect(() => {
    if (!bowlerSelectionRequired || preMatchLocked) {
      if (!engineState.needsNewBowler) {
        lastPromptedOverRef.current = null;
      }
      return;
    }
    const completedOvers = Math.floor(engineState.legalBalls / 6);
    if (completedOvers > 0 && lastPromptedOverRef.current !== completedOvers) {
      lastPromptedOverRef.current = completedOvers;
      setCustomPlayerRole('Bowler');
      setSelectedPlayerId('');
      setCustomPlayerName('');
      setPlayerModal('BOWLER');
    }
  }, [bowlerSelectionRequired, preMatchLocked, engineState.needsNewBowler, engineState.legalBalls]);

  const striker = engineState.batters[engineState.strikerId];
  const nonStriker = engineState.batters[engineState.nonStrikerId];
  const bowler = engineState.bowlers[engineState.bowlerId];
  const totalExtras = getTotalExtras(engineState.extras);
  const canUndo = useMemo(
    () => commands.some((c) => c.type === 'BALL' || c.type === 'END_INNINGS'),
    [commands]
  );

  const attentionQueueCount = queueStats.pending + queueStats.failed;

  const formatRules = useMemo(
    () => getFormatRules(match.ballType, engineState.oversPerInnings),
    [match.ballType, engineState.oversPerInnings]
  );
  const permittedDismissals = useMemo(
    () => getPermittedDismissals(formatRules),
    [formatRules]
  );
  const bowlerLimit = useMemo(
    () => checkBowlerOverLimit(bowler?.legalBalls ?? 0, formatRules),
    [bowler?.legalBalls, formatRules]
  );
  const connectionState: 'CONNECTED' | 'RECONNECTING' | 'OFFLINE' = !effectiveOnline
    ? 'OFFLINE'
    : syncing || queueStats.pending > 0
      ? 'RECONNECTING'
      : 'CONNECTED';
  const remainingBallsInInnings = Math.max(
    0,
    engineState.oversPerInnings * 6 - engineState.legalBalls
  );
  const remainingOversDisplay = `${Math.floor(remainingBallsInInnings / 6)}.${remainingBallsInInnings % 6}`;

  const pendingTargetSyncRef = useRef(false);

  const handleSaveCustomTarget = () => {
    const parsed = Number.parseInt(targetInput.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 2000) {
      setSyncBanner('Target must be a valid number between 1 and 2000.');
      return;
    }
    pendingTargetSyncRef.current = true;
    setTargetRuns(parsed);
    setEditingTarget(false);
    setSyncBanner(`Target confirmed: ${parsed} runs.`);
  };

  useEffect(() => {
    if (!pendingTargetSyncRef.current) return;
    pendingTargetSyncRef.current = false;
    void syncNow(engineState);
  }, [engineState, syncNow]);

  const renderQueuePanel = (compactOnDesktop = false) => (
    <section
      aria-label="Offline event synchronization queue"
      className="p-4 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <Database className="w-4 h-4 text-[#00D9FF] shrink-0" />
          <h2 className="font-display text-lg font-bold text-white truncate">
            Offline Sync Queue
          </h2>
        </div>

        <button
          type="button"
          onClick={toggleHoldOffline}
          aria-pressed={holdOffline}
          className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
            holdOffline
              ? 'bg-[#FF8A24] text-[#071426] border-[#FF8A24]'
              : 'bg-[#071426] text-slate-200 border-white/15 hover:border-[#00D9FF]/50'
          }`}
        >
          {holdOffline ? t('resumeOnlineSync') : t('holdOffline')}
        </button>
      </div>

      {/* Durable Queue Counts */}
      <div className="grid grid-cols-3 gap-2 text-center font-mono-tabular">
        <div className="p-2.5 rounded-xl bg-[#071426] border border-white/10">
          <p className="text-[11px] text-slate-400 font-sans">{t('pending')}</p>
          <p data-testid="queue-pending-count" className="text-lg font-bold text-[#FF8A24]">
            {queueStats.pending}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#071426] border border-white/10">
          <p className="text-[11px] text-slate-400 font-sans">{t('synced')}</p>
          <p data-testid="queue-synced-count" className="text-lg font-bold text-[#00D9FF]">
            {queueStats.synced}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#071426] border border-white/10">
          <p className="text-[11px] text-slate-400 font-sans">{t('failed')}</p>
          <p data-testid="queue-failed-count" className="text-lg font-bold text-red-400">
            {queueStats.failed}
          </p>
        </div>
      </div>

      {syncBanner && (
        <p role="status" className="text-xs text-[#00D9FF] bg-[#071426] p-2.5 rounded-lg border border-[#00D9FF]/25">
          {syncBanner}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {queueStats.failed > 0 && (
          <button
            type="button"
            onClick={() => void handleRetryFailed()}
            className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#FF8A24] text-[#071426] text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            {t('retryFailed')}
          </button>
        )}
        <button
          type="button"
          onClick={() => void syncNow()}
          disabled={syncing || !effectiveOnline}
          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-[#071426] text-xs font-semibold text-white hover:border-[#00D9FF]/60 disabled:opacity-45 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing...' : t('syncQueue')}</span>
        </button>
      </div>

      {/* Durable Event Log (Pending/Failed/Synced — never silently deleted) */}
      <div className={`space-y-1.5 overflow-y-auto ${compactOnDesktop ? 'max-h-44' : 'max-h-72'}`}>
        {queueItems.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">
            No events in local IndexedDB queue yet. Every delivery scored is stored here first.
          </p>
        ) : (
          [...queueItems].reverse().map((item) => (
            <div
              key={item.eventId}
              className="p-2.5 rounded-xl bg-[#071426] border border-white/10 text-xs flex items-start justify-between gap-2.5"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 text-[11px]">
                  <span
                    className={`font-semibold ${
                      item.status === 'SYNCED'
                        ? 'text-[#00D9FF]'
                        : item.status === 'FAILED'
                          ? 'text-red-400'
                          : 'text-[#FF8A24]'
                    }`}
                  >
                    {item.status}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono-tabular text-slate-400 truncate">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-slate-100 font-medium truncate">
                  {describeQueuedCommand(item.command)}
                </p>
                {item.lastError && (
                  <p className="text-[11px] text-[#FF8A24] break-words">{item.lastError}</p>
                )}
              </div>

              {item.status === 'FAILED' && (
                <button
                  type="button"
                  onClick={() => void handleRetrySingleEvent(item.eventId)}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#FF8A24]/15 border border-[#FF8A24]/40 text-[#FF8A24] text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  {t('retryEvent')}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );

  const renderLedgerPanel = () => (
    <section className="p-4 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <h2 className="font-display text-lg font-bold text-white">{t('inningsLedger')}</h2>
        <div className="flex items-center gap-1 bg-[#071426] p-1 rounded-lg border border-white/10">
          {(
            [
              ['scorecard', 'Scorecard'],
              ['overs', 'Overs & FoW'],
              ['audit', t('auditHistory')],
            ] as const
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setLedgerTab(tabId)}
              className={`min-h-[36px] px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                ledgerTab === tabId
                  ? 'bg-[#00D9FF] text-[#071426]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {ledgerTab === 'scorecard' && (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-white/10">
                  <th className="py-2 pr-2 font-medium">Batter</th>
                  <th className="py-2 px-2 font-medium text-right">R</th>
                  <th className="py-2 px-2 font-medium text-right">B</th>
                  <th className="py-2 px-2 font-medium text-right">4s</th>
                  <th className="py-2 pl-2 font-medium text-right">6s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 font-mono-tabular">
                {Object.values(engineState.batters).map((b) => (
                  <tr key={b.playerId}>
                    <td className="py-2 pr-2 font-sans text-white">
                      {b.name}
                      {b.playerId === engineState.strikerId && !b.isOut ? ' *' : ''}
                      {b.dismissalText && (
                        <span className="block text-[11px] text-[#FF8A24]">
                          {b.dismissalText}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-white">{b.runs}</td>
                    <td className="py-2 px-2 text-right text-slate-300">{b.balls}</td>
                    <td className="py-2 px-2 text-right text-slate-300">{b.fours}</td>
                    <td className="py-2 pl-2 text-right text-slate-300">{b.sixes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto pt-2 border-t border-white/10">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-white/10">
                  <th className="py-2 pr-2 font-medium">Bowler</th>
                  <th className="py-2 px-1.5 font-medium text-right">O</th>
                  <th className="py-2 px-1.5 font-medium text-right">M</th>
                  <th className="py-2 px-1.5 font-medium text-right">R</th>
                  <th className="py-2 px-1.5 font-medium text-right">W</th>
                  <th className="py-2 pl-1.5 font-medium text-right">Econ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 font-mono-tabular">
                {Object.values(engineState.bowlers).map((bw) => {
                  const oversStr = `${Math.floor(bw.legalBalls / 6)}.${bw.legalBalls % 6}`;
                  const econ =
                    bw.legalBalls > 0
                      ? ((bw.runsConceded * 6) / bw.legalBalls).toFixed(2)
                      : '0.00';
                  return (
                    <tr key={bw.playerId}>
                      <td className="py-2 pr-2 font-sans text-white">
                        {bw.name}
                        {bw.playerId === engineState.bowlerId ? ' *' : ''}
                      </td>
                      <td className="py-2 px-1.5 text-right text-slate-300">{oversStr}</td>
                      <td className="py-2 px-1.5 text-right text-slate-300">{bw.maidens}</td>
                      <td className="py-2 px-1.5 text-right text-slate-300">{bw.runsConceded}</td>
                      <td className="py-2 px-1.5 text-right font-bold text-[#FF8A24]">
                        {bw.wickets}
                      </td>
                      <td className="py-2 pl-1.5 text-right text-[#00D9FF]">{econ}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {ledgerTab === 'overs' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-400">Fall of Wickets</p>
            {engineState.fallOfWickets.length === 0 ? (
              <p className="text-xs text-slate-500">No wickets fallen in this innings.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {engineState.fallOfWickets.map((fow) => (
                  <span
                    key={fow.wicketNumber}
                    className="px-2 py-1 rounded bg-[#071426] border border-white/10 text-[11px] font-mono-tabular text-slate-200"
                  >
                    {fow.wicketNumber}-{fow.score} ({fow.batterName}, {fow.overs})
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-white/10 space-y-2">
            <p className="text-xs font-medium text-slate-400">Over-by-Over</p>
            {engineState.overSummaries.length === 0 ? (
              <p className="text-xs text-slate-500">No deliveries bowled yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {[...engineState.overSummaries].reverse().map((ov) => (
                  <div
                    key={ov.overNumber}
                    className="p-2 rounded bg-[#071426] flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-300">
                      Ov {ov.overNumber} ({ov.bowlerName})
                    </span>
                    <span className="font-mono-tabular text-[#00D9FF]">
                      {ov.balls.join(' ')} = {ov.runs}/{ov.wickets}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {ledgerTab === 'audit' && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <History className="w-3.5 h-3.5 text-[#00D9FF]" />
            <span>Immutable Event & Correction Trail ({engineState.auditHistory.length})</span>
          </div>
          {engineState.auditHistory.length === 0 ? (
            <p className="text-xs text-slate-500">No scoring events recorded yet.</p>
          ) : (
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {[...engineState.auditHistory].reverse().map((aud) => (
                <div
                  key={aud.auditId}
                  className="p-2.5 rounded bg-[#071426] border border-white/10 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-semibold ${
                        aud.action === 'UNDO' || aud.action === 'EDIT_LAST_BALL'
                          ? 'text-[#FF8A24]'
                          : 'text-[#00D9FF]'
                      }`}
                    >
                      {aud.action}
                    </span>
                    <span className="font-mono-tabular text-[10px] text-slate-400">
                      {aud.eventId}
                    </span>
                  </div>
                  <p className="text-slate-200">{aud.summary}</p>
                  {aud.note && <p className="text-[11px] text-slate-400">Note: {aud.note}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );

  const renderBroadcastPanel = () => {
    const liveScoreSnapshot = engineStateToScoreStateDoc(engineState, 1, {
      matchCompleted: Boolean(finalizedResult),
    });
    const inningsList = firstInningsSummary
      ? [
          {
            inningsNumber: firstInningsSummary.inningsNumber,
            battingTeamId: firstInningsSummary.battingTeamId,
            bowlingTeamId: firstInningsSummary.bowlingTeamId,
            runs: firstInningsSummary.runs,
            wickets: firstInningsSummary.wickets,
            legalBalls: firstInningsSummary.legalBalls,
            oversDisplay: firstInningsSummary.oversDisplay,
            status: 'COMPLETED' as const,
          },
        ]
      : [];

    return (
      <BroadcastControlPanel
        match={match}
        tournament={tournament}
        teams={teams}
        players={players}
        session={session}
        scoreState={liveScoreSnapshot}
        inningsDocs={inningsList}
        liveSettings={broadcastSettings}
        onPublishSettings={handleBroadcastUpdate}
        onOpenObsOverlay={onOpenObsOverlay}
        onOpenPublicLive={onOpenPublicLive}
      />
    );
  };

  return (
    <div className="min-h-screen bg-[#071426] text-white flex flex-col">
      {/* Compact Single-Row Mobile Top App Bar (<= 56px, minimal navigation) */}
      <header className="sticky top-0 z-30 h-14 bg-[#071426]/95 backdrop-blur-md border-b border-white/10 px-3 sm:px-6 flex items-center">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackAdmin}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-2.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Admin</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-white truncate leading-tight">
                {teamA?.shortCode ?? 'A'} vs {teamB?.shortCode ?? 'B'}
              </h1>
              <p className="text-[11px] text-slate-300 truncate leading-tight">
                {tournament?.shortCode ?? 'VCL'} ·{' '}
                {superOverRound > 0
                  ? `${t('superOver')}${superOverRound > 1 ? ` #${superOverRound}` : ''}`
                  : `${match.ballType} · ${engineState.oversPerInnings} ov`}{' '}
                ·{' '}
                <span className={engineState.inningsCompleted ? 'text-[#FF8A24]' : 'text-[#00D9FF]'}>
                  {finalizedResult ? 'COMPLETED' : engineState.inningsCompleted ? 'BREAK' : 'LIVE'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:block">
              <LanguageSwitcher />
            </div>

            <button
              type="button"
              onClick={() => setMobileTab('queue')}
              data-testid="connection-status-chip"
              data-connection={connectionState}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap cursor-pointer lg:cursor-default ${
                connectionState === 'CONNECTED'
                  ? 'bg-[#00D9FF]/10 border-[#00D9FF]/35 text-[#00D9FF]'
                  : connectionState === 'RECONNECTING'
                    ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                    : 'bg-[#FF8A24]/15 border-[#FF8A24]/50 text-[#FF8A24]'
              }`}
            >
              {connectionState === 'CONNECTED' ? (
                <Wifi className="w-3.5 h-3.5 shrink-0" />
              ) : connectionState === 'RECONNECTING' ? (
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
              ) : (
                <CloudOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {connectionState === 'CONNECTED'
                  ? t('online')
                  : connectionState === 'RECONNECTING'
                    ? 'Reconnecting'
                    : t('offlineMode')}
              </span>
              {attentionQueueCount > 0 && (
                <span className="font-mono-tabular text-[11px] text-white">
                  · {attentionQueueCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenPublicLive(match.id)}
              className="hidden lg:inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t('publicLive')}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenObsOverlay(match.id)}
              className="hidden lg:inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Tv className="w-3.5 h-3.5" />
              <span>{t('obsOverlay')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 py-3 sm:p-6 space-y-4">
        {/* Compact Offline/Pending Quick Strip on Mobile when attention needed */}
        {(attentionQueueCount > 0 || !effectiveOnline || syncBanner) && mobileTab !== 'queue' && (
          <div
            data-testid="scorer-sync-strip"
            className="px-3 py-2.5 rounded-xl bg-[#10233D] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0 font-mono-tabular">
              <span className="text-slate-300">
                {t('pending')}: <strong className="text-[#FF8A24]">{queueStats.pending}</strong>
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-300">
                {t('synced')}: <strong className="text-[#00D9FF]">{queueStats.synced}</strong>
              </span>
              {queueStats.failed > 0 && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="text-red-400 font-semibold">
                    {t('failed')}: {queueStats.failed}
                  </span>
                </>
              )}
              {syncBanner && (
                <span className="font-sans text-[#00D9FF] break-words">
                  · {syncBanner}
                </span>
              )}
              {queueStats.failed > 0 &&
                (() => {
                  const firstFailed = queueItems.find((q) => q.status === 'FAILED' && q.lastError);
                  return firstFailed?.lastError ? (
                    <span className="font-sans text-[#FF8A24] break-words">
                      · {firstFailed.lastError}
                    </span>
                  ) : null;
                })()}
            </div>

            <div className="flex items-center gap-2">
              {queueStats.failed > 0 && (
                <button
                  type="button"
                  onClick={() => void handleRetryFailed()}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#FF8A24] text-[#071426] font-semibold cursor-pointer"
                >
                  {t('retryFailed')}
                </button>
              )}
              <button
                type="button"
                onClick={() => void syncNow()}
                disabled={syncing || !effectiveOnline}
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/15 text-white hover:bg-white/10 disabled:opacity-45 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Syncing...' : t('syncQueue')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Minimal Mobile 4-Tab Workspace Bar (< lg only, non-sticky so zero sticky bloat) */}
        <nav
          aria-label="Mobile scoring workspace views"
          className="lg:hidden grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#10233D] border border-white/10"
        >
          {(
            [
              ['score', t('navTabScore'), Zap],
              ['scorecard', t('navTabScorecard'), ClipboardList],
              [
                'queue',
                attentionQueueCount > 0 ? `${t('navTabQueue')} (${attentionQueueCount})` : t('navTabQueue'),
                Database,
              ],
              ['obs', t('navTabBroadcast'), Tv],
            ] as const
          ).map(([tabId, label, Icon]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setMobileTab(tabId)}
              className={`min-h-[44px] px-1.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                mobileTab === tabId
                  ? 'bg-[#00D9FF] text-[#071426]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        {/* Primary Score Hero Card (Visible on Desktop OR Mobile Score Tab) */}
        <section
          className={`${mobileTab === 'score' ? 'block' : 'hidden lg:block'} p-4 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 space-y-3.5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {battingTeam && (
                <TeamCrest
                  shortCode={battingTeam.shortCode}
                  primaryColor={battingTeam.primaryColor}
                  secondaryColor={battingTeam.secondaryColor}
                />
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#00D9FF] truncate">
                  {superOverRound > 0
                    ? `Super Over${superOverRound > 1 ? ` #${superOverRound}` : ''} · Innings ${engineState.inningsNumber}`
                    : `Innings ${engineState.inningsNumber}`}{' '}
                  · {battingTeam?.name ?? 'Batting'}
                </p>
                <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
                  <span
                    data-testid="scorer-total-score"
                    className="font-mono-tabular text-4xl sm:text-5xl font-bold text-white tracking-tight"
                  >
                    {engineState.runs}/{engineState.wickets}
                  </span>
                  <span
                    data-testid="scorer-overs"
                    className="font-mono-tabular text-lg sm:text-xl text-slate-300"
                  >
                    ({engineState.oversDisplay} / {engineState.oversPerInnings} ov)
                  </span>
                </div>
              </div>
            </div>

            <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between gap-2 font-mono-tabular">
              <p className="text-sm text-slate-200">
                CRR <strong className="text-[#00D9FF]">{engineState.currentRunRate.toFixed(2)}</strong>
              </p>
              <p className="text-xs text-slate-300">
                {t('partnership')}{' '}
                <strong className="text-white">
                  {engineState.partnershipRuns} ({engineState.partnershipBalls})
                </strong>
              </p>
            </div>
          </div>

          {(engineState.targetRuns !== undefined || totalExtras > 0 || inningsNumber === 2) && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-slate-300">
              <div className="flex flex-wrap items-center gap-2">
                {engineState.targetRuns !== undefined && !editingTarget && (
                  <p className="text-[#FF8A24] font-semibold">
                    Target {engineState.targetRuns} · Need{' '}
                    {Math.max(0, engineState.targetRuns - engineState.runs)} off {remainingBallsInInnings}b ({remainingOversDisplay} ov) · RRR{' '}
                    {engineState.requiredRunRate?.toFixed(2)}
                  </p>
                )}
                {inningsNumber === 2 && !engineState.inningsCompleted && !editingTarget && (
                  <button
                    type="button"
                    data-testid="edit-target-btn"
                    onClick={() => {
                      setTargetInput(String(engineState.targetRuns ?? engineState.runs + 1));
                      setEditingTarget(true);
                    }}
                    className="font-sans px-2 py-0.5 rounded border border-white/15 bg-[#071426] text-[11px] font-medium text-slate-200 hover:border-[#00D9FF]/60 hover:text-[#00D9FF] cursor-pointer"
                  >
                    {engineState.targetRuns !== undefined ? 'Adjust Target' : 'Set Target'}
                  </button>
                )}
                {editingTarget && (
                  <div className="font-sans flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      aria-label="Custom Target Runs"
                      value={targetInput}
                      onChange={(e) => setTargetInput(e.target.value)}
                      className="w-20 min-h-[32px] px-2 rounded-lg bg-[#071426] border border-[#00D9FF]/50 text-xs font-mono-tabular text-white"
                    />
                    <button
                      type="button"
                      data-testid="confirm-target-btn"
                      onClick={handleSaveCustomTarget}
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#00D9FF] text-[#071426] text-[11px] font-bold cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingTarget(false)}
                      className="min-h-[32px] px-2 rounded-lg border border-white/15 text-slate-300 text-[11px] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
              <p className="text-slate-300">
                Extras {totalExtras} (Wd {engineState.extras.wides}, Nb {engineState.extras.noBalls},
                B {engineState.extras.byes}, Lb {engineState.extras.legByes}
                {engineState.extras.penalty > 0 ? `, Pen ${engineState.extras.penalty}` : ''})
              </p>
            </div>
          )}

          {/* Current Over Deliveries Strip (Resets on New Over / New Bowler) */}
          <div
            data-testid="last-six-deliveries"
            className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 flex-wrap"
          >
            <span className="text-xs font-medium text-slate-400 shrink-0">
              {currentOverDeliveries.length === 0 && engineState.legalBalls > 0
                ? `Over ${Math.floor(engineState.legalBalls / 6) + 1} (New Bowler):`
                : 'This Over:'}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {currentOverDeliveries.length === 0 ? (
                <span className="text-xs text-slate-500">{t('awaitingFirstBall')}</span>
              ) : (
                currentOverDeliveries.map((ball, i) => (
                  <span
                    key={`${ball}-${i}`}
                    className={`min-w-8 h-8 px-2 rounded-lg flex items-center justify-center font-mono-tabular text-xs font-bold border ${
                      ball.includes('W') && !ball.includes('Wd')
                        ? 'bg-red-500/20 border-red-400/50 text-red-200'
                        : ball === '4' || ball === '6'
                          ? 'bg-[#00D9FF]/20 border-[#00D9FF]/50 text-[#00D9FF]'
                          : ball.includes('Pen')
                            ? 'bg-[#FF8A24]/20 border-[#FF8A24]/50 text-[#FF8A24]'
                            : 'bg-[#071426] border-white/15 text-slate-200'
                    }`}
                  >
                    {ball}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Innings Transition / Match Outcome / Super Over Prompt */}
          {engineState.inningsCompleted && (
            <div className="p-3.5 rounded-xl bg-[#071426] border border-[#FF8A24]/45 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#FF8A24]">
                {matchOutcome?.status === 'COMPLETED' ? (
                  <Trophy className="w-4 h-4 shrink-0" />
                ) : matchOutcome?.status === 'TIED_SUPER_OVER_REQUIRED' ? (
                  <Zap className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {engineState.inningsNumber === 2 && matchOutcome
                    ? finalizedResult || matchOutcome.resultSummary
                    : `Innings ${engineState.inningsNumber} Complete (${engineState.runs}/${engineState.wickets} in ${engineState.oversDisplay} ov)`}
                </span>
              </div>

              {engineState.inningsNumber === 1 && (
                <button
                  type="button"
                  onClick={handleStartSecondInnings}
                  className="w-full sm:w-auto min-h-[48px] px-4 py-2 text-xs font-bold rounded-xl bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] cursor-pointer"
                >
                  Start 2nd Innings (Target {engineState.runs + 1})
                </button>
              )}

              {engineState.inningsNumber === 2 &&
                matchOutcome?.status === 'TIED_SUPER_OVER_REQUIRED' &&
                !finalizedResult && (
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handleStartSuperOver}
                      className="flex-1 sm:flex-none min-h-[48px] px-4 py-2 text-xs font-bold rounded-xl bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] cursor-pointer"
                    >
                      Start Super Over (1 Ov · 2 Wkts)
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction('FINALIZE_TIE')}
                      className="min-h-[48px] px-4 py-2 text-xs font-semibold rounded-xl border border-white/20 text-slate-200 hover:bg-white/10 cursor-pointer"
                    >
                      Declare Tied
                    </button>
                  </div>
                )}

              {engineState.inningsNumber === 2 &&
                matchOutcome?.status === 'COMPLETED' &&
                !finalizedResult && (
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    {matchSquadPlayers.length > 0 && (
                      <select
                        aria-label="Player of the Match"
                        value={selectedPotmId}
                        onChange={(e) => setSelectedPotmId(e.target.value)}
                        className="min-h-[48px] px-3 py-2 rounded-xl bg-[#10233D] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00D9FF]"
                      >
                        <option value="">Player of the Match (Optional)</option>
                        {matchSquadPlayers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmAction('FINALIZE_WIN')}
                      className="w-full sm:w-auto min-h-[48px] px-4 py-2 text-xs font-bold rounded-xl bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] cursor-pointer"
                    >
                      Save Final Match Result
                    </button>
                  </div>
                )}

              {(confirmAction === 'FINALIZE_WIN' || confirmAction === 'FINALIZE_TIE') && (
                <div
                  data-testid="confirm-result-banner"
                  className="w-full pt-2.5 mt-1 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span className="text-slate-100">
                    {confirmAction === 'FINALIZE_TIE'
                      ? 'Confirm declaring this match as Tied? This will save the final result and update overlay.'
                      : `Confirm finalizing match result: "${matchOutcome?.resultSummary}"?`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAction(null)}
                      className="min-h-[38px] px-3 rounded-lg border border-white/20 text-slate-200 hover:bg-white/10 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      data-testid="confirm-result-yes-btn"
                      onClick={() => {
                        const action = confirmAction;
                        setConfirmAction(null);
                        if (action === 'FINALIZE_TIE') {
                          void handleFinalizeResult('Match Tied', 'TIE');
                        } else if (matchOutcome?.resultSummary) {
                          void handleFinalizeResult(matchOutcome.resultSummary, 'WIN');
                        }
                      }}
                      className="min-h-[38px] px-3.5 rounded-lg bg-[#00D9FF] text-[#071426] font-bold hover:bg-[#33E1FF] cursor-pointer"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Main Responsive Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column (Mobile Tab: score): Active Batters/Bowler + Touch Scoring Pad */}
          <div className={`${mobileTab === 'score' ? 'block' : 'hidden lg:block'} lg:col-span-7 space-y-4`}>
            {/* Crease & Bowler Strip */}
            <section className="p-3.5 sm:p-4 rounded-2xl bg-[#10233D] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-semibold text-white">
                  {t('creaseAndBowler')}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    void dispatchCommand({
                      eventId: generateUniqueEventId(),
                      type: 'SWAP_STRIKE',
                      clientTimestamp: new Date().toISOString(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#00D9FF]/30 bg-[#071426] text-[#00D9FF] hover:bg-[#00D9FF]/10 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{t('swapStrike')}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-[#071426] border border-[#00D9FF]/40 flex flex-col justify-between gap-1.5 min-w-0">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#00D9FF] font-semibold">{t('striker')} *</p>
                    <p className="text-sm font-semibold text-white truncate">
                      {striker?.name || 'Select Striker'}
                    </p>
                    <p className="font-mono-tabular text-xs text-slate-300 mt-0.5">
                      {striker?.runs ?? 0} ({striker?.balls ?? 0}) · 4s:{striker?.fours ?? 0} 6s:
                      {striker?.sixes ?? 0}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlayerModal('STRIKER')}
                    className="min-h-[36px] text-left text-xs font-semibold text-[#00D9FF] hover:underline cursor-pointer"
                  >
                    {t('changeStriker')}
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-[#071426] border border-white/10 flex flex-col justify-between gap-1.5 min-w-0">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400 font-semibold">{t('nonStriker')}</p>
                    <p className="text-sm font-semibold text-white truncate">
                      {nonStriker?.name || 'Select Non-Striker'}
                    </p>
                    <p className="font-mono-tabular text-xs text-slate-300 mt-0.5">
                      {nonStriker?.runs ?? 0} ({nonStriker?.balls ?? 0}) · 4s:
                      {nonStriker?.fours ?? 0} 6s:{nonStriker?.sixes ?? 0}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlayerModal('NON_STRIKER')}
                    className="min-h-[36px] text-left text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                  >
                    {t('changeNonStriker')}
                  </button>
                </div>

                <div
                  className={`col-span-2 sm:col-span-1 p-3 rounded-xl bg-[#071426] flex sm:flex-col items-center sm:items-stretch justify-between gap-2 border ${
                    engineState.needsNewBowler ? 'border-[#FF8A24]' : 'border-white/10'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#FF8A24] font-semibold">
                      {t('bowler')} {engineState.needsNewBowler ? '(OVER END)' : ''}
                    </p>
                    <p className="text-sm font-semibold text-white truncate">
                      {bowler?.name || 'Select Bowler'}
                    </p>
                    <p className="font-mono-tabular text-xs text-slate-300 mt-0.5">
                      {Math.floor((bowler?.legalBalls ?? 0) / 6)}.{(bowler?.legalBalls ?? 0) % 6}-
                      {bowler?.maidens ?? 0}-{bowler?.runsConceded ?? 0}-{bowler?.wickets ?? 0}
                    </p>
                    {bowlerLimit.atLimit && !engineState.inningsCompleted && (
                      <p className="text-[10px] text-amber-300 mt-0.5">
                        Quota reached ({bowlerLimit.oversBowled}/{bowlerLimit.maxOvers} ov)
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomPlayerRole('Bowler');
                      setSelectedPlayerId('');
                      setCustomPlayerName('');
                      setPlayerModal('BOWLER');
                    }}
                    className={`min-h-[36px] px-2.5 text-xs font-semibold cursor-pointer shrink-0 rounded-lg ${
                      engineState.needsNewBowler
                        ? 'bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D]'
                        : 'sm:px-0 text-[#FF8A24] hover:underline'
                    }`}
                  >
                    {engineState.needsNewBowler ? 'Pick Next Bowler' : t('changeBowler')}
                  </button>
                </div>
              </div>
            </section>

            {/* Mobile-First Android Touch Scoring Keypad */}
            <section
              aria-label="Ball scoring keypad"
              className="p-3.5 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white">{t('ballKeypad')}</h2>
                <span className="font-mono-tabular text-xs text-slate-400">
                  {t('partnership')}: {engineState.partnershipRuns} ({engineState.partnershipBalls})
                </span>
              </div>

              {/* Pre-Match Setup Gate Banner */}
              {preMatchLocked && (
                <div
                  data-testid="prematch-setup-gate"
                  className="p-3.5 rounded-xl bg-[#FF8A24]/15 border border-[#FF8A24]/50 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-[#FF8A24]">
                      খেলা লাইভ করার আগে দুই টিমের প্লেয়ার নাম ও টস সম্পন্ন করুন
                    </p>
                    <p className="text-slate-200">
                      {preMatchReadiness.missingReasons.join(' · ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onBackAdmin}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#FF8A24] text-[#071426] text-xs font-bold hover:bg-[#FFA04D] cursor-pointer shrink-0"
                  >
                    Setup Players & Toss
                  </button>
                </div>
              )}

              {/* Mandatory Over-End Bowler Selection Banner */}
              {bowlerSelectionRequired && !preMatchLocked && (
                <div
                  data-testid="mandatory-bowler-banner"
                  className="p-3.5 rounded-xl bg-[#FF8A24]/15 border border-[#FF8A24]/60 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-[#FF8A24]">
                      ওভার শেষ! পরের বল করার আগে নতুন বোলার সিলেক্ট করুন
                    </p>
                    <p className="text-slate-200">
                      Choose the next bowler from {bowlingTeam?.name ?? 'the bowling team'} list
                      {bowlingTeamBowlerCount < MIN_BOWLERS_PER_TEAM
                        ? ` · Warning: only ${bowlingTeamBowlerCount}/${MIN_BOWLERS_PER_TEAM} bowlers listed`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomPlayerRole('Bowler');
                      setSelectedPlayerId('');
                      setCustomPlayerName('');
                      setPlayerModal('BOWLER');
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#FF8A24] text-[#071426] text-xs font-bold hover:bg-[#FFA04D] cursor-pointer shrink-0"
                  >
                    Pick Next Bowler
                  </button>
                </div>
              )}

              {/* Large Touch Run Grid (0, 1, 2, 3, 4, 5, 6) */}
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
                {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={engineState.inningsCompleted || preMatchLocked || bowlerSelectionRequired}
                    onClick={() => handleRunTap(r)}
                    className={`min-h-[58px] rounded-xl font-mono-tabular text-2xl font-bold transition-transform active:scale-[0.97] cursor-pointer disabled:opacity-40 ${
                      r === 6
                        ? 'bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D]'
                        : r === 4
                          ? 'bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF]'
                          : 'bg-[#071426] border border-white/20 text-white hover:border-[#00D9FF]/60'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              {/* Extras & Wicket Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(['WIDE', 'NO_BALL', 'BYE', 'LEG_BYE', 'PENALTY'] as const).map((ext) => {
                  const extLabel =
                    ext === 'WIDE'
                      ? t('wide')
                      : ext === 'NO_BALL'
                        ? t('noBall')
                        : ext === 'BYE'
                          ? t('bye')
                          : ext === 'LEG_BYE'
                            ? t('legBye')
                            : t('penaltyRuns');
                  return (
                    <button
                      key={ext}
                      type="button"
                      disabled={engineState.inningsCompleted || preMatchLocked || bowlerSelectionRequired}
                      onClick={() => {
                        setExtraBonusRuns(
                          ext === 'PENALTY' ? 5 : ext === 'BYE' || ext === 'LEG_BYE' ? 1 : 0
                        );
                        setExtraModal(ext);
                      }}
                      className="min-h-[50px] px-3 rounded-xl bg-[#071426] border border-white/15 text-xs sm:text-sm font-semibold text-slate-100 hover:border-[#00D9FF]/60 active:scale-[0.98] cursor-pointer disabled:opacity-40"
                    >
                      {extLabel}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={engineState.inningsCompleted || preMatchLocked || bowlerSelectionRequired}
                  onClick={handleDeadBall}
                  className="min-h-[50px] px-3 rounded-xl bg-[#071426] border border-white/15 text-xs sm:text-sm font-semibold text-slate-300 hover:border-white/40 active:scale-[0.98] cursor-pointer disabled:opacity-40"
                >
                  {t('deadBall')}
                </button>

                <button
                  type="button"
                  disabled={engineState.inningsCompleted || preMatchLocked || bowlerSelectionRequired}
                  onClick={() => setWicketModalOpen(true)}
                  className="col-span-2 sm:col-span-2 min-h-[52px] px-3 rounded-xl bg-red-600 hover:bg-red-500 active:scale-[0.98] text-sm font-bold text-white cursor-pointer disabled:opacity-40"
                >
                  {t('wicket')}
                </button>
              </div>

              {/* Match Control Actions */}
              <div className="pt-3 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    void dispatchCommand({
                      eventId: generateUniqueEventId(),
                      type: 'UNDO',
                      clientTimestamp: new Date().toISOString(),
                    })
                  }
                  disabled={!canUndo}
                  className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-white/15 bg-[#071426]/60 text-xs font-semibold text-slate-100 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('undoLast')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenEditLastBall}
                  disabled={engineState.deliveries.length === 0}
                  className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-white/15 bg-[#071426]/60 text-xs font-semibold text-slate-100 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{t('editLastBall')}</span>
                </button>

                <button
                  type="button"
                  disabled={engineState.inningsCompleted}
                  onClick={() => {
                    if (engineState.legalBalls % 6 !== 0 && currentOverDeliveries.length > 0) {
                      setConfirmAction('END_OVER_EARLY');
                    } else {
                      void dispatchCommand({
                        eventId: generateUniqueEventId(),
                        type: 'END_OVER',
                        clientTimestamp: new Date().toISOString(),
                      });
                    }
                  }}
                  className="min-h-[48px] px-3 rounded-xl border border-white/15 bg-[#071426]/60 text-xs font-semibold text-slate-100 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  {t('endOver')}
                </button>

                <button
                  type="button"
                  disabled={engineState.inningsCompleted}
                  onClick={() => setConfirmAction('END_INNINGS')}
                  className="min-h-[48px] px-3 rounded-xl border border-[#FF8A24]/45 bg-[#FF8A24]/10 text-xs font-semibold text-[#FF8A24] hover:bg-[#FF8A24]/20 disabled:opacity-40 cursor-pointer"
                >
                  {t('endInnings')}
                </button>
              </div>

              {(confirmAction === 'END_INNINGS' || confirmAction === 'END_OVER_EARLY') && (
                <div
                  data-testid="confirm-control-banner"
                  className="p-3 rounded-xl bg-[#071426] border border-[#FF8A24]/50 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span className="text-slate-100">
                    {confirmAction === 'END_INNINGS'
                      ? `End Innings ${engineState.inningsNumber} now at ${engineState.runs}/${engineState.wickets} (${engineState.oversDisplay} ov)?`
                      : `End current over early with ${engineState.legalBalls % 6} legal balls bowled?`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAction(null)}
                      className="min-h-[38px] px-3 rounded-lg border border-white/20 text-slate-200 hover:bg-white/10 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      data-testid="confirm-control-yes-btn"
                      onClick={() => {
                        const action = confirmAction;
                        setConfirmAction(null);
                        void dispatchCommand({
                          eventId: generateUniqueEventId(),
                          type: action === 'END_INNINGS' ? 'END_INNINGS' : 'END_OVER',
                          clientTimestamp: new Date().toISOString(),
                        });
                      }}
                      className="min-h-[38px] px-3.5 rounded-lg bg-[#FF8A24] text-[#071426] font-bold hover:bg-[#FFA04D] cursor-pointer"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Mobile Tab-Routed Panels / Full Desktop Right Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className={mobileTab === 'queue' ? 'block' : 'hidden lg:block'}>
              {renderQueuePanel(true)}
            </div>

            <div className={mobileTab === 'scorecard' ? 'block' : 'hidden lg:block'}>
              {renderLedgerPanel()}
            </div>

            <div className={mobileTab === 'obs' ? 'block' : 'hidden lg:block'}>
              {renderBroadcastPanel()}
            </div>
          </div>
        </div>
      </main>

      {/* Extra Runs Modal (Bottom Sheet ergonomics on mobile) */}
      {extraModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Record ${EXTRA_LABEL_MAP[extraModal]}`}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75"
        >
          <div className="w-full sm:max-w-sm bg-[#10233D] border-t sm:border border-white/15 rounded-t-3xl sm:rounded-2xl p-5 space-y-4">
            <div className="w-10 h-1 bg-white/20 rounded-full mx-auto sm:hidden" />
            <h2 className="font-display text-2xl font-bold text-white">
              {EXTRA_LABEL_MAP[extraModal]}
            </h2>
            <p className="text-xs text-slate-300">
              {extraModal === 'NO_BALL'
                ? 'Select runs scored off the bat on this No Ball (+1 penalty automatic):'
                : extraModal === 'WIDE'
                  ? 'Select additional running runs on this Wide (+1 penalty automatic):'
                  : extraModal === 'PENALTY'
                    ? 'Select Penalty Runs awarded by umpires (does not count as a ball faced or against bowler):'
                    : `Select ${EXTRA_LABEL_MAP[extraModal]} runs completed:`}
            </p>
            <div className="grid grid-cols-4 gap-2.5">
              {(extraModal === 'PENALTY'
                ? [1, 2, 3, 5]
                : extraModal === 'BYE' || extraModal === 'LEG_BYE'
                  ? [1, 2, 3, 4]
                  : [0, 1, 2, 3, 4, 5, 6]
              ).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setExtraBonusRuns(val)}
                  className={`min-h-[48px] rounded-xl font-mono-tabular font-bold text-lg cursor-pointer ${
                    extraBonusRuns === val
                      ? 'bg-[#00D9FF] text-[#071426]'
                      : 'bg-[#071426] border border-white/15 text-white'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExtraModal(null)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmExtra}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl bg-[#FF8A24] text-[#071426] cursor-pointer"
              >
                Record {EXTRA_LABEL_MAP[extraModal]}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wicket Modal */}
      {wicketModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Record Wicket"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75"
        >
          <form
            onSubmit={handleConfirmWicket}
            className="w-full sm:max-w-md bg-[#10233D] border-t sm:border border-white/15 rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="w-10 h-1 bg-white/20 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center gap-2 text-red-400">
              <ShieldAlert className="w-5 h-5" />
              <h2 className="font-display text-2xl font-bold text-white">Record Wicket</h2>
            </div>

            <div>
              <label htmlFor="wicket-type" className="block text-xs text-slate-300 mb-1">
                Dismissal Type
              </label>
              <select
                id="wicket-type"
                value={dismissalType}
                onChange={(e) => setDismissalType(e.target.value as DismissalType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
              >
                {permittedDismissals.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="wicket-end" className="block text-xs text-slate-300 mb-1">
                  Dismissed Batter
                </label>
                <select
                  id="wicket-end"
                  value={dismissedEnd}
                  onChange={(e) => setDismissedEnd(e.target.value as 'STRIKER' | 'NON_STRIKER')}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                >
                  <option value="STRIKER">Striker ({striker?.name})</option>
                  <option value="NON_STRIKER">Non-Striker ({nonStriker?.name})</option>
                </select>
              </div>
              <div>
                <label htmlFor="wicket-extra-type" className="block text-xs text-slate-300 mb-1">
                  Delivery / Extra Type
                </label>
                <select
                  id="wicket-extra-type"
                  value={wicketExtraType}
                  onChange={(e) =>
                    setWicketExtraType(
                      e.target.value as 'NONE' | 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE'
                    )
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                >
                  <option value="NONE">Legal Delivery</option>
                  <option value="WIDE">Wide</option>
                  <option value="NO_BALL">No Ball</option>
                  <option value="BYE">Bye</option>
                  <option value="LEG_BYE">Leg Bye</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(wicketExtraType === 'NONE' || wicketExtraType === 'NO_BALL') && (
                <div>
                  <label htmlFor="wicket-runs" className="block text-xs text-slate-300 mb-1">
                    Bat Runs Completed
                  </label>
                  <input
                    id="wicket-runs"
                    type="number"
                    min={0}
                    max={6}
                    value={wicketRuns}
                    onChange={(e) => setWicketRuns(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                  />
                </div>
              )}
              {wicketExtraType !== 'NONE' && (
                <div>
                  <label htmlFor="wicket-extra-runs" className="block text-xs text-slate-300 mb-1">
                    Extra Running Runs
                  </label>
                  <input
                    id="wicket-extra-runs"
                    type="number"
                    min={0}
                    max={6}
                    value={wicketExtraRuns}
                    onChange={(e) => setWicketExtraRuns(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="next-batter-select" className="block text-xs text-slate-300 mb-1">
                Incoming Batter (Squad)
              </label>
              <select
                id="next-batter-select"
                value={nextBatterChoice}
                onChange={(e) => setNextBatterChoice(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
              >
                <option value="">-- Enter Custom Batter Name Below --</option>
                {battingSquad
                  .filter(
                    (p) =>
                      p.id !== engineState.strikerId &&
                      p.id !== engineState.nonStrikerId &&
                      !engineState.batters[p.id]?.isOut
                  )
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (#{p.jerseyNumber})
                    </option>
                  ))}
              </select>
            </div>

            {!nextBatterChoice && (
              <div>
                <label htmlFor="next-batter-custom" className="block text-xs text-slate-300 mb-1">
                  Or Type Incoming Batter Name
                </label>
                <input
                  id="next-batter-custom"
                  type="text"
                  value={customNextBatter}
                  onChange={(e) => setCustomNextBatter(e.target.value)}
                  placeholder="e.g., Mahmudullah Riyad"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWicketModalOpen(false)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl bg-red-600 text-white hover:bg-red-500 cursor-pointer"
              >
                Confirm Wicket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Change Player Modal (Interactive Captain-First List + Inline Quick-Add) */}
      {playerModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Change ${playerModal}`}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80"
        >
          <form
            onSubmit={handleConfirmPlayerChange}
            className="w-full sm:max-w-md bg-[#0B1728] border-t sm:border border-white/15 rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] flex flex-col text-white"
          >
            <div className="w-10 h-1 bg-white/25 rounded-full mx-auto sm:hidden shrink-0" />
            <div className="flex items-start justify-between gap-3 shrink-0">
              <div>
                <h2 className="font-display text-2xl font-bold text-white leading-tight">
                  {playerModal === 'BOWLER'
                    ? bowlerSelectionRequired
                      ? 'Select Next Bowler (Over Complete)'
                      : 'Select Bowler'
                    : playerModal === 'STRIKER'
                      ? 'Select Striker'
                      : 'Select Non-Striker'}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  {playerModal === 'BOWLER'
                    ? `${bowlingTeam?.name ?? 'Bowling Team'} · Captain shown first`
                    : `${battingTeam?.name ?? 'Batting Team'} · Captain shown first`}
                </p>
              </div>
              {playerModal === 'BOWLER' && (
                <span
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 border ${
                    bowlingTeamBowlerCount < MIN_BOWLERS_PER_TEAM
                      ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                      : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  }`}
                >
                  Bowlers {bowlingTeamBowlerCount}/{MIN_BOWLERS_PER_TEAM}
                </span>
              )}
            </div>

            {playerModal === 'BOWLER' && bowlingTeamBowlerCount < MIN_BOWLERS_PER_TEAM && (
              <div className="px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-400/40 text-xs text-amber-200 shrink-0">
                Each team should have at least {MIN_BOWLERS_PER_TEAM} bowlers (Bowler or All-Rounder). You can add one below right now.
              </div>
            )}

            {/* Interactive High-Contrast Squad List */}
            <div className="flex-1 overflow-y-auto min-h-[120px] max-h-[42vh] pr-1 space-y-2">
              {(playerModal === 'BOWLER' ? bowlingSquad : battingSquad).length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center bg-[#071426] rounded-xl border border-white/10">
                  No players listed for this team yet. Add a player below.
                </p>
              ) : (
                (playerModal === 'BOWLER' ? bowlingSquad : battingSquad).map((p) => {
                  const targetTeam = playerModal === 'BOWLER' ? bowlingTeam : battingTeam;
                  const isCap = isPlayerCaptain(p, targetTeam?.captainName);
                  const bStats = engineState.bowlers[p.id];
                  const batStats = engineState.batters[p.id];
                  const isCurrentActive =
                    (playerModal === 'BOWLER' && p.id === engineState.bowlerId) ||
                    (playerModal === 'STRIKER' && p.id === engineState.strikerId) ||
                    (playerModal === 'NON_STRIKER' && p.id === engineState.nonStrikerId);
                  const isLastOverBowler =
                    playerModal === 'BOWLER' &&
                    Boolean(engineState.lastCompletedOverBowler) &&
                    p.name.trim().toLowerCase() ===
                      engineState.lastCompletedOverBowler!.trim().toLowerCase();
                  const bowlerHighlight = playerModal === 'BOWLER' && isBowlerRole(p.role);
                  const oversStr = bStats
                    ? `${Math.floor(bStats.legalBalls / 6)}.${bStats.legalBalls % 6}-${bStats.maidens}-${bStats.runsConceded}-${bStats.wickets}`
                    : '0.0-0-0-0';

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => dispatchPlayerSelection(playerModal, p.id, p.name)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        isCurrentActive
                          ? 'bg-[#00D9FF]/15 border-[#00D9FF] text-white'
                          : isLastOverBowler && bowlerSelectionRequired
                            ? 'bg-[#071426] border-amber-400/35 text-slate-200 hover:border-amber-400'
                            : 'bg-[#071426] border-white/15 text-white hover:bg-[#10233D] hover:border-[#00D9FF]/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-sm text-white truncate">
                            {p.name}
                          </span>
                          {isCap && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#071426] text-[10px] font-black leading-none">
                              C
                            </span>
                          )}
                          {isCurrentActive && (
                            <span className="px-1.5 py-0.5 rounded bg-[#00D9FF]/20 text-[#00D9FF] text-[10px] font-bold leading-none">
                              Active
                            </span>
                          )}
                          {isLastOverBowler && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold leading-none">
                              Last over
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[11px] mt-0.5 ${
                            bowlerHighlight ? 'text-emerald-300 font-medium' : 'text-slate-300'
                          }`}
                        >
                          {formatPlayerRoleLabel(p.role)} · #{p.jerseyNumber}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-slate-200 shrink-0">
                        {playerModal === 'BOWLER'
                          ? oversStr
                          : `${batStats?.runs ?? 0} (${batStats?.balls ?? 0})`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Inline Quick-Add New Player (Saves to Team Squad if Admin) */}
            <div className="pt-3 border-t border-white/15 space-y-2.5 shrink-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Or Add New {playerModal === 'BOWLER' ? 'Bowler' : 'Player'} Directly
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  id="custom-player-name"
                  type="text"
                  value={customPlayerName}
                  onChange={(e) => {
                    setCustomPlayerName(e.target.value);
                    if (e.target.value) setSelectedPlayerId('');
                  }}
                  placeholder={playerModal === 'BOWLER' ? 'New bowler name' : 'New player name'}
                  className="sm:col-span-2 w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#071426] border border-white/20 text-sm text-white placeholder:text-slate-400"
                />
                <select
                  aria-label="New player role"
                  value={customPlayerRole}
                  onChange={(e) => setCustomPlayerRole(e.target.value as PlayerRole)}
                  className="w-full min-h-[42px] px-2.5 py-2 rounded-xl bg-[#071426] border border-white/20 text-xs font-semibold text-white"
                >
                  <option value="Bowler">Bowler</option>
                  <option value="All-Rounder">All-Rounder</option>
                  <option value="Batter">Batter</option>
                  <option value="Wicketkeeper">Wicket-Keeper</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPlayerModal(null)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium rounded-xl border border-white/20 text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={!customPlayerName.trim() && !selectedPlayerId}
                  className="min-h-[42px] px-4 py-2 text-xs font-bold rounded-xl bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] disabled:opacity-40 cursor-pointer"
                >
                  Add &amp; Assign
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Edit Previous Ball Modal */}
      {editModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit previous delivery"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75"
        >
          <form
            onSubmit={handleConfirmEditLastBall}
            className="w-full sm:max-w-sm bg-[#10233D] border-t sm:border border-white/15 rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="w-10 h-1 bg-white/20 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center gap-2 text-[#FF8A24]">
              <AlertTriangle className="w-4 h-4" />
              <h2 className="font-display text-2xl font-bold text-white">Edit Last Delivery</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="edit-runs" className="block text-xs text-slate-300 mb-1">
                  Bat Runs (0-6)
                </label>
                <input
                  id="edit-runs"
                  type="number"
                  min={0}
                  max={6}
                  value={editRunsBat}
                  onChange={(e) => setEditRunsBat(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="edit-extra-runs" className="block text-xs text-slate-300 mb-1">
                  Extra Runs (0-10)
                </label>
                <input
                  id="edit-extra-runs"
                  type="number"
                  min={0}
                  max={10}
                  value={editExtraRuns}
                  onChange={(e) => setEditExtraRuns(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="edit-extra-type" className="block text-xs text-slate-300 mb-1">
                Extra Type
              </label>
              <select
                id="edit-extra-type"
                value={editExtraType}
                onChange={(e) => setEditExtraType(e.target.value as ExtraType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
              >
                <option value="NONE">Legal Delivery</option>
                <option value="WIDE">Wide</option>
                <option value="NO_BALL">No Ball</option>
                <option value="BYE">Bye</option>
                <option value="LEG_BYE">Leg Bye</option>
                <option value="PENALTY">Penalty Runs</option>
                <option value="DEAD_BALL">Dead Ball</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={editIsWicket}
                onChange={(e) => setEditIsWicket(e.target.checked)}
                className="w-5 h-5 accent-[#FF8A24]"
              />
              <span>Delivery resulted in a wicket</span>
            </label>

            {editIsWicket && (
              <div>
                <label htmlFor="edit-dismissal-type" className="block text-xs text-slate-300 mb-1">
                  Dismissal Type
                </label>
                <select
                  id="edit-dismissal-type"
                  value={editDismissalType}
                  onChange={(e) => setEditDismissalType(e.target.value as DismissalType)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                >
                  {permittedDismissals.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="edit-audit-note" className="block text-xs text-slate-300 mb-1">
                Audit Note (Optional)
              </label>
              <input
                id="edit-audit-note"
                type="text"
                value={editAuditNote}
                onChange={(e) => setEditAuditNote(e.target.value)}
                placeholder="e.g., Boundary signaled by square leg umpire"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl bg-[#FF8A24] text-[#071426] cursor-pointer"
              >
                Apply Correction
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
