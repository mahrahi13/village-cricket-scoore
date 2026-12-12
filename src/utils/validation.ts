import { BallType, MatchFormat, PlayerRole } from '../types/vcl';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateLoginCredentials(email: string, password: string): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password.trim()) {
    errors.password = 'Password is required.';
  } else if (password.trim().length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateOptionalMediaUrl(url?: string): string | undefined {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 500) {
    return 'Image URL must be 500 characters or fewer.';
  }
  if (trimmed.startsWith('/')) {
    return undefined;
  }
  if (!/^https?:\/\/\S+$/i.test(trimmed)) {
    return 'Enter a valid https:// or http:// image URL.';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Only http:// or https:// image URLs are allowed.';
    }
  } catch {
    return 'Enter a valid https:// or http:// image URL.';
  }
  return undefined;
}

export interface TournamentDraft {
  name: string;
  shortCode: string;
  district: string;
  venue: string;
  ballType: BallType;
  format: MatchFormat;
  oversPerInnings: number;
  teamCount: number;
  startDate: string;
  endDate?: string;
  organizer: string;
  logoUrl?: string;
  bannerUrl?: string;
  winPoints?: number;
  tiePoints?: number;
  noResultPoints?: number;
}

export function validateTournamentDraft(draft: TournamentDraft): ValidationResult {
  const errors: Record<string, string> = {};
  if (!draft.name.trim() || draft.name.trim().length < 4) {
    errors.name = 'Tournament name must be at least 4 characters.';
  }
  if (!draft.shortCode.trim() || draft.shortCode.trim().length < 2 || draft.shortCode.trim().length > 6) {
    errors.shortCode = 'Short code must be 2–6 characters.';
  }
  if (!draft.district.trim()) {
    errors.district = 'District is required.';
  }
  if (!draft.venue.trim()) {
    errors.venue = 'Ground / venue name is required.';
  }
  if (!Number.isFinite(draft.oversPerInnings) || draft.oversPerInnings < 1 || draft.oversPerInnings > 50) {
    errors.oversPerInnings = 'Overs must be between 1 and 50.';
  }
  if (!Number.isFinite(draft.teamCount) || draft.teamCount < 2 || draft.teamCount > 64) {
    errors.teamCount = 'Team count must be between 2 and 64.';
  }
  if (!draft.startDate.trim()) {
    errors.startDate = 'Start date is required.';
  }
  if (draft.endDate?.trim() && draft.startDate.trim() && draft.endDate.trim() < draft.startDate.trim()) {
    errors.endDate = 'End date must be on or after the start date.';
  }
  if (draft.winPoints !== undefined && (!Number.isFinite(draft.winPoints) || draft.winPoints < 1 || draft.winPoints > 10)) {
    errors.winPoints = 'Win points must be between 1 and 10.';
  }
  if (draft.tiePoints !== undefined && (!Number.isFinite(draft.tiePoints) || draft.tiePoints < 0 || draft.tiePoints > 10)) {
    errors.tiePoints = 'Tie points must be between 0 and 10.';
  }
  if (draft.noResultPoints !== undefined && (!Number.isFinite(draft.noResultPoints) || draft.noResultPoints < 0 || draft.noResultPoints > 10)) {
    errors.noResultPoints = 'No Result points must be between 0 and 10.';
  }
  const logoErr = validateOptionalMediaUrl(draft.logoUrl);
  if (logoErr) errors.logoUrl = logoErr;
  const bannerErr = validateOptionalMediaUrl(draft.bannerUrl);
  if (bannerErr) errors.bannerUrl = bannerErr;
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface TeamDraft {
  name: string;
  shortCode: string;
  district: string;
  tournamentId: string;
  groupName?: string;
  captainName: string;
  managerName?: string;
  logoUrl?: string;
}

export function validateTeamDraft(draft: TeamDraft): ValidationResult {
  const errors: Record<string, string> = {};
  if (!draft.name.trim() || draft.name.trim().length < 3) {
    errors.name = 'Team name must be at least 3 characters.';
  }
  if (!draft.shortCode.trim() || draft.shortCode.trim().length < 2 || draft.shortCode.trim().length > 4) {
    errors.shortCode = 'Code must be 2–4 letters.';
  }
  if (!draft.district.trim()) {
    errors.district = 'District is required.';
  }
  if (!draft.tournamentId.trim()) {
    errors.tournamentId = 'Select a tournament.';
  }
  if (draft.groupName && draft.groupName.trim().length > 40) {
    errors.groupName = 'Group name must be 40 characters or fewer.';
  }
  if (!draft.captainName.trim() || draft.captainName.trim().length < 2) {
    errors.captainName = 'Captain name must be at least 2 characters.';
  }
  if (draft.managerName && draft.managerName.trim().length > 80) {
    errors.managerName = 'Manager name must be 80 characters or fewer.';
  }
  const logoErr = validateOptionalMediaUrl(draft.logoUrl);
  if (logoErr) errors.logoUrl = logoErr;
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface MatchDraft {
  matchNumber: string;
  tournamentId: string;
  teamAId: string;
  teamBId: string;
  venue: string;
  scheduledAt: string;
  overs: number;
  ballType: BallType;
  stageLabel?: string;
  teamAPlayingXI?: string[];
  teamBPlayingXI?: string[];
}

export function validateMatchDraft(draft: MatchDraft): ValidationResult {
  const errors: Record<string, string> = {};
  if (!draft.matchNumber.trim() || draft.matchNumber.trim().length < 2) {
    errors.matchNumber = 'Match label must be at least 2 characters.';
  }
  if (!draft.tournamentId.trim()) {
    errors.tournamentId = 'Select a tournament.';
  }
  if (!draft.teamAId.trim() || !draft.teamBId.trim()) {
    errors.teams = 'Select both participating teams.';
  } else if (draft.teamAId === draft.teamBId) {
    errors.teams = 'Team A and Team B must be different teams.';
  }
  if (!draft.venue.trim() || draft.venue.trim().length < 2) {
    errors.venue = 'Venue must be at least 2 characters.';
  }
  if (!draft.scheduledAt.trim() || draft.scheduledAt.trim().length < 2) {
    errors.scheduledAt = 'Schedule date and time is required.';
  }
  if (!Number.isFinite(draft.overs) || draft.overs < 1 || draft.overs > 50) {
    errors.overs = 'Overs must be between 1 and 50.';
  }
  if (draft.teamAPlayingXI && draft.teamAPlayingXI.length > 11) {
    errors.teamAPlayingXI = 'Playing XI cannot exceed 11 players.';
  }
  if (draft.teamBPlayingXI && draft.teamBPlayingXI.length > 11) {
    errors.teamBPlayingXI = 'Playing XI cannot exceed 11 players.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface PlayerDraft {
  name: string;
  teamId: string;
  role: PlayerRole;
  jerseyNumber: number;
  bowlingStyle: string;
  photoUrl?: string;
  matches?: number;
  runs?: number;
  wickets?: number;
  strikeRate?: number;
  economy?: number;
}

export function validatePlayerDraft(draft: PlayerDraft): ValidationResult {
  const errors: Record<string, string> = {};
  if (!draft.name.trim() || draft.name.trim().length < 3) {
    errors.name = 'Player name must be at least 3 characters.';
  }
  if (!draft.teamId.trim()) {
    errors.teamId = 'Select a team.';
  }
  if (!Number.isFinite(draft.jerseyNumber) || draft.jerseyNumber < 0 || draft.jerseyNumber > 999) {
    errors.jerseyNumber = 'Jersey number must be between 0 and 999.';
  }
  const photoErr = validateOptionalMediaUrl(draft.photoUrl);
  if (photoErr) errors.photoUrl = photoErr;
  if (draft.matches !== undefined && (!Number.isFinite(draft.matches) || draft.matches < 0 || draft.matches > 1000)) {
    errors.matches = 'Matches must be between 0 and 1000.';
  }
  if (draft.runs !== undefined && (!Number.isFinite(draft.runs) || draft.runs < 0 || draft.runs > 50000)) {
    errors.runs = 'Runs must be between 0 and 50000.';
  }
  if (draft.wickets !== undefined && (!Number.isFinite(draft.wickets) || draft.wickets < 0 || draft.wickets > 5000)) {
    errors.wickets = 'Wickets must be between 0 and 5000.';
  }
  if (draft.strikeRate !== undefined && (!Number.isFinite(draft.strikeRate) || draft.strikeRate < 0 || draft.strikeRate > 600)) {
    errors.strikeRate = 'Strike rate must be between 0 and 600.';
  }
  if (draft.economy !== undefined && (!Number.isFinite(draft.economy) || draft.economy < 0 || draft.economy > 50)) {
    errors.economy = 'Economy must be between 0 and 50.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
