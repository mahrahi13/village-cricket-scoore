import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { User as FirebaseUser } from 'firebase/auth';
import { auth, db, getAppCheckHeaders, storage } from '../firebase';
import {
  INITIAL_MATCHES,
  INITIAL_PLAYERS,
  INITIAL_TEAMS,
  INITIAL_TOURNAMENTS,
} from '../data/sampleData';
import {
  ActivityLogItem,
  Match,
  MatchInningsSummary,
  MatchPlayerPerformance,
  MatchResultType,
  Player,
  Team,
  Tournament,
  UserRole,
} from '../types/vcl';
import {
  buildUpdatedPlayersAfterMatch,
  buildUpdatedTeamsAfterMatch,
  computeStandingsFromMatchSummaries,
} from './tournamentAnalytics';
import { OperationType, handleFirestoreError } from './firestoreErrors';

export const DESIGNATED_INITIAL_ADMIN_EMAIL = 'mahrahi774@gmail.com';
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

export interface FirestoreUserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole | 'VIEWER';
  assignedMatchIds: string[];
  active: boolean;
}

export interface LiveScoreStateDoc {
  matchId: string;
  status: 'UPCOMING' | 'LIVE' | 'INNINGS_BREAK' | 'COMPLETED';
  inningsNumber: 1 | 2;
  oversPerInnings?: number;
  battingTeamId?: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversDisplay: string;
  targetRuns?: number;
  currentRunRate: number;
  requiredRunRate?: number;
  partnershipRuns?: number;
  partnershipBalls?: number;
  strikerName?: string;
  strikerRuns?: number;
  strikerBalls?: number;
  strikerFours?: number;
  strikerSixes?: number;
  nonStrikerName?: string;
  nonStrikerRuns?: number;
  nonStrikerBalls?: number;
  nonStrikerFours?: number;
  nonStrikerSixes?: number;
  bowlerName?: string;
  bowlerOvers?: string;
  bowlerMaidens?: number;
  bowlerRuns?: number;
  bowlerWickets?: number;
  recentBalls: string[];
  lastAnimationEventId?: string;
  lastAnimationType?: string;
  version: number;
}

export type OverlayGraphicMode =
  | 'NONE'
  | 'MATCH_INTRO'
  | 'TOSS'
  | 'OVER_COMPLETE'
  | 'INNINGS_BREAK'
  | 'RESULT'
  | 'POTM';

export type OverlayManualAnimationType = 'FOUR' | 'SIX' | 'WICKET' | 'OVER_COMPLETE';

export interface BroadcastSettingsDoc {
  layoutMode: '16:9' | 'LOWER_THIRD' | '9:16';
  activeOverlayGraphic: OverlayGraphicMode;
  showSponsorBanner: boolean;
  manualAnimationEventId?: string;
  manualAnimationType?: OverlayManualAnimationType;
}

export function validateImageUploadFile(file: File): void {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only PNG, JPEG, or WebP images are permitted.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image file must be 2 MB or smaller.');
  }
}

function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '_');
  return (cleaned || 'upload.png').slice(0, 120);
}

const ensureUserProfileInFlight = new Map<string, Promise<FirestoreUserProfile>>();

export async function ensureUserProfile(
  fbUser: FirebaseUser
): Promise<FirestoreUserProfile> {
  const existingPromise = ensureUserProfileInFlight.get(fbUser.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = (async (): Promise<FirestoreUserProfile> => {
    const userPath = `users/${fbUser.uid}`;
    const userRef = doc(db, 'users', fbUser.uid);

    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        return snap.data() as FirestoreUserProfile;
      }

      const isBootstrapAdmin =
        (fbUser.email || '').toLowerCase() === DESIGNATED_INITIAL_ADMIN_EMAIL.toLowerCase() &&
        fbUser.emailVerified;

      if (isBootstrapAdmin) {
        await bootstrapInitialAdminViaApi().catch(() => undefined);
        const postBootstrapSnap = await getDoc(userRef);
        if (postBootstrapSnap.exists()) {
          return postBootstrapSnap.data() as FirestoreUserProfile;
        }
      }

      const assignedRole: UserRole | 'VIEWER' = isBootstrapAdmin ? 'ADMIN' : 'VIEWER';
      const profilePayload = {
        uid: fbUser.uid,
        email: (fbUser.email || 'user@vcl-cricket.bd').slice(0, 200),
        displayName: (fbUser.displayName || fbUser.email || 'VCL User').slice(0, 80),
        role: assignedRole,
        assignedMatchIds: [] as string[],
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(userRef, profilePayload);
      } catch (writeErr) {
        const retrySnap = await getDoc(userRef).catch(() => null);
        if (retrySnap?.exists()) {
          return retrySnap.data() as FirestoreUserProfile;
        }
        throw writeErr;
      }

      return {
        uid: fbUser.uid,
        email: profilePayload.email,
        displayName: profilePayload.displayName,
        role: assignedRole,
        assignedMatchIds: [],
        active: true,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    }
  })();

  ensureUserProfileInFlight.set(fbUser.uid, run);
  try {
    return await run;
  } finally {
    ensureUserProfileInFlight.delete(fbUser.uid);
  }
}

export async function verifySessionViaServer(): Promise<{
  uid: string;
  email?: string;
  emailVerified: boolean;
  role: string;
  active: boolean;
  assignedMatchIds: string[];
  isBootstrapAdmin: boolean;
} | null> {
  const current = auth.currentUser;
  if (!current) return null;
  const idToken = await current.getIdToken();
  const appCheckHeaders = await getAppCheckHeaders();
  const res = await fetch('/api/auth/me', {
    headers: {
      Authorization: `Bearer ${idToken}`,
      ...appCheckHeaders,
    },
  });
  if (!res.ok) return null;
  return res.json();
}

export async function bootstrapInitialAdminViaApi(): Promise<{
  ok: boolean;
  role: string;
  alreadyProvisioned?: boolean;
}> {
  const current = auth.currentUser;
  if (!current) throw new Error('Sign in with Google first.');
  const idToken = await current.getIdToken();
  const appCheckHeaders = await getAppCheckHeaders();
  const res = await fetch('/api/auth/bootstrap-admin', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
      ...appCheckHeaders,
    },
    body: JSON.stringify({
      displayName: current.displayName || current.email || 'VCL Admin',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Bootstrap rejected (${res.status}).`);
  }
  return data;
}

export async function fetchUsersForAdmin(): Promise<FirestoreUserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(50)));
    return snap.docs.map((d) => d.data() as FirestoreUserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function updateUserRoleAndMatches(
  targetUser: FirestoreUserProfile,
  nextRole: UserRole | 'VIEWER',
  nextAssignedMatchIds: string[],
  nextActive: boolean
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');

  const normalizedMatchIds = Array.from(new Set(nextAssignedMatchIds)).slice(0, 20);
  const prevMatchIds = new Set(targetUser.assignedMatchIds || []);
  const nextSet = new Set(normalizedMatchIds);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', targetUser.uid), {
      role: nextRole,
      assignedMatchIds: normalizedMatchIds,
      active: nextActive,
      updatedAt: serverTimestamp(),
    });

    for (const matchId of normalizedMatchIds) {
      if (!prevMatchIds.has(matchId)) {
        batch.update(doc(db, 'matches', matchId), {
          assignedScorerIds: arrayUnion(targetUser.uid),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const oldMatchId of prevMatchIds) {
      if (!nextSet.has(oldMatchId)) {
        batch.update(doc(db, 'matches', oldMatchId), {
          assignedScorerIds: arrayRemove(targetUser.uid),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
  }
}

export async function fetchPublishedPublicData(): Promise<{
  tournaments: Tournament[];
  teams: Team[];
  players: Player[];
  matches: Match[];
}> {
  try {
    const [trnSnap, teamSnap, plrSnap, matchSnap] = await Promise.all([
      getDocs(query(collection(db, 'tournaments'), where('published', '==', true), limit(30))),
      getDocs(query(collection(db, 'teams'), where('published', '==', true), limit(50))),
      getDocs(query(collection(db, 'players'), where('published', '==', true), limit(100))),
      getDocs(query(collection(db, 'matches'), where('published', '==', true), limit(50))),
    ]);

    return {
      tournaments: trnSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Tournament, 'id'>) })),
      teams: teamSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Team, 'id'>) })),
      players: plrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Player, 'id'>) })),
      matches: matchSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Match, 'id'>) })),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'matches');
  }
}

export async function fetchAdminData(): Promise<{
  tournaments: Tournament[];
  teams: Team[];
  players: Player[];
  matches: Match[];
  activities: ActivityLogItem[];
}> {
  try {
    const [trnSnap, teamSnap, plrSnap, matchSnap, actSnap] = await Promise.all([
      getDocs(query(collection(db, 'tournaments'), limit(50))),
      getDocs(query(collection(db, 'teams'), limit(100))),
      getDocs(query(collection(db, 'players'), limit(150))),
      getDocs(query(collection(db, 'matches'), limit(100))),
      getDocs(
        query(collection(db, 'activity_logs'), orderBy('createdAt', 'desc'), limit(25))
      ),
    ]);

    return {
      tournaments: trnSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Tournament, 'id'>) })),
      teams: teamSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Team, 'id'>) })),
      players: plrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Player, 'id'>) })),
      matches: matchSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Match, 'id'>) })),
      activities: actSnap.docs.map((d) => {
        const raw = d.data() as {
          title: string;
          detail: string;
          category: ActivityLogItem['category'];
          createdAt?: { toDate?: () => Date };
        };
        const dt = raw.createdAt?.toDate ? raw.createdAt.toDate() : new Date();
        return {
          id: d.id,
          title: raw.title,
          detail: raw.detail,
          category:
            raw.category === 'MATCH' ||
            raw.category === 'TOURNAMENT' ||
            raw.category === 'TEAM' ||
            raw.category === 'PLAYER'
              ? raw.category
              : 'MATCH',
          timestampLabel: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
      }),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tournaments');
  }
}

export async function fetchScorerAssignedMatches(uid: string): Promise<Match[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'matches'),
        where('assignedScorerIds', 'array-contains', uid),
        limit(30)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Match, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'matches');
  }
}

export async function uploadTournamentLogo(tournamentId: string, file: File): Promise<string> {
  validateImageUploadFile(file);
  const safeName = sanitizeFileName(file.name);
  const storageRef = ref(storage, `tournament-logos/${tournamentId}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function uploadTournamentBanner(tournamentId: string, file: File): Promise<string> {
  validateImageUploadFile(file);
  const safeName = sanitizeFileName(file.name);
  const storageRef = ref(storage, `tournament-banners/${tournamentId}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function createTournamentDoc(
  tournament: Tournament,
  media?: { logoUrl?: string; bannerUrl?: string }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');

  const logoUrl = media?.logoUrl ?? tournament.logoUrl;
  const bannerUrl = media?.bannerUrl ?? tournament.bannerUrl;

  try {
    await setDoc(doc(db, 'tournaments', tournament.id), {
      name: tournament.name.slice(0, 120),
      shortCode: tournament.shortCode.slice(0, 6),
      district: tournament.district.slice(0, 60),
      venue: tournament.venue.slice(0, 120),
      ballType: tournament.ballType,
      format: tournament.format,
      ...(tournament.stageFormat ? { stageFormat: tournament.stageFormat } : {}),
      oversPerInnings: tournament.oversPerInnings,
      teamCount: tournament.teamCount,
      matchesTotal: tournament.matchesTotal,
      matchesCompleted: tournament.matchesCompleted,
      status: tournament.status,
      startDate: tournament.startDate.slice(0, 32),
      ...(tournament.endDate ? { endDate: tournament.endDate.slice(0, 32) } : {}),
      organizer: tournament.organizer.slice(0, 100),
      ...(logoUrl ? { logoUrl: logoUrl.slice(0, 500) } : {}),
      ...(bannerUrl ? { bannerUrl: bannerUrl.slice(0, 500) } : {}),
      ...(tournament.winPoints !== undefined ? { winPoints: Math.round(tournament.winPoints) } : {}),
      ...(tournament.tiePoints !== undefined ? { tiePoints: Math.round(tournament.tiePoints) } : {}),
      ...(tournament.noResultPoints !== undefined ? { noResultPoints: Math.round(tournament.noResultPoints) } : {}),
      ...(tournament.championTeamId ? { championTeamId: tournament.championTeamId } : {}),
      ...(tournament.playerOfTournament ? { playerOfTournament: tournament.playerOfTournament.slice(0, 120) } : {}),
      published: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `tournaments/${tournament.id}`);
  }
}

export async function updateTournamentDoc(
  tournament: Tournament,
  media?: { logoUrl?: string; bannerUrl?: string }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');

  const logoUrl = media?.logoUrl ?? tournament.logoUrl;
  const bannerUrl = media?.bannerUrl ?? tournament.bannerUrl;

  try {
    const refDoc = doc(db, 'tournaments', tournament.id);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await createTournamentDoc(tournament, media);
      return;
    }
    await updateDoc(refDoc, {
      name: tournament.name.slice(0, 120),
      shortCode: tournament.shortCode.slice(0, 6),
      district: tournament.district.slice(0, 60),
      venue: tournament.venue.slice(0, 120),
      ballType: tournament.ballType,
      format: tournament.format,
      stageFormat: tournament.stageFormat ?? deleteField(),
      oversPerInnings: tournament.oversPerInnings,
      teamCount: tournament.teamCount,
      matchesTotal: tournament.matchesTotal,
      matchesCompleted: tournament.matchesCompleted,
      status: tournament.status,
      startDate: tournament.startDate.slice(0, 32),
      endDate: tournament.endDate ? tournament.endDate.slice(0, 32) : deleteField(),
      organizer: tournament.organizer.slice(0, 100),
      logoUrl: logoUrl ? logoUrl.slice(0, 500) : deleteField(),
      bannerUrl: bannerUrl ? bannerUrl.slice(0, 500) : deleteField(),
      winPoints: tournament.winPoints !== undefined ? Math.round(tournament.winPoints) : deleteField(),
      tiePoints: tournament.tiePoints !== undefined ? Math.round(tournament.tiePoints) : deleteField(),
      noResultPoints: tournament.noResultPoints !== undefined ? Math.round(tournament.noResultPoints) : deleteField(),
      championTeamId: tournament.championTeamId || deleteField(),
      playerOfTournament: tournament.playerOfTournament
        ? tournament.playerOfTournament.slice(0, 120)
        : deleteField(),
      published: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `tournaments/${tournament.id}`);
  }
}

export async function deleteTournamentDoc(tournamentId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');

  try {
    await deleteDoc(doc(db, 'tournaments', tournamentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tournaments/${tournamentId}`);
  }
}

export async function uploadTeamLogo(teamId: string, file: File): Promise<string> {
  validateImageUploadFile(file);
  const safeName = sanitizeFileName(file.name);
  const storageRef = ref(storage, `team-logos/${teamId}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function uploadPlayerPhoto(playerId: string, file: File): Promise<string> {
  validateImageUploadFile(file);
  const safeName = sanitizeFileName(file.name);
  const storageRef = ref(storage, `player-photos/${playerId}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function createTeamDoc(team: Team, logoUrl?: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');
  const effectiveLogo = logoUrl ?? team.logoUrl;

  try {
    await setDoc(doc(db, 'teams', team.id), {
      name: team.name.slice(0, 80),
      shortCode: team.shortCode.slice(0, 4),
      district: team.district.slice(0, 60),
      tournamentId: team.tournamentId,
      ...(team.groupName ? { groupName: team.groupName.slice(0, 40) } : {}),
      captainName: team.captainName.slice(0, 80),
      ...(team.managerName ? { managerName: team.managerName.slice(0, 80) } : {}),
      ...(effectiveLogo ? { logoUrl: effectiveLogo.slice(0, 500) } : {}),
      primaryColor: team.primaryColor,
      secondaryColor: team.secondaryColor,
      matchesPlayed: team.matchesPlayed,
      wins: team.wins,
      losses: team.losses,
      ties: team.ties ?? 0,
      ...(team.noResults !== undefined ? { noResults: team.noResults } : {}),
      points: team.points ?? team.wins * 2 + (team.ties ?? 0) + (team.noResults ?? 0),
      nrr: team.nrr,
      ...(team.runsFor !== undefined ? { runsFor: Math.round(team.runsFor) } : {}),
      ...(team.ballsFacedAdjusted !== undefined ? { ballsFacedAdjusted: Math.round(team.ballsFacedAdjusted) } : {}),
      ...(team.runsAgainst !== undefined ? { runsAgainst: Math.round(team.runsAgainst) } : {}),
      ...(team.ballsBowledAdjusted !== undefined ? { ballsBowledAdjusted: Math.round(team.ballsBowledAdjusted) } : {}),
      ...(team.highestScore !== undefined ? { highestScore: Math.round(team.highestScore) } : {}),
      ...(team.formStreak ? { formStreak: team.formStreak.slice(-5) } : {}),
      published: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `teams/${team.id}`);
  }
}

export async function updateTeamDoc(team: Team, logoUrl?: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');
  const effectiveLogo = logoUrl ?? team.logoUrl;

  try {
    const refDoc = doc(db, 'teams', team.id);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await createTeamDoc(team, logoUrl);
      return;
    }
    await updateDoc(refDoc, {
      name: team.name.slice(0, 80),
      shortCode: team.shortCode.slice(0, 4),
      district: team.district.slice(0, 60),
      tournamentId: team.tournamentId,
      groupName: team.groupName ? team.groupName.slice(0, 40) : deleteField(),
      captainName: team.captainName.slice(0, 80),
      managerName: team.managerName ? team.managerName.slice(0, 80) : deleteField(),
      logoUrl: effectiveLogo ? effectiveLogo.slice(0, 500) : deleteField(),
      primaryColor: team.primaryColor,
      secondaryColor: team.secondaryColor,
      matchesPlayed: team.matchesPlayed,
      wins: team.wins,
      losses: team.losses,
      ties: team.ties ?? 0,
      noResults: team.noResults !== undefined ? team.noResults : deleteField(),
      points: team.points ?? team.wins * 2 + (team.ties ?? 0) + (team.noResults ?? 0),
      nrr: team.nrr,
      runsFor: team.runsFor !== undefined ? Math.round(team.runsFor) : deleteField(),
      ballsFacedAdjusted: team.ballsFacedAdjusted !== undefined ? Math.round(team.ballsFacedAdjusted) : deleteField(),
      runsAgainst: team.runsAgainst !== undefined ? Math.round(team.runsAgainst) : deleteField(),
      ballsBowledAdjusted: team.ballsBowledAdjusted !== undefined ? Math.round(team.ballsBowledAdjusted) : deleteField(),
      highestScore: team.highestScore !== undefined ? Math.round(team.highestScore) : deleteField(),
      formStreak: team.formStreak ? team.formStreak.slice(-5) : deleteField(),
      published: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `teams/${team.id}`);
  }
}

export async function deleteTeamDoc(teamId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');

  try {
    await deleteDoc(doc(db, 'teams', teamId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `teams/${teamId}`);
  }
}

export async function createPlayerDoc(
  player: Player,
  tournamentId: string,
  photoUrl?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');
  const effectivePhoto = photoUrl ?? player.photoUrl;

  try {
    await setDoc(doc(db, 'players', player.id), {
      name: player.name.slice(0, 80),
      teamId: player.teamId,
      tournamentId,
      role: player.role,
      battingStyle: player.battingStyle,
      bowlingStyle: player.bowlingStyle.slice(0, 60),
      ...(effectivePhoto ? { photoUrl: effectivePhoto.slice(0, 500) } : {}),
      jerseyNumber: player.jerseyNumber,
      matches: player.matches,
      runs: player.runs,
      ...(player.ballsFaced !== undefined ? { ballsFaced: Math.round(player.ballsFaced) } : {}),
      ...(player.fours !== undefined ? { fours: Math.round(player.fours) } : {}),
      ...(player.sixes !== undefined ? { sixes: Math.round(player.sixes) } : {}),
      ...(player.highestScore !== undefined ? { highestScore: Math.round(player.highestScore) } : {}),
      wickets: player.wickets,
      ...(player.oversBalls !== undefined ? { oversBalls: Math.round(player.oversBalls) } : {}),
      ...(player.runsConceded !== undefined ? { runsConceded: Math.round(player.runsConceded) } : {}),
      ...(player.maidens !== undefined ? { maidens: Math.round(player.maidens) } : {}),
      ...(player.potmAwards !== undefined ? { potmAwards: Math.round(player.potmAwards) } : {}),
      strikeRate: player.strikeRate,
      economy: player.economy,
      published: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `players/${player.id}`);
  }
}

export async function updatePlayerDoc(
  player: Player,
  tournamentId: string,
  photoUrl?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');
  const effectivePhoto = photoUrl ?? player.photoUrl;

  try {
    const refDoc = doc(db, 'players', player.id);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await createPlayerDoc(player, tournamentId, photoUrl);
      return;
    }
    await updateDoc(refDoc, {
      name: player.name.slice(0, 80),
      teamId: player.teamId,
      tournamentId,
      role: player.role,
      battingStyle: player.battingStyle,
      bowlingStyle: player.bowlingStyle.slice(0, 60),
      photoUrl: effectivePhoto ? effectivePhoto.slice(0, 500) : deleteField(),
      jerseyNumber: player.jerseyNumber,
      matches: player.matches,
      runs: player.runs,
      ballsFaced: player.ballsFaced !== undefined ? Math.round(player.ballsFaced) : deleteField(),
      fours: player.fours !== undefined ? Math.round(player.fours) : deleteField(),
      sixes: player.sixes !== undefined ? Math.round(player.sixes) : deleteField(),
      highestScore: player.highestScore !== undefined ? Math.round(player.highestScore) : deleteField(),
      wickets: player.wickets,
      oversBalls: player.oversBalls !== undefined ? Math.round(player.oversBalls) : deleteField(),
      runsConceded: player.runsConceded !== undefined ? Math.round(player.runsConceded) : deleteField(),
      maidens: player.maidens !== undefined ? Math.round(player.maidens) : deleteField(),
      potmAwards: player.potmAwards !== undefined ? Math.round(player.potmAwards) : deleteField(),
      strikeRate: player.strikeRate,
      economy: player.economy,
      published: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `players/${player.id}`);
  }
}

export async function deletePlayerDoc(playerId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');

  try {
    await deleteDoc(doc(db, 'players', playerId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `players/${playerId}`);
  }
}

const knownExistingMatches = new Set<string>();

export async function matchExistsInFirestore(matchId: string): Promise<boolean> {
  if (knownExistingMatches.has(matchId)) return true;
  try {
    const snap = await getDoc(doc(db, 'matches', matchId));
    if (snap.exists()) {
      knownExistingMatches.add(matchId);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function createMatchDoc(match: Match): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');

  try {
    const batch = writeBatch(db);
    const matchRef = doc(db, 'matches', match.id);
    batch.set(matchRef, {
      matchNumber: match.matchNumber.slice(0, 80),
      tournamentId: match.tournamentId,
      teamAId: match.teamAId,
      teamBId: match.teamBId,
      venue: match.venue.slice(0, 140),
      scheduledAt: match.scheduledAt.slice(0, 60),
      overs: match.overs,
      ballType: match.ballType,
      format: match.format,
      ...(match.stageLabel ? { stageLabel: match.stageLabel.slice(0, 60) } : {}),
      status: match.status,
      tossSummary: match.tossSummary.slice(0, 160),
      ...(match.tossWinnerTeamId ? { tossWinnerTeamId: match.tossWinnerTeamId } : {}),
      ...(match.tossDecision ? { tossDecision: match.tossDecision } : {}),
      ...(match.teamAPlayingXI ? { teamAPlayingXI: match.teamAPlayingXI.slice(0, 15) } : {}),
      ...(match.teamBPlayingXI ? { teamBPlayingXI: match.teamBPlayingXI.slice(0, 15) } : {}),
      ...(match.battingOrderTeamA ? { battingOrderTeamA: match.battingOrderTeamA.slice(0, 15) } : {}),
      ...(match.battingOrderTeamB ? { battingOrderTeamB: match.battingOrderTeamB.slice(0, 15) } : {}),
      ...(match.battingFirstTeamId ? { battingFirstTeamId: match.battingFirstTeamId } : {}),
      ...(match.resultType ? { resultType: match.resultType } : {}),
      ...(match.winnerTeamId ? { winnerTeamId: match.winnerTeamId } : {}),
      ...(match.loserTeamId ? { loserTeamId: match.loserTeamId } : {}),
      ...(match.resultSummary ? { resultSummary: match.resultSummary.slice(0, 200) } : {}),
      ...(match.playerOfMatch ? { playerOfMatch: match.playerOfMatch.slice(0, 120) } : {}),
      ...(match.potmPlayerId ? { potmPlayerId: match.potmPlayerId } : {}),
      ...(match.innings1Summary ? { innings1Summary: match.innings1Summary } : {}),
      ...(match.innings2Summary ? { innings2Summary: match.innings2Summary } : {}),
      ...(match.playerPerformances ? { playerPerformances: match.playerPerformances.slice(0, 30) } : {}),
      ...(match.statsApplied !== undefined ? { statsApplied: match.statsApplied } : {}),
      published: true,
      assignedScorerIds: match.assignedScorerIds?.length ? match.assignedScorerIds.slice(0, 10) : [uid],
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'matches', match.id, 'score_state', 'current'), {
      matchId: match.id,
      status: match.status,
      inningsNumber: 1,
      battingTeamId: match.battingFirstTeamId ?? match.teamAId,
      runs: match.scoreRuns ?? 0,
      wickets: match.scoreWickets ?? 0,
      legalBalls: 0,
      oversDisplay: match.oversBowled ?? '0.0',
      currentRunRate: match.currentRunRate ?? 0,
      recentBalls: match.recentBalls ?? [],
      version: 1,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'matches', match.id, 'broadcast_settings', 'default'), {
      layoutMode: '16:9',
      activeOverlayGraphic: 'NONE',
      showSponsorBanner: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    knownExistingMatches.add(match.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `matches/${match.id}`);
  }
}

export async function updateMatchDoc(match: Match, isAdminUser: boolean): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated user required.');

  try {
    const matchRef = doc(db, 'matches', match.id);
    const snap = await getDoc(matchRef);
    if (!snap.exists()) {
      if (isAdminUser) {
        await createMatchDoc(match);
        return;
      }
      throw new Error('Match has not been published to Cloud Firestore yet.');
    }

    if (isAdminUser) {
      await updateDoc(matchRef, {
        matchNumber: match.matchNumber.slice(0, 80),
        tournamentId: match.tournamentId,
        teamAId: match.teamAId,
        teamBId: match.teamBId,
        venue: match.venue.slice(0, 140),
        scheduledAt: match.scheduledAt.slice(0, 60),
        overs: match.overs,
        ballType: match.ballType,
        format: match.format,
        stageLabel: match.stageLabel ? match.stageLabel.slice(0, 60) : deleteField(),
        status: match.status,
        tossSummary: match.tossSummary.slice(0, 160),
        tossWinnerTeamId: match.tossWinnerTeamId || deleteField(),
        tossDecision: match.tossWinnerTeamId && match.tossDecision ? match.tossDecision : deleteField(),
        ...(match.teamAPlayingXI ? { teamAPlayingXI: match.teamAPlayingXI.slice(0, 15) } : {}),
        ...(match.teamBPlayingXI ? { teamBPlayingXI: match.teamBPlayingXI.slice(0, 15) } : {}),
        ...(match.battingOrderTeamA ? { battingOrderTeamA: match.battingOrderTeamA.slice(0, 15) } : {}),
        ...(match.battingOrderTeamB ? { battingOrderTeamB: match.battingOrderTeamB.slice(0, 15) } : {}),
        ...(match.battingFirstTeamId ? { battingFirstTeamId: match.battingFirstTeamId } : {}),
        resultType: match.resultType ?? deleteField(),
        winnerTeamId: match.winnerTeamId || deleteField(),
        loserTeamId: match.loserTeamId || deleteField(),
        resultSummary: match.resultSummary ? match.resultSummary.slice(0, 200) : deleteField(),
        playerOfMatch: match.playerOfMatch ? match.playerOfMatch.slice(0, 120) : deleteField(),
        potmPlayerId: match.potmPlayerId || deleteField(),
        innings1Summary: match.innings1Summary ?? deleteField(),
        innings2Summary: match.innings2Summary ?? deleteField(),
        playerPerformances: match.playerPerformances
          ? match.playerPerformances.slice(0, 30)
          : deleteField(),
        statsApplied: match.statsApplied !== undefined ? match.statsApplied : deleteField(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(matchRef, {
        status: match.status,
        tossSummary: match.tossSummary.slice(0, 160),
        tossWinnerTeamId: match.tossWinnerTeamId || deleteField(),
        tossDecision: match.tossWinnerTeamId && match.tossDecision ? match.tossDecision : deleteField(),
        ...(match.teamAPlayingXI ? { teamAPlayingXI: match.teamAPlayingXI.slice(0, 15) } : {}),
        ...(match.teamBPlayingXI ? { teamBPlayingXI: match.teamBPlayingXI.slice(0, 15) } : {}),
        ...(match.battingOrderTeamA ? { battingOrderTeamA: match.battingOrderTeamA.slice(0, 15) } : {}),
        ...(match.battingOrderTeamB ? { battingOrderTeamB: match.battingOrderTeamB.slice(0, 15) } : {}),
        ...(match.battingFirstTeamId ? { battingFirstTeamId: match.battingFirstTeamId } : {}),
        ...(match.resultType ? { resultType: match.resultType } : {}),
        ...(match.winnerTeamId ? { winnerTeamId: match.winnerTeamId } : {}),
        ...(match.loserTeamId ? { loserTeamId: match.loserTeamId } : {}),
        ...(match.resultSummary ? { resultSummary: match.resultSummary.slice(0, 200) } : {}),
        ...(match.playerOfMatch ? { playerOfMatch: match.playerOfMatch.slice(0, 120) } : {}),
        ...(match.potmPlayerId ? { potmPlayerId: match.potmPlayerId } : {}),
        ...(match.innings1Summary ? { innings1Summary: match.innings1Summary } : {}),
        ...(match.innings2Summary ? { innings2Summary: match.innings2Summary } : {}),
        ...(match.playerPerformances
          ? { playerPerformances: match.playerPerformances.slice(0, 30) }
          : {}),
        updatedAt: serverTimestamp(),
      });
    }
    knownExistingMatches.add(match.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `matches/${match.id}`);
  }
}

export async function deleteMatchDoc(matchId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'matches', matchId, 'score_state', 'current'));
    batch.delete(doc(db, 'matches', matchId, 'broadcast_settings', 'default'));
    batch.delete(doc(db, 'matches', matchId));
    await batch.commit();
    knownExistingMatches.delete(matchId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `matches/${matchId}`);
  }
}

export async function logActivityDoc(
  title: string,
  detail: string,
  category: ActivityLogItem['category'] | 'AUTH'
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const logId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  try {
    await setDoc(doc(db, 'activity_logs', logId), {
      title: title.slice(0, 140),
      detail: detail.slice(0, 300),
      category,
      actorUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `activity_logs/${logId}`);
  }
}

export interface InningsDoc {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversDisplay: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
}

export interface DeliveryDoc {
  deliveryId: string;
  eventId: string;
  inningsNumber: 1 | 2;
  overNumber: number;
  ballInOver: number;
  strikerName: string;
  nonStrikerName: string;
  bowlerName: string;
  runsBat: number;
  extraType: 'NONE' | 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE' | 'PENALTY' | 'DEAD_BALL';
  extraRuns: number;
  isLegalDelivery: boolean;
  isWicket: boolean;
  dismissalType?: string;
  label: string;
}

export async function publishLiveScoreState(
  matchId: string,
  state: LiveScoreStateDoc,
  resultSummary?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');

  const exists = await matchExistsInFirestore(matchId);
  if (!exists) {
    return;
  }

  const payload: Record<string, unknown> = {
    matchId: state.matchId,
    status: state.status,
    inningsNumber: state.inningsNumber,
    runs: state.runs,
    wickets: state.wickets,
    legalBalls: state.legalBalls,
    oversDisplay: state.oversDisplay,
    currentRunRate: state.currentRunRate,
    recentBalls: state.recentBalls.slice(-12),
    version: state.version,
    updatedAt: serverTimestamp(),
  };

  if (state.oversPerInnings !== undefined) payload.oversPerInnings = state.oversPerInnings;
  if (state.battingTeamId) payload.battingTeamId = state.battingTeamId;
  if (state.targetRuns !== undefined) payload.targetRuns = state.targetRuns;
  if (state.requiredRunRate !== undefined) payload.requiredRunRate = state.requiredRunRate;
  if (state.partnershipRuns !== undefined) payload.partnershipRuns = state.partnershipRuns;
  if (state.partnershipBalls !== undefined) payload.partnershipBalls = state.partnershipBalls;
  if (state.strikerName) payload.strikerName = state.strikerName.slice(0, 80);
  if (state.strikerRuns !== undefined) payload.strikerRuns = state.strikerRuns;
  if (state.strikerBalls !== undefined) payload.strikerBalls = state.strikerBalls;
  if (state.strikerFours !== undefined) payload.strikerFours = state.strikerFours;
  if (state.strikerSixes !== undefined) payload.strikerSixes = state.strikerSixes;
  if (state.nonStrikerName) payload.nonStrikerName = state.nonStrikerName.slice(0, 80);
  if (state.nonStrikerRuns !== undefined) payload.nonStrikerRuns = state.nonStrikerRuns;
  if (state.nonStrikerBalls !== undefined) payload.nonStrikerBalls = state.nonStrikerBalls;
  if (state.nonStrikerFours !== undefined) payload.nonStrikerFours = state.nonStrikerFours;
  if (state.nonStrikerSixes !== undefined) payload.nonStrikerSixes = state.nonStrikerSixes;
  if (state.bowlerName) payload.bowlerName = state.bowlerName.slice(0, 80);
  if (state.bowlerOvers) payload.bowlerOvers = state.bowlerOvers.slice(0, 16);
  if (state.bowlerMaidens !== undefined) payload.bowlerMaidens = state.bowlerMaidens;
  if (state.bowlerRuns !== undefined) payload.bowlerRuns = state.bowlerRuns;
  if (state.bowlerWickets !== undefined) payload.bowlerWickets = state.bowlerWickets;
  if (state.lastAnimationEventId) payload.lastAnimationEventId = state.lastAnimationEventId;
  if (state.lastAnimationType) payload.lastAnimationType = state.lastAnimationType;

  try {
    await setDoc(doc(db, 'matches', matchId, 'score_state', 'current'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `matches/${matchId}/score_state/current`);
  }

  try {
    const matchPatch: Record<string, unknown> = {
      status: state.status,
      updatedAt: serverTimestamp(),
    };
    if (resultSummary) {
      matchPatch.resultSummary = resultSummary.slice(0, 200);
    }
    await updateDoc(doc(db, 'matches', matchId), matchPatch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `matches/${matchId}`);
  }
}

export async function publishInningsDoc(
  matchId: string,
  innings: InningsDoc,
  customInningsId?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  if (!(await matchExistsInFirestore(matchId))) return;
  const inningsId = customInningsId || String(innings.inningsNumber);
  try {
    await setDoc(doc(db, 'matches', matchId, 'innings', inningsId), {
      ...innings,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `matches/${matchId}/innings/${inningsId}`);
  }
}

export async function publishDeliveryDoc(
  matchId: string,
  delivery: DeliveryDoc
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  if (!(await matchExistsInFirestore(matchId))) return;
  const delRef = doc(db, 'matches', matchId, 'deliveries', delivery.deliveryId);
  try {
    const existingSnap = await getDoc(delRef);
    if (existingSnap.exists()) {
      return;
    }
    await setDoc(delRef, {
      deliveryId: delivery.deliveryId,
      eventId: delivery.eventId,
      inningsNumber: delivery.inningsNumber,
      overNumber: delivery.overNumber,
      ballInOver: delivery.ballInOver,
      strikerName: delivery.strikerName.slice(0, 80),
      nonStrikerName: delivery.nonStrikerName.slice(0, 80),
      bowlerName: delivery.bowlerName.slice(0, 80),
      runsBat: delivery.runsBat,
      extraType: delivery.extraType,
      extraRuns: delivery.extraRuns,
      isLegalDelivery: delivery.isLegalDelivery,
      isWicket: delivery.isWicket,
      ...(delivery.dismissalType ? { dismissalType: delivery.dismissalType.slice(0, 40) } : {}),
      label: delivery.label.slice(0, 16),
      actorUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `matches/${matchId}/deliveries/${delivery.deliveryId}`
    );
  }
}

export async function updateBroadcastSettingsDoc(
  matchId: string,
  settings: BroadcastSettingsDoc
): Promise<void> {
  if (!(await matchExistsInFirestore(matchId))) {
    return;
  }
  const payload: Record<string, unknown> = {
    layoutMode: settings.layoutMode,
    activeOverlayGraphic: settings.activeOverlayGraphic,
    showSponsorBanner: settings.showSponsorBanner,
    updatedAt: serverTimestamp(),
  };
  if (settings.manualAnimationEventId) {
    payload.manualAnimationEventId = settings.manualAnimationEventId.slice(0, 128);
  }
  if (settings.manualAnimationType) {
    payload.manualAnimationType = settings.manualAnimationType;
  }
  try {
    await setDoc(doc(db, 'matches', matchId, 'broadcast_settings', 'default'), payload);
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `matches/${matchId}/broadcast_settings/default`
    );
  }
}

export function subscribeMatchDoc(
  matchId: string,
  onData: (match: Match | null) => void
): () => void {
  const path = `matches/${matchId}`;
  return onSnapshot(
    doc(db, 'matches', matchId),
    (snap) => {
      onData(snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<Match, 'id'>) }) : null);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export function subscribeMatchScoreState(
  matchId: string,
  onData: (state: LiveScoreStateDoc | null) => void
): () => void {
  const path = `matches/${matchId}/score_state/current`;
  return onSnapshot(
    doc(db, 'matches', matchId, 'score_state', 'current'),
    (snap) => {
      onData(snap.exists() ? (snap.data() as LiveScoreStateDoc) : null);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export function subscribeMatchDeliveries(
  matchId: string,
  onData: (deliveries: DeliveryDoc[]) => void
): () => void {
  const path = `matches/${matchId}/deliveries`;
  return onSnapshot(
    query(collection(db, 'matches', matchId, 'deliveries'), orderBy('createdAt', 'desc'), limit(250)),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as DeliveryDoc));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribePublishedMatches(onData: (matches: Match[]) => void): () => void {
  const path = 'matches';
  return onSnapshot(
    query(collection(db, 'matches'), where('published', '==', true), limit(40)),
    (snap) => {
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Match, 'id'>),
      }));
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeMatchInnings(
  matchId: string,
  onData: (innings: InningsDoc[]) => void
): () => void {
  const path = `matches/${matchId}/innings`;
  return onSnapshot(
    collection(db, 'matches', matchId, 'innings'),
    (snap) => {
      const items = snap.docs.map((d) => d.data() as InningsDoc);
      items.sort((a, b) => a.inningsNumber - b.inningsNumber);
      onData(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeBroadcastSettings(
  matchId: string,
  onData: (settings: BroadcastSettingsDoc | null) => void
): () => void {
  const path = `matches/${matchId}/broadcast_settings/default`;
  return onSnapshot(
    doc(db, 'matches', matchId, 'broadcast_settings', 'default'),
    (snap) => {
      onData(snap.exists() ? (snap.data() as BroadcastSettingsDoc) : null);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

/**
 * Explicit user-triggered seed action (never called automatically on mount).
 * Seeds realistic Bangladesh cricket tournaments, teams, players, and matches.
 */
export async function seedSampleBangladeshData(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in as Admin before seeding Firestore.');

  const batch = writeBatch(db);

  for (const t of INITIAL_TOURNAMENTS) {
    batch.set(doc(db, 'tournaments', t.id), {
      name: t.name,
      shortCode: t.shortCode,
      district: t.district,
      venue: t.venue,
      ballType: t.ballType,
      format: t.format,
      ...(t.stageFormat ? { stageFormat: t.stageFormat } : {}),
      oversPerInnings: t.oversPerInnings,
      teamCount: t.teamCount,
      matchesTotal: t.matchesTotal,
      matchesCompleted: t.matchesCompleted,
      status: t.status,
      startDate: t.startDate,
      ...(t.endDate ? { endDate: t.endDate } : {}),
      organizer: t.organizer,
      ...(t.winPoints !== undefined ? { winPoints: t.winPoints } : {}),
      ...(t.tiePoints !== undefined ? { tiePoints: t.tiePoints } : {}),
      ...(t.noResultPoints !== undefined ? { noResultPoints: t.noResultPoints } : {}),
      ...(t.championTeamId ? { championTeamId: t.championTeamId } : {}),
      ...(t.playerOfTournament ? { playerOfTournament: t.playerOfTournament } : {}),
      published: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const team of INITIAL_TEAMS) {
    batch.set(doc(db, 'teams', team.id), {
      name: team.name,
      shortCode: team.shortCode,
      district: team.district,
      tournamentId: team.tournamentId,
      ...(team.groupName ? { groupName: team.groupName } : {}),
      captainName: team.captainName,
      ...(team.managerName ? { managerName: team.managerName } : {}),
      primaryColor: team.primaryColor,
      secondaryColor: team.secondaryColor,
      matchesPlayed: team.matchesPlayed,
      wins: team.wins,
      losses: team.losses,
      ties: team.ties ?? 0,
      ...(team.noResults !== undefined ? { noResults: team.noResults } : {}),
      points: team.points ?? team.wins * 2 + (team.ties ?? 0) + (team.noResults ?? 0),
      nrr: team.nrr,
      ...(team.runsFor !== undefined ? { runsFor: team.runsFor } : {}),
      ...(team.ballsFacedAdjusted !== undefined ? { ballsFacedAdjusted: team.ballsFacedAdjusted } : {}),
      ...(team.runsAgainst !== undefined ? { runsAgainst: team.runsAgainst } : {}),
      ...(team.ballsBowledAdjusted !== undefined ? { ballsBowledAdjusted: team.ballsBowledAdjusted } : {}),
      ...(team.highestScore !== undefined ? { highestScore: team.highestScore } : {}),
      ...(team.formStreak ? { formStreak: team.formStreak.slice(-5) } : {}),
      published: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const p of INITIAL_PLAYERS) {
    const team = INITIAL_TEAMS.find((t) => t.id === p.teamId);
    batch.set(doc(db, 'players', p.id), {
      name: p.name,
      teamId: p.teamId,
      tournamentId: team?.tournamentId ?? INITIAL_TOURNAMENTS[0].id,
      role: p.role,
      battingStyle: p.battingStyle,
      bowlingStyle: p.bowlingStyle,
      jerseyNumber: p.jerseyNumber,
      matches: p.matches,
      runs: p.runs,
      ...(p.ballsFaced !== undefined ? { ballsFaced: p.ballsFaced } : {}),
      ...(p.fours !== undefined ? { fours: p.fours } : {}),
      ...(p.sixes !== undefined ? { sixes: p.sixes } : {}),
      ...(p.highestScore !== undefined ? { highestScore: p.highestScore } : {}),
      wickets: p.wickets,
      ...(p.oversBalls !== undefined ? { oversBalls: p.oversBalls } : {}),
      ...(p.runsConceded !== undefined ? { runsConceded: p.runsConceded } : {}),
      ...(p.maidens !== undefined ? { maidens: p.maidens } : {}),
      ...(p.potmAwards !== undefined ? { potmAwards: p.potmAwards } : {}),
      strikeRate: p.strikeRate,
      economy: p.economy,
      published: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const m of INITIAL_MATCHES) {
    batch.set(doc(db, 'matches', m.id), {
      matchNumber: m.matchNumber,
      tournamentId: m.tournamentId,
      teamAId: m.teamAId,
      teamBId: m.teamBId,
      venue: m.venue,
      scheduledAt: m.scheduledAt,
      overs: m.overs,
      ballType: m.ballType,
      format: m.format,
      ...(m.stageLabel ? { stageLabel: m.stageLabel } : {}),
      status: m.status,
      tossSummary: m.tossSummary,
      ...(m.tossWinnerTeamId ? { tossWinnerTeamId: m.tossWinnerTeamId } : {}),
      ...(m.tossDecision ? { tossDecision: m.tossDecision } : {}),
      ...(m.teamAPlayingXI ? { teamAPlayingXI: m.teamAPlayingXI } : {}),
      ...(m.teamBPlayingXI ? { teamBPlayingXI: m.teamBPlayingXI } : {}),
      ...(m.battingOrderTeamA ? { battingOrderTeamA: m.battingOrderTeamA } : {}),
      ...(m.battingOrderTeamB ? { battingOrderTeamB: m.battingOrderTeamB } : {}),
      published: true,
      assignedScorerIds: [uid],
      ...(m.battingFirstTeamId ? { battingFirstTeamId: m.battingFirstTeamId } : {}),
      ...(m.resultType ? { resultType: m.resultType } : {}),
      ...(m.winnerTeamId ? { winnerTeamId: m.winnerTeamId } : {}),
      ...(m.loserTeamId ? { loserTeamId: m.loserTeamId } : {}),
      ...(m.resultSummary ? { resultSummary: m.resultSummary } : {}),
      ...(m.playerOfMatch ? { playerOfMatch: m.playerOfMatch } : {}),
      ...(m.potmPlayerId ? { potmPlayerId: m.potmPlayerId } : {}),
      ...(m.innings1Summary ? { innings1Summary: m.innings1Summary } : {}),
      ...(m.innings2Summary ? { innings2Summary: m.innings2Summary } : {}),
      ...(m.playerPerformances ? { playerPerformances: m.playerPerformances } : {}),
      ...(m.statsApplied !== undefined ? { statsApplied: m.statsApplied } : {}),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'matches', m.id, 'score_state', 'current'), {
      matchId: m.id,
      status: m.status,
      inningsNumber: m.inningsNumber ?? 1,
      battingTeamId: m.battingTeamId ?? m.teamAId,
      runs: m.scoreRuns ?? 0,
      wickets: m.scoreWickets ?? 0,
      legalBalls: 0,
      oversDisplay: m.oversBowled ?? '0.0',
      ...(m.targetRuns !== undefined ? { targetRuns: m.targetRuns } : {}),
      currentRunRate: m.currentRunRate ?? 0,
      ...(m.requiredRunRate !== undefined ? { requiredRunRate: m.requiredRunRate } : {}),
      recentBalls: (m.recentBalls ?? []).slice(-12),
      version: 1,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'matches', m.id, 'broadcast_settings', 'default'), {
      layoutMode: '16:9',
      activeOverlayGraphic: 'NONE',
      showSponsorBanner: true,
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'activity_logs', `act-seed-${Date.now()}`), {
    title: 'Sample Bangladesh tournaments initialized',
    detail: 'Seeded 4 tournaments, 8 teams, 12 players, and 6 matches into Cloud Firestore.',
    category: 'TOURNAMENT',
    actorUid: uid,
    createdAt: serverTimestamp(),
  });

  await batch.commit();
  for (const m of INITIAL_MATCHES) {
    knownExistingMatches.add(m.id);
  }
}

export interface MatchCompletionDetailsPayload {
  resultType: MatchResultType;
  winnerTeamId?: string;
  loserTeamId?: string;
  resultSummary: string;
  playerOfMatch?: string;
  potmPlayerId?: string;
  innings1Summary?: MatchInningsSummary;
  innings2Summary?: MatchInningsSummary;
  playerPerformances?: MatchPlayerPerformance[];
}

/**
 * Persists match completion metadata and atomically rolls up aggregated
 * Team NRR/standings and Player statistics in a batched write when executed by an Admin.
 * Scorers update only the Match document (respecting strict Firestore RBAC rules),
 * while Tournament standings views automatically reconcile unapplied completed fixtures.
 */
export async function finalizeMatchCompletionBatch(params: {
  tournament?: Tournament;
  match: Match;
  teams: Team[];
  players: Player[];
  isAdminUser: boolean;
  details: MatchCompletionDetailsPayload;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated user required.');

  const { tournament, match, teams, players, isAdminUser, details } = params;
  const matchRef = doc(db, 'matches', match.id);
  const matchSnap = await getDoc(matchRef);
  if (!matchSnap.exists()) {
    return;
  }

  const alreadyApplied = Boolean((matchSnap.data() as Partial<Match>).statsApplied || match.statsApplied);
  const shouldApplyAggregates = isAdminUser && !alreadyApplied;
  const updatedMatch: Match = {
    ...match,
    status: 'COMPLETED',
    resultType: details.resultType,
    winnerTeamId: details.winnerTeamId,
    loserTeamId: details.loserTeamId,
    resultSummary: details.resultSummary,
    playerOfMatch: details.playerOfMatch,
    potmPlayerId: details.potmPlayerId,
    innings1Summary: details.innings1Summary,
    innings2Summary: details.innings2Summary,
    playerPerformances: details.playerPerformances,
    statsApplied: shouldApplyAggregates ? true : match.statsApplied,
  };

  try {
    const batch = writeBatch(db);
    const matchPatch: Record<string, unknown> = {
      status: 'COMPLETED',
      resultType: details.resultType,
      resultSummary: details.resultSummary.slice(0, 200),
      updatedAt: serverTimestamp(),
    };
    if (details.winnerTeamId) matchPatch.winnerTeamId = details.winnerTeamId;
    if (details.loserTeamId) matchPatch.loserTeamId = details.loserTeamId;
    if (details.playerOfMatch) matchPatch.playerOfMatch = details.playerOfMatch.slice(0, 120);
    if (details.potmPlayerId) matchPatch.potmPlayerId = details.potmPlayerId;
    if (details.innings1Summary) matchPatch.innings1Summary = details.innings1Summary;
    if (details.innings2Summary) matchPatch.innings2Summary = details.innings2Summary;
    if (details.playerPerformances && details.playerPerformances.length > 0) {
      matchPatch.playerPerformances = details.playerPerformances.slice(0, 30);
    }
    if (shouldApplyAggregates) {
      matchPatch.statsApplied = true;
    }

    batch.update(matchRef, matchPatch);

    if (shouldApplyAggregates) {
      const updatedTeams = buildUpdatedTeamsAfterMatch({
        tournament,
        teams,
        match: updatedMatch,
      });

      const teamSnaps = await Promise.all(
        updatedTeams.map(async (tm) => ({
          team: tm,
          exists: (await getDoc(doc(db, 'teams', tm.id))).exists(),
        }))
      );
      for (const { team: tm, exists } of teamSnaps) {
        if (!exists) continue;
        batch.update(doc(db, 'teams', tm.id), {
          matchesPlayed: tm.matchesPlayed,
          wins: tm.wins,
          losses: tm.losses,
          ties: tm.ties ?? 0,
          noResults: tm.noResults ?? 0,
          points: tm.points ?? 0,
          nrr: tm.nrr,
          runsFor: Math.round(tm.runsFor ?? 0),
          ballsFacedAdjusted: Math.round(tm.ballsFacedAdjusted ?? 0),
          runsAgainst: Math.round(tm.runsAgainst ?? 0),
          ballsBowledAdjusted: Math.round(tm.ballsBowledAdjusted ?? 0),
          highestScore: Math.round(tm.highestScore ?? 0),
          formStreak: (tm.formStreak ?? []).slice(-5),
          updatedAt: serverTimestamp(),
        });
      }

      if (details.playerPerformances && details.playerPerformances.length > 0) {
        const updatedPlayers = buildUpdatedPlayersAfterMatch({
          players,
          performances: details.playerPerformances,
          potmPlayerId: details.potmPlayerId,
        });
        const playerSnaps = await Promise.all(
          updatedPlayers.map(async (pl) => ({
            player: pl,
            exists: (await getDoc(doc(db, 'players', pl.id))).exists(),
          }))
        );
        for (const { player: pl, exists } of playerSnaps) {
          if (!exists) continue;
          batch.update(doc(db, 'players', pl.id), {
            matches: pl.matches,
            runs: pl.runs,
            ballsFaced: Math.round(pl.ballsFaced ?? 0),
            fours: Math.round(pl.fours ?? 0),
            sixes: Math.round(pl.sixes ?? 0),
            highestScore: Math.round(pl.highestScore ?? 0),
            wickets: pl.wickets,
            oversBalls: Math.round(pl.oversBalls ?? 0),
            runsConceded: Math.round(pl.runsConceded ?? 0),
            maidens: Math.round(pl.maidens ?? 0),
            potmAwards: Math.round(pl.potmAwards ?? 0),
            strikeRate: pl.strikeRate,
            economy: pl.economy,
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (tournament) {
        const trnRef = doc(db, 'tournaments', tournament.id);
        const trnSnap = await getDoc(trnRef);
        if (trnSnap.exists()) {
          batch.update(trnRef, {
            matchesCompleted: Math.min(500, (tournament.matchesCompleted ?? 0) + 1),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `matches/${match.id}`);
  }
}

/**
 * Recomputes standings, NRR, and form streaks across all completed fixtures of a tournament
 * and persists the reconciled Team documents and `statsApplied` flags in one atomic batch.
 */
export async function recalculateTournamentStandingsBatch(params: {
  tournament: Tournament;
  teams: Team[];
  matches: Match[];
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated admin required.');

  const { tournament, teams, matches } = params;
  const rows = computeStandingsFromMatchSummaries({
    tournament,
    tournamentId: tournament.id,
    teams,
    matches,
  });

  const trnCompletedMatches = matches.filter(
    (m) => m.tournamentId === tournament.id && m.status === 'COMPLETED'
  );

  try {
    const batch = writeBatch(db);

    const teamChecks = await Promise.all(
      rows.map(async (row) => ({
        row,
        exists: (await getDoc(doc(db, 'teams', row.team.id))).exists(),
      }))
    );

    for (const { row, exists } of teamChecks) {
      if (!exists) continue;
      batch.update(doc(db, 'teams', row.team.id), {
        matchesPlayed: row.played,
        wins: row.wins,
        losses: row.losses,
        ties: row.ties,
        noResults: row.noResults,
        points: row.points,
        nrr: row.nrr,
        runsFor: Math.round(row.runsFor),
        ballsFacedAdjusted: Math.round(row.ballsFacedAdjusted),
        runsAgainst: Math.round(row.runsAgainst),
        ballsBowledAdjusted: Math.round(row.ballsBowledAdjusted),
        highestScore: Math.round(row.highestScore),
        formStreak: row.formStreak.slice(-5),
        updatedAt: serverTimestamp(),
      });
    }

    const matchChecks = await Promise.all(
      trnCompletedMatches
        .filter((m) => !m.statsApplied)
        .map(async (m) => ({
          match: m,
          exists: (await getDoc(doc(db, 'matches', m.id))).exists(),
        }))
    );
    for (const { match: m, exists } of matchChecks) {
      if (!exists) continue;
      batch.update(doc(db, 'matches', m.id), {
        statsApplied: true,
        updatedAt: serverTimestamp(),
      });
    }

    const trnRef = doc(db, 'tournaments', tournament.id);
    if ((await getDoc(trnRef)).exists()) {
      batch.update(trnRef, {
        matchesCompleted: Math.min(500, trnCompletedMatches.length),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `tournaments/${tournament.id}`);
  }
}
