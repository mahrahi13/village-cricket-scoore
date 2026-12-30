import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react';
import {
  BallType,
  Match,
  MatchFormat,
  MatchResultType,
  MatchStatus,
  Player,
  PlayerRole,
  Team,
  TossDecision,
  Tournament,
  TournamentStageFormat,
  TournamentStatus,
} from '../../types/vcl';
import {
  MIN_BOWLERS_PER_TEAM,
  buildTossSummary,
  evaluatePreMatchReadiness,
  formatMatchOversFormat,
  formatPlayerRoleLabel,
  getFormatDefaultOvers,
  isBowlerRole,
  isPlayerCaptain,
  movePlayerInBattingOrder,
  sortSquadCaptainFirst,
  togglePlayerInPlayingXI,
} from '../../utils/managementHelpers';
import { validateImageUploadFile } from '../../utils/firestoreService';
import {
  validateMatchDraft,
  validateOptionalMediaUrl,
  validatePlayerDraft,
  validateTeamDraft,
  validateTournamentDraft,
} from '../../utils/validation';

interface ModalShellProps {
  title: string;
  subtitle: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  wide = false,
  children,
}) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    role="dialog"
    aria-modal="true"
    aria-labelledby="admin-modal-title"
  >
    <div
      className={`w-full ${
        wide ? 'max-w-3xl' : 'max-w-lg'
      } bg-[#10233D] border border-white/15 rounded-xl overflow-hidden text-white max-h-[92vh] flex flex-col`}
    >
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#071426]/60">
        <div>
          <h2 id="admin-modal-title" className="font-display text-2xl font-bold tracking-tight">
            {title}
          </h2>
          <p className="text-xs text-slate-300">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-6 overflow-y-auto">{children}</div>
    </div>
  </div>
);

interface ConfirmDeleteModalProps {
  title: string;
  description: string;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  title,
  description,
  confirmLabel = 'Delete Permanently',
  onClose,
  onConfirm,
}) => (
  <ModalShell title={title} subtitle="Confirm removal from Cloud Firestore." onClose={onClose}>
    <div className="space-y-5">
      <p className="text-sm text-slate-200 leading-relaxed">{description}</p>
      <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] cursor-pointer"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </ModalShell>
);

interface TournamentFormModalProps {
  initialTournament?: Tournament | null;
  onClose: () => void;
  onSave: (tournament: Tournament, media?: { logoFile?: File; bannerFile?: File }) => void;
}

export const TournamentFormModal: React.FC<TournamentFormModalProps> = ({
  initialTournament,
  onClose,
  onSave,
}) => {
  const isEdit = Boolean(initialTournament);
  const [name, setName] = useState(initialTournament?.name ?? '');
  const [shortCode, setShortCode] = useState(initialTournament?.shortCode ?? '');
  const [district, setDistrict] = useState(initialTournament?.district ?? '');
  const [venue, setVenue] = useState(initialTournament?.venue ?? '');
  const [ballType, setBallType] = useState<BallType>(initialTournament?.ballType ?? 'Tape Tennis');
  const [format, setFormat] = useState<MatchFormat>(initialTournament?.format ?? 'T10');
  const [stageFormat, setStageFormat] = useState<TournamentStageFormat>(
    initialTournament?.stageFormat ?? 'Group + Knockout'
  );
  const [oversPerInnings, setOversPerInnings] = useState(initialTournament?.oversPerInnings ?? 10);
  const [teamCount, setTeamCount] = useState(initialTournament?.teamCount ?? 8);
  const [startDate, setStartDate] = useState(initialTournament?.startDate ?? '2026-12-22');
  const [endDate, setEndDate] = useState(initialTournament?.endDate ?? '2026-12-30');
  const [status, setStatus] = useState<TournamentStatus>(initialTournament?.status ?? 'UPCOMING');
  const [organizer, setOrganizer] = useState(initialTournament?.organizer ?? '');
  const [winPoints, setWinPoints] = useState(initialTournament?.winPoints ?? 2);
  const [tiePoints, setTiePoints] = useState(initialTournament?.tiePoints ?? 1);
  const [noResultPoints, setNoResultPoints] = useState(initialTournament?.noResultPoints ?? 1);
  const [playerOfTournament, setPlayerOfTournament] = useState(
    initialTournament?.playerOfTournament ?? ''
  );
  const [logoUrl, setLogoUrl] = useState(initialTournament?.logoUrl ?? '');
  const [bannerUrl, setBannerUrl] = useState(initialTournament?.bannerUrl ?? '');
  const [logoFile, setLogoFile] = useState<File | undefined>(undefined);
  const [bannerFile, setBannerFile] = useState<File | undefined>(undefined);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleFileSelect = (field: 'logoFile' | 'bannerFile', file?: File) => {
    if (!file) {
      if (field === 'logoFile') setLogoFile(undefined);
      else setBannerFile(undefined);
      return;
    }
    try {
      validateImageUploadFile(file);
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
      if (field === 'logoFile') setLogoFile(file);
      else setBannerFile(file);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [field]: err instanceof Error ? err.message : 'Invalid image file.',
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateTournamentDraft({
      name,
      shortCode,
      district,
      venue,
      ballType,
      format,
      oversPerInnings: Number(oversPerInnings),
      teamCount: Number(teamCount),
      startDate,
      endDate,
      organizer,
      logoUrl,
      bannerUrl,
      winPoints: Number(winPoints),
      tiePoints: Number(tiePoints),
      noResultPoints: Number(noResultPoints),
    });
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    onSave(
      {
        id: initialTournament?.id ?? `trn-${Date.now()}`,
        name: name.trim(),
        shortCode: shortCode.trim().toUpperCase(),
        district: district.trim(),
        venue: venue.trim(),
        ballType,
        format,
        stageFormat,
        oversPerInnings: Number(oversPerInnings),
        teamCount: Number(teamCount),
        matchesTotal: initialTournament?.matchesTotal ?? Math.max(Number(teamCount) - 1, 4),
        matchesCompleted: initialTournament?.matchesCompleted ?? 0,
        status,
        startDate,
        endDate: endDate.trim() || undefined,
        organizer: organizer.trim() || 'Local Cricket Committee',
        winPoints: Number(winPoints),
        tiePoints: Number(tiePoints),
        noResultPoints: Number(noResultPoints),
        championTeamId: initialTournament?.championTeamId,
        playerOfTournament: playerOfTournament.trim() || undefined,
        logoUrl: logoUrl.trim() || undefined,
        bannerUrl: bannerUrl.trim() || undefined,
      },
      logoFile || bannerFile ? { logoFile, bannerFile } : undefined
    );
    onClose();
  };

  return (
    <ModalShell
      title={isEdit ? 'Edit Tournament' : 'Create Tournament'}
      subtitle="Configure format, schedule dates, ground rules, and branding media."
      onClose={onClose}
      wide
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="trn-name" className="block text-xs font-medium text-slate-300 mb-1">
              Tournament Name
            </label>
            <input
              id="trn-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Rangpur Floodlight Tape Cup"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.name && <p className="text-xs text-[#FF8A24] mt-1">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="trn-code" className="block text-xs font-medium text-slate-300 mb-1">
              Short Code (2–6 chars)
            </label>
            <input
              id="trn-code"
              type="text"
              maxLength={6}
              value={shortCode}
              onChange={(e) => setShortCode(e.target.value)}
              placeholder="RFTC"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white uppercase focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.shortCode && <p className="text-xs text-[#FF8A24] mt-1">{errors.shortCode}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="trn-district" className="block text-xs font-medium text-slate-300 mb-1">
              District
            </label>
            <input
              id="trn-district"
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Rangpur"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.district && <p className="text-xs text-[#FF8A24] mt-1">{errors.district}</p>}
          </div>
          <div>
            <label htmlFor="trn-venue" className="block text-xs font-medium text-slate-300 mb-1">
              Primary Ground / Venue
            </label>
            <input
              id="trn-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Rangpur Cricket Garden"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.venue && <p className="text-xs text-[#FF8A24] mt-1">{errors.venue}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label htmlFor="trn-ball" className="block text-xs font-medium text-slate-300 mb-1">
              Ball Type
            </label>
            <select
              id="trn-ball"
              value={ballType}
              onChange={(e) => setBallType(e.target.value as BallType)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            >
              <option value="Tape Tennis">Tape Tennis</option>
              <option value="Hard Tennis">Hard Tennis</option>
              <option value="Leather Ball">Leather Ball</option>
            </select>
          </div>
          <div>
            <label htmlFor="trn-format" className="block text-xs font-medium text-slate-300 mb-1">
              Match Format
            </label>
            <select
              id="trn-format"
              value={format}
              onChange={(e) => {
                const nextFormat = e.target.value as MatchFormat;
                setFormat(nextFormat);
                const defaultOvers = getFormatDefaultOvers(nextFormat);
                if (defaultOvers !== null) {
                  setOversPerInnings(defaultOvers);
                }
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            >
              <option value="T10">T10</option>
              <option value="T12">T12</option>
              <option value="T15">T15</option>
              <option value="T20">T20</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
          <div>
            <label htmlFor="trn-stage" className="block text-xs font-medium text-slate-300 mb-1">
              Structure
            </label>
            <select
              id="trn-stage"
              value={stageFormat}
              onChange={(e) => setStageFormat(e.target.value as TournamentStageFormat)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            >
              <option value="League">League</option>
              <option value="Knockout">Knockout</option>
              <option value="Group + Knockout">Group + Knockout</option>
            </select>
          </div>
          <div>
            <label htmlFor="trn-overs" className="block text-xs font-medium text-slate-300 mb-1">
              Overs / Innings
            </label>
            <input
              id="trn-overs"
              type="number"
              min={1}
              max={50}
              value={oversPerInnings}
              onChange={(e) => setOversPerInnings(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.oversPerInnings && (
              <p className="text-xs text-[#FF8A24] mt-1">{errors.oversPerInnings}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label htmlFor="trn-teams" className="block text-xs font-medium text-slate-300 mb-1">
              Target Teams
            </label>
            <input
              id="trn-teams"
              type="number"
              min={2}
              max={64}
              value={teamCount}
              onChange={(e) => setTeamCount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.teamCount && <p className="text-xs text-[#FF8A24] mt-1">{errors.teamCount}</p>}
          </div>
          <div>
            <label htmlFor="trn-status" className="block text-xs font-medium text-slate-300 mb-1">
              Status
            </label>
            <select
              id="trn-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TournamentStatus)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            >
              <option value="UPCOMING">UPCOMING</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
          <div>
            <label htmlFor="trn-date" className="block text-xs font-medium text-slate-300 mb-1">
              Start Date
            </label>
            <input
              id="trn-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.startDate && <p className="text-xs text-[#FF8A24] mt-1">{errors.startDate}</p>}
          </div>
          <div>
            <label htmlFor="trn-end-date" className="block text-xs font-medium text-slate-300 mb-1">
              End Date
            </label>
            <input
              id="trn-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.endDate && <p className="text-xs text-[#FF8A24] mt-1">{errors.endDate}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="trn-org" className="block text-xs font-medium text-slate-300 mb-1">
              Organizer
            </label>
            <input
              id="trn-org"
              type="text"
              value={organizer}
              onChange={(e) => setOrganizer(e.target.value)}
              placeholder="Rangpur Sporting Forum"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
          </div>
          <div>
            <label htmlFor="trn-pot" className="block text-xs font-medium text-slate-300 mb-1">
              Player of the Tournament (Optional)
            </label>
            <input
              id="trn-pot"
              type="text"
              value={playerOfTournament}
              onChange={(e) => setPlayerOfTournament(e.target.value)}
              placeholder="e.g., Towhidul Islam (218 runs, 9 wkts)"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="trn-win-pts" className="block text-xs font-medium text-slate-300 mb-1">
              Win Points
            </label>
            <input
              id="trn-win-pts"
              type="number"
              min={1}
              max={10}
              value={winPoints}
              onChange={(e) => setWinPoints(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.winPoints && <p className="text-xs text-[#FF8A24] mt-1">{errors.winPoints}</p>}
          </div>
          <div>
            <label htmlFor="trn-tie-pts" className="block text-xs font-medium text-slate-300 mb-1">
              Tie Points
            </label>
            <input
              id="trn-tie-pts"
              type="number"
              min={0}
              max={10}
              value={tiePoints}
              onChange={(e) => setTiePoints(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.tiePoints && <p className="text-xs text-[#FF8A24] mt-1">{errors.tiePoints}</p>}
          </div>
          <div>
            <label htmlFor="trn-nr-pts" className="block text-xs font-medium text-slate-300 mb-1">
              No Result Pts
            </label>
            <input
              id="trn-nr-pts"
              type="number"
              min={0}
              max={10}
              value={noResultPoints}
              onChange={(e) => setNoResultPoints(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.noResultPoints && (
              <p className="text-xs text-[#FF8A24] mt-1">{errors.noResultPoints}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2 p-3 rounded-lg bg-[#071426]/60 border border-white/10">
            <label htmlFor="trn-logo-url" className="block text-xs font-medium text-slate-300">
              Tournament Logo URL (https://...)
            </label>
            <div className="flex items-center gap-2">
              {logoUrl.trim() && !validateOptionalMediaUrl(logoUrl) && (
                <img
                  src={logoUrl.trim()}
                  alt="Tournament logo preview"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded object-cover border border-white/15 shrink-0"
                />
              )}
              <input
                id="trn-logo-url"
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
                className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00D9FF]"
              />
            </div>
            {errors.logoUrl && <p className="text-xs text-[#FF8A24]">{errors.logoUrl}</p>}
            <label htmlFor="trn-logo" className="block text-[11px] text-slate-400 pt-1">
              Or upload file (PNG/JPG/WebP ≤ 2MB · requires Storage)
            </label>
            <input
              id="trn-logo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handleFileSelect('logoFile', e.target.files?.[0])}
              className="w-full text-xs text-slate-300 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border file:border-white/15 file:bg-[#071426] file:text-white file:text-[11px] file:font-medium hover:file:bg-white/10"
            />
            {errors.logoFile && <p className="text-xs text-[#FF8A24]">{errors.logoFile}</p>}
          </div>

          <div className="space-y-2 p-3 rounded-lg bg-[#071426]/60 border border-white/10">
            <label htmlFor="trn-banner-url" className="block text-xs font-medium text-slate-300">
              Tournament Banner URL (16:9 · https://...)
            </label>
            <div className="flex items-center gap-2">
              {bannerUrl.trim() && !validateOptionalMediaUrl(bannerUrl) && (
                <img
                  src={bannerUrl.trim()}
                  alt="Tournament banner preview"
                  referrerPolicy="no-referrer"
                  className="w-14 h-9 rounded object-cover border border-white/15 shrink-0"
                />
              )}
              <input
                id="trn-banner-url"
                type="url"
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="https://example.com/banner.jpg"
                className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00D9FF]"
              />
            </div>
            {errors.bannerUrl && <p className="text-xs text-[#FF8A24]">{errors.bannerUrl}</p>}
            <label htmlFor="trn-banner" className="block text-[11px] text-slate-400 pt-1">
              Or upload file (PNG/JPG/WebP ≤ 2MB · requires Storage)
            </label>
            <input
              id="trn-banner"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handleFileSelect('bannerFile', e.target.files?.[0])}
              className="w-full text-xs text-slate-300 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border file:border-white/15 file:bg-[#071426] file:text-white file:text-[11px] file:font-medium hover:file:bg-white/10"
            />
            {errors.bannerFile && <p className="text-xs text-[#FF8A24]">{errors.bannerFile}</p>}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] cursor-pointer"
          >
            {isEdit ? 'Save Changes' : 'Save Tournament'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

interface TeamFormModalProps {
  tournaments: Tournament[];
  initialTeam?: Team | null;
  onClose: () => void;
  onSave: (team: Team, logoFile?: File) => void;
}

export const TeamFormModal: React.FC<TeamFormModalProps> = ({
  tournaments,
  initialTeam,
  onClose,
  onSave,
}) => {
  const isEdit = Boolean(initialTeam);
  const [name, setName] = useState(initialTeam?.name ?? '');
  const [shortCode, setShortCode] = useState(initialTeam?.shortCode ?? '');
  const [district, setDistrict] = useState(initialTeam?.district ?? '');
  const [tournamentId, setTournamentId] = useState(
    initialTeam?.tournamentId ?? tournaments[0]?.id ?? ''
  );
  const [groupName, setGroupName] = useState(initialTeam?.groupName ?? '');
  const [captainName, setCaptainName] = useState(initialTeam?.captainName ?? '');
  const [managerName, setManagerName] = useState(initialTeam?.managerName ?? '');
  const [primaryColor, setPrimaryColor] = useState(initialTeam?.primaryColor ?? '#00D9FF');
  const [logoUrl, setLogoUrl] = useState(initialTeam?.logoUrl ?? '');
  const [logoFile, setLogoFile] = useState<File | undefined>(undefined);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleLogoFileChange = (file?: File) => {
    if (!file) {
      setLogoFile(undefined);
      return;
    }
    try {
      validateImageUploadFile(file);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.logoFile;
        return next;
      });
      setLogoFile(file);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        logoFile: err instanceof Error ? err.message : 'Invalid logo image.',
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateTeamDraft({
      name,
      shortCode,
      district,
      tournamentId,
      groupName,
      captainName,
      managerName,
      logoUrl,
    });
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    onSave(
      {
        ...(initialTeam ?? {}),
        id: initialTeam?.id ?? `team-${Date.now()}`,
        name: name.trim(),
        shortCode: shortCode.trim().toUpperCase(),
        district: district.trim(),
        tournamentId,
        groupName: groupName.trim() || undefined,
        captainName: captainName.trim(),
        managerName: managerName.trim() || undefined,
        logoUrl: logoUrl.trim() || undefined,
        primaryColor,
        secondaryColor: initialTeam?.secondaryColor ?? '#071426',
        matchesPlayed: initialTeam?.matchesPlayed ?? 0,
        wins: initialTeam?.wins ?? 0,
        losses: initialTeam?.losses ?? 0,
        ties: initialTeam?.ties ?? 0,
        noResults: initialTeam?.noResults ?? 0,
        points: initialTeam?.points ?? (initialTeam?.wins ?? 0) * 2,
        nrr: initialTeam?.nrr ?? 0,
      },
      logoFile
    );
    onClose();
  };

  return (
    <ModalShell
      title={isEdit ? 'Edit Team' : 'Register Team'}
      subtitle="Configure club identity, captain, team manager, and crest logo."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="team-name" className="block text-xs font-medium text-slate-300 mb-1">
            Team Name
          </label>
          <input
            id="team-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Khulna Sundarban Strikers"
            className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
          />
          {errors.name && <p className="text-xs text-[#FF8A24] mt-1">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="team-code" className="block text-xs font-medium text-slate-300 mb-1">
              Short Code (2–4 letters)
            </label>
            <input
              id="team-code"
              type="text"
              maxLength={4}
              value={shortCode}
              onChange={(e) => setShortCode(e.target.value)}
              placeholder="KSS"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white uppercase focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.shortCode && <p className="text-xs text-[#FF8A24] mt-1">{errors.shortCode}</p>}
          </div>
          <div>
            <label htmlFor="team-district" className="block text-xs font-medium text-slate-300 mb-1">
              District
            </label>
            <input
              id="team-district"
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Khulna"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.district && <p className="text-xs text-[#FF8A24] mt-1">{errors.district}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label htmlFor="team-tournament" className="block text-xs font-medium text-slate-300 mb-1">
              Tournament
            </label>
            <select
              id="team-tournament"
              value={tournamentId}
              onChange={(e) => setTournamentId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            {errors.tournamentId && (
              <p className="text-xs text-[#FF8A24] mt-1">{errors.tournamentId}</p>
            )}
          </div>
          <div>
            <label htmlFor="team-group" className="block text-xs font-medium text-slate-300 mb-1">
              Group / Pool
            </label>
            <input
              id="team-group"
              type="text"
              maxLength={40}
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="e.g., Group A"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.groupName && (
              <p className="text-xs text-[#FF8A24] mt-1">{errors.groupName}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="team-captain" className="block text-xs font-medium text-[#F5C451] mb-1">
              Team Captain (Shown First)
            </label>
            <input
              id="team-captain"
              type="text"
              value={captainName}
              onChange={(e) => setCaptainName(e.target.value)}
              placeholder="Imrul Kayes"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-[#F5C451]/40 text-sm text-white focus:outline-none focus:border-[#F5C451]"
            />
            {errors.captainName && (
              <p className="text-xs text-[#FF8A24] mt-1">{errors.captainName}</p>
            )}
          </div>
          <div>
            <label htmlFor="team-manager" className="block text-xs font-medium text-slate-300 mb-1">
              Team Manager
            </label>
            <input
              id="team-manager"
              type="text"
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              placeholder="Kamal Uddin"
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.managerName && (
              <p className="text-xs text-[#FF8A24] mt-1">{errors.managerName}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="team-color" className="block text-xs font-medium text-slate-300 mb-1">
              Jersey Crest Accent
            </label>
            <select
              id="team-color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            >
              <option value="#00D9FF">Electric Cyan</option>
              <option value="#FF8A24">Broadcast Orange</option>
              <option value="#10B981">Emerald Green</option>
              <option value="#F59E0B">Marigold Gold</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="team-logo-url" className="block text-xs font-medium text-slate-300 mb-1">
              Team Logo URL (https://...)
            </label>
            <div className="flex items-center gap-2">
              {logoUrl.trim() && !validateOptionalMediaUrl(logoUrl) && (
                <img
                  src={logoUrl.trim()}
                  alt="Team logo preview"
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded object-cover border border-white/15 shrink-0"
                />
              )}
              <input
                id="team-logo-url"
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/crest.png"
                className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00D9FF]"
              />
            </div>
            {errors.logoUrl && <p className="text-xs text-[#FF8A24]">{errors.logoUrl}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="team-logo" className="block text-xs font-medium text-slate-300 mb-1">
            Or Upload Team Logo (PNG/JPG/WebP ≤ 2MB · requires Storage)
          </label>
          <input
            id="team-logo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => handleLogoFileChange(e.target.files?.[0])}
            className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-white/15 file:bg-[#071426] file:text-white file:text-xs file:font-medium hover:file:bg-white/10"
          />
          {errors.logoFile && <p className="text-xs text-[#FF8A24] mt-1">{errors.logoFile}</p>}
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] cursor-pointer"
          >
            {isEdit ? 'Save Team Changes' : 'Register Team'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

interface MatchFormModalProps {
  tournaments: Tournament[];
  teams: Team[];
  players: Player[];
  initialMatch?: Match | null;
  defaultTournamentId?: string;
  initialTab?: 'setup' | 'lineup' | 'toss';
  canEditDetails?: boolean;
  onQuickAddPlayer?: (player: Player) => void;
  onClose: () => void;
  onSave: (match: Match) => void;
}

export const MatchFormModal: React.FC<MatchFormModalProps> = ({
  tournaments,
  teams,
  players,
  initialMatch,
  defaultTournamentId,
  initialTab = 'setup',
  canEditDetails = true,
  onQuickAddPlayer,
  onClose,
  onSave,
}) => {
  const isEdit = Boolean(initialMatch);
  const [activeTab, setActiveTab] = useState<'setup' | 'lineup' | 'toss'>(
    canEditDetails ? initialTab : initialTab === 'setup' ? 'lineup' : initialTab
  );

  const initialTrn =
    tournaments.find((t) => t.id === (initialMatch?.tournamentId ?? defaultTournamentId)) ??
    tournaments[0];
  const initialTrnTeams = initialTrn
    ? teams.filter((t) => t.tournamentId === initialTrn.id)
    : teams;
  const fallbackTeams = initialTrnTeams.length >= 2 ? initialTrnTeams : teams;

  const [matchNumber, setMatchNumber] = useState(initialMatch?.matchNumber ?? '');
  const [tournamentId, setTournamentId] = useState(
    initialMatch?.tournamentId ?? initialTrn?.id ?? ''
  );
  const [teamAId, setTeamAId] = useState(
    initialMatch?.teamAId ?? fallbackTeams[0]?.id ?? ''
  );
  const [teamBId, setTeamBId] = useState(
    initialMatch?.teamBId ?? fallbackTeams[1]?.id ?? fallbackTeams[0]?.id ?? ''
  );
  const [venue, setVenue] = useState(
    initialMatch?.venue ??
      (initialTrn ? `${initialTrn.venue}, ${initialTrn.district}` : '')
  );
  const [scheduledAt, setScheduledAt] = useState(
    initialMatch?.scheduledAt ?? 'Tomorrow · 19:00 BST'
  );
  const [overs, setOvers] = useState(
    initialMatch?.overs ?? initialTrn?.oversPerInnings ?? 10
  );
  const [ballType, setBallType] = useState<BallType>(
    initialMatch?.ballType ?? initialTrn?.ballType ?? 'Tape Tennis'
  );
  const [stageLabel, setStageLabel] = useState(initialMatch?.stageLabel ?? '');
  const [status, setStatus] = useState<MatchStatus>(initialMatch?.status ?? 'UPCOMING');
  const [tossWinnerTeamId, setTossWinnerTeamId] = useState<string>(
    initialMatch?.tossWinnerTeamId ?? ''
  );
  const [tossDecision, setTossDecision] = useState<TossDecision>(
    initialMatch?.tossDecision ?? 'BAT'
  );
  const [resultType, setResultType] = useState<MatchResultType>(
    initialMatch?.resultType ?? 'WIN'
  );
  const [winnerTeamId, setWinnerTeamId] = useState<string>(
    initialMatch?.winnerTeamId ?? ''
  );
  const [resultSummary, setResultSummary] = useState(initialMatch?.resultSummary ?? '');
  const [playerOfMatch, setPlayerOfMatch] = useState(initialMatch?.playerOfMatch ?? '');

  const teamA = teams.find((t) => t.id === teamAId);
  const teamB = teams.find((t) => t.id === teamBId);

  const teamAPlayers = useMemo(
    () =>
      sortSquadCaptainFirst(
        players.filter((p) => p.teamId === teamAId),
        teamA?.captainName
      ),
    [players, teamAId, teamA?.captainName]
  );
  const teamBPlayers = useMemo(
    () =>
      sortSquadCaptainFirst(
        players.filter((p) => p.teamId === teamBId),
        teamB?.captainName
      ),
    [players, teamBId, teamB?.captainName]
  );

  const teamABowlerCount = useMemo(
    () => teamAPlayers.filter((p) => isBowlerRole(p.role)).length,
    [teamAPlayers]
  );
  const teamBBowlerCount = useMemo(
    () => teamBPlayers.filter((p) => isBowlerRole(p.role)).length,
    [teamBPlayers]
  );

  const [teamAPlayingXI, setTeamAPlayingXI] = useState<string[]>(
    initialMatch?.teamAPlayingXI ?? teamAPlayers.slice(0, 11).map((p) => p.id)
  );
  const [teamBPlayingXI, setTeamBPlayingXI] = useState<string[]>(
    initialMatch?.teamBPlayingXI ?? teamBPlayers.slice(0, 11).map((p) => p.id)
  );
  const [battingOrderTeamA, setBattingOrderTeamA] = useState<string[]>(
    initialMatch?.battingOrderTeamA ??
      initialMatch?.teamAPlayingXI ??
      teamAPlayers.slice(0, 11).map((p) => p.id)
  );
  const [battingOrderTeamB, setBattingOrderTeamB] = useState<string[]>(
    initialMatch?.battingOrderTeamB ??
      initialMatch?.teamBPlayingXI ??
      teamBPlayers.slice(0, 11).map((p) => p.id)
  );
  const [quickPlayerA, setQuickPlayerA] = useState('');
  const [quickRoleA, setQuickRoleA] = useState<PlayerRole>('Bowler');
  const [quickPlayerB, setQuickPlayerB] = useState('');
  const [quickRoleB, setQuickRoleB] = useState<PlayerRole>('Bowler');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const readiness = useMemo(
    () =>
      evaluatePreMatchReadiness(
        Math.max(teamAPlayingXI.length, 0),
        Math.max(teamBPlayingXI.length, 0),
        tossWinnerTeamId || undefined,
        tossWinnerTeamId ? tossDecision : undefined,
        2,
        teamABowlerCount,
        teamBBowlerCount,
        MIN_BOWLERS_PER_TEAM
      ),
    [
      teamAPlayingXI.length,
      teamBPlayingXI.length,
      tossWinnerTeamId,
      tossDecision,
      teamABowlerCount,
      teamBBowlerCount,
    ]
  );

  const handleQuickAdd = (side: 'A' | 'B') => {
    if (!onQuickAddPlayer) return;
    const raw = (side === 'A' ? quickPlayerA : quickPlayerB).trim();
    if (raw.length < 2) return;
    const targetTeamId = side === 'A' ? teamAId : teamBId;
    const chosenRole: PlayerRole = side === 'A' ? quickRoleA : quickRoleB;
    const existingList = side === 'A' ? teamAPlayers : teamBPlayers;
    const newId = `plr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const newPlayer: Player = {
      id: newId,
      name: raw.slice(0, 80),
      teamId: targetTeamId,
      role: chosenRole,
      battingStyle: 'Right-hand bat',
      bowlingStyle: isBowlerRole(chosenRole) ? 'Right-arm medium' : 'None',
      jerseyNumber: existingList.length + 1,
      matches: 0,
      runs: 0,
      wickets: 0,
      strikeRate: 0,
      economy: 0,
    };
    onQuickAddPlayer(newPlayer);
    if (side === 'A') {
      if (teamAPlayingXI.length < 11) {
        setTeamAPlayingXI((prev) => [...prev, newId]);
        setBattingOrderTeamA((prev) => [...prev, newId]);
      }
      setQuickPlayerA('');
    } else {
      if (teamBPlayingXI.length < 11) {
        setTeamBPlayingXI((prev) => [...prev, newId]);
        setBattingOrderTeamB((prev) => [...prev, newId]);
      }
      setQuickPlayerB('');
    }
  };

  const handleTournamentChange = (id: string) => {
    setTournamentId(id);
    const found = tournaments.find((t) => t.id === id);
    if (found) {
      setVenue(`${found.venue}, ${found.district}`);
      setOvers(found.oversPerInnings);
      setBallType(found.ballType);
      const trnTeams = teams.filter((t) => t.tournamentId === id);
      if (trnTeams.length >= 2) {
        setTeamAId(trnTeams[0].id);
        setTeamBId(trnTeams[1].id);
        const aIds = players.filter((p) => p.teamId === trnTeams[0].id).slice(0, 11).map((p) => p.id);
        const bIds = players.filter((p) => p.teamId === trnTeams[1].id).slice(0, 11).map((p) => p.id);
        setTeamAPlayingXI(aIds);
        setBattingOrderTeamA(aIds);
        setTeamBPlayingXI(bIds);
        setBattingOrderTeamB(bIds);
      }
    }
  };

  const handleTeamAChange = (nextTeamAId: string) => {
    setTeamAId(nextTeamAId);
    const aIds = players.filter((p) => p.teamId === nextTeamAId).slice(0, 11).map((p) => p.id);
    setTeamAPlayingXI(aIds);
    setBattingOrderTeamA(aIds);
  };

  const handleTeamBChange = (nextTeamBId: string) => {
    setTeamBId(nextTeamBId);
    const bIds = players.filter((p) => p.teamId === nextTeamBId).slice(0, 11).map((p) => p.id);
    setTeamBPlayingXI(bIds);
    setBattingOrderTeamB(bIds);
  };

  const toggleTeamAPlayer = (playerId: string) => {
    const nextXI = togglePlayerInPlayingXI(teamAPlayingXI, playerId, 11);
    setTeamAPlayingXI(nextXI);
    if (nextXI.includes(playerId) && !battingOrderTeamA.includes(playerId)) {
      setBattingOrderTeamA([...battingOrderTeamA, playerId]);
    } else if (!nextXI.includes(playerId)) {
      setBattingOrderTeamA(battingOrderTeamA.filter((id) => id !== playerId));
    }
  };

  const toggleTeamBPlayer = (playerId: string) => {
    const nextXI = togglePlayerInPlayingXI(teamBPlayingXI, playerId, 11);
    setTeamBPlayingXI(nextXI);
    if (nextXI.includes(playerId) && !battingOrderTeamB.includes(playerId)) {
      setBattingOrderTeamB([...battingOrderTeamB, playerId]);
    } else if (!nextXI.includes(playerId)) {
      setBattingOrderTeamB(battingOrderTeamB.filter((id) => id !== playerId));
    }
  };

  const previewToss = buildTossSummary(
    tossWinnerTeamId || undefined,
    tossWinnerTeamId ? tossDecision : undefined,
    teams,
    teamAId,
    teamBId
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateMatchDraft({
      matchNumber,
      tournamentId,
      teamAId,
      teamBId,
      venue,
      scheduledAt,
      overs: Number(overs),
      ballType,
      stageLabel,
      teamAPlayingXI,
      teamBPlayingXI,
    });
    if (!res.valid) {
      setErrors(res.errors);
      if (
        (res.errors.teamAPlayingXI || res.errors.teamBPlayingXI) &&
        !res.errors.matchNumber &&
        !res.errors.tournamentId &&
        !res.errors.teams &&
        !res.errors.venue &&
        !res.errors.scheduledAt &&
        !res.errors.overs
      ) {
        setActiveTab('lineup');
      } else if (canEditDetails) {
        setActiveTab('setup');
      }
      return;
    }

    if (status === 'LIVE' && !readiness.readyToGoLive) {
      const nextErr: Record<string, string> = {};
      if (!readiness.squadsReady) {
        nextErr.preMatch =
          'লাইভ করার আগে দুই টিমেরই প্লেয়ার নাম যুক্ত করা আবশ্যক (কমপক্ষে ২ জন করে)।';
        setActiveTab('lineup');
      } else if (!readiness.tossReady) {
        nextErr.preMatch = 'লাইভ করার আগে টস সম্পন্ন করুন (বিজয়ী টিম ও সিদ্ধান্ত নির্বাচন করুন)।';
        setActiveTab('toss');
      }
      setErrors(nextErr);
      return;
    }

    const format = formatMatchOversFormat(Number(overs));
    const effectiveBattingFirst =
      previewToss.battingFirstTeamId ?? initialMatch?.battingFirstTeamId ?? teamAId;
    const effectiveWinner =
      status === 'COMPLETED' && resultType === 'WIN' ? winnerTeamId || undefined : undefined;
    const effectiveLoser =
      effectiveWinner ? (effectiveWinner === teamAId ? teamBId : teamAId) : undefined;
    const effectiveSummary =
      status === 'COMPLETED'
        ? resultSummary.trim() ||
          (resultType === 'NO_RESULT'
            ? 'Match Abandoned · No Result'
            : resultType === 'TIE'
              ? 'Match Tied'
              : undefined)
        : resultSummary.trim() || undefined;

    onSave({
      ...(initialMatch ?? {}),
      id: initialMatch?.id ?? `m-${Date.now()}`,
      matchNumber: matchNumber.trim(),
      tournamentId,
      teamAId,
      teamBId,
      venue: venue.trim(),
      scheduledAt: scheduledAt.trim(),
      overs: Number(overs),
      ballType,
      format,
      stageLabel: stageLabel.trim() || undefined,
      status,
      tossWinnerTeamId: tossWinnerTeamId || undefined,
      tossDecision: tossWinnerTeamId ? tossDecision : undefined,
      tossSummary: previewToss.tossSummary,
      battingFirstTeamId: effectiveBattingFirst,
      battingTeamId: initialMatch?.battingTeamId ?? effectiveBattingFirst,
      teamAPlayingXI,
      teamBPlayingXI,
      battingOrderTeamA,
      battingOrderTeamB,
      resultType: status === 'COMPLETED' ? resultType : undefined,
      winnerTeamId: effectiveWinner,
      loserTeamId: effectiveLoser,
      resultSummary: effectiveSummary,
      playerOfMatch: playerOfMatch.trim() || undefined,
    });
    onClose();
  };

  const renderOrderColumn = (
    label: string,
    teamCaptainName: string | undefined,
    teamPlayers: Player[],
    bowlerCount: number,
    selectedXI: string[],
    battingOrder: string[],
    onToggle: (id: string) => void,
    onMove: (id: string, dir: 'up' | 'down') => void,
    onSelectAll: () => void
  ) => {
    const playerMap = new Map(teamPlayers.map((p) => [p.id, p]));
    return (
      <div className="p-3.5 rounded-xl bg-[#071426] border border-white/10 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-white">{label}</p>
            <p className="text-[11px] font-mono-tabular text-[#00D9FF]">
              Playing XI: {selectedXI.length}/11 ·{' '}
              <span className={bowlerCount < MIN_BOWLERS_PER_TEAM ? 'text-[#FF8A24]' : 'text-emerald-400'}>
                Bowlers: {bowlerCount}/{MIN_BOWLERS_PER_TEAM}
              </span>
            </p>
          </div>
          {teamPlayers.length > 0 && (
            <button
              type="button"
              onClick={onSelectAll}
              className="px-2.5 py-1 text-[11px] font-medium rounded border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              Auto-Select XI
            </button>
          )}
        </div>

        {teamPlayers.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">
            No registered players found for this team yet.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {teamPlayers.map((p) => {
              const checked = selectedXI.includes(p.id);
              const isCap = isPlayerCaptain(p, teamCaptainName);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onToggle(p.id)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-left text-xs flex items-center justify-between gap-2 cursor-pointer ${
                    checked
                      ? 'border-[#00D9FF]/60 bg-[#00D9FF]/10 text-white'
                      : 'border-white/10 bg-[#10233D]/40 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <span className="truncate flex items-center gap-1.5">
                    {isCap && (
                      <span className="px-1 py-0.2 rounded bg-[#F5C451] text-[#071426] text-[9px] font-extrabold uppercase shrink-0">
                        C
                      </span>
                    )}
                    <span className="truncate">
                      #{p.jerseyNumber} {p.name}{' '}
                      <span className="text-slate-400">({formatPlayerRoleLabel(p.role)})</span>
                    </span>
                  </span>
                  {checked && <Check className="w-3.5 h-3.5 text-[#00D9FF] shrink-0" />}
                </button>
              );
            })}
          </div>
        )}

        {battingOrder.length > 0 && (
          <div className="pt-2 border-t border-white/10 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-300">Batting Order</p>
            <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
              {battingOrder.map((pid, idx) => {
                const plr = playerMap.get(pid);
                if (!plr) return null;
                return (
                  <div
                    key={pid}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#10233D] text-xs"
                  >
                    <span className="truncate">
                      <span className="font-mono-tabular text-[#FF8A24] mr-1.5">{idx + 1}.</span>
                      {plr.name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMove(pid, 'up')}
                        aria-label={`Move ${plr.name} up in batting order`}
                        className="p-1 rounded text-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === battingOrder.length - 1}
                        onClick={() => onMove(pid, 'down')}
                        aria-label={`Move ${plr.name} down in batting order`}
                        className="p-1 rounded text-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <ModalShell
      title={isEdit ? 'Manage Match Fixture' : 'Schedule Match'}
      subtitle="Configure teams, overs, ball type, Playing XI, batting order, and toss."
      onClose={onClose}
      wide
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#071426] border border-white/10">
          {canEditDetails && (
            <button
              type="button"
              onClick={() => setActiveTab('setup')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'setup'
                  ? 'bg-[#00D9FF] text-[#071426]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              1. Fixture & Rules
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('lineup')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              activeTab === 'lineup'
                ? 'bg-[#00D9FF] text-[#071426]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            2. Playing XI & Batting Order
          </button>
          <button
            type="button"
            onClick={() => {
              if (!readiness.squadsReady && status !== 'COMPLETED') {
                setErrors({
                  preMatch:
                    'টস করার আগে দুই টিমেরই প্লেয়ার নাম যুক্ত করুন (প্রতি টিমে কমপক্ষে ২ জন)।',
                });
                setActiveTab('lineup');
                return;
              }
              setErrors((prev) => ({ ...prev, preMatch: '' }));
              setActiveTab('toss');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              activeTab === 'toss'
                ? 'bg-[#FF8A24] text-[#071426]'
                : readiness.squadsReady || status === 'COMPLETED'
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-500'
            }`}
          >
            3. Toss & Status {!readiness.squadsReady && status !== 'COMPLETED' ? '🔒' : ''}
          </button>
        </div>

        {/* Live 3-Step Pre-Match Readiness Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#071426]/80 border border-white/10 text-[11px]">
          <span
            className={
              teamAPlayingXI.length >= 2 && teamBPlayingXI.length >= 2
                ? 'text-emerald-400 font-semibold'
                : 'text-[#FF8A24] font-semibold'
            }
          >
            {teamAPlayingXI.length >= 2 && teamBPlayingXI.length >= 2 ? '✓' : '1.'} Players (
            {teamA?.shortCode ?? 'A'}: {teamAPlayingXI.length} · {teamB?.shortCode ?? 'B'}:{' '}
            {teamBPlayingXI.length})
          </span>
          <span
            className={
              readiness.tossReady ? 'text-emerald-400 font-semibold' : 'text-slate-400 font-medium'
            }
          >
            {readiness.tossReady ? '✓ Toss Done' : '2. Toss Pending'}
          </span>
          <span
            className={
              readiness.readyToGoLive
                ? 'text-[#00D9FF] font-semibold'
                : 'text-slate-400 font-medium'
            }
          >
            {readiness.readyToGoLive ? '✓ Ready to Go Live' : '3. Live Locked'}
          </span>
        </div>

        {errors.preMatch && (
          <p className="text-xs font-medium text-[#FF8A24] bg-[#FF8A24]/10 border border-[#FF8A24]/30 rounded-lg px-3 py-2">
            {errors.preMatch}
          </p>
        )}

        {activeTab === 'setup' && canEditDetails && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="match-num" className="block text-xs font-medium text-slate-300 mb-1">
                  Match Label
                </label>
                <input
                  id="match-num"
                  type="text"
                  value={matchNumber}
                  onChange={(e) => setMatchNumber(e.target.value)}
                  placeholder="e.g., Match 17 · Semi Final 2"
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                />
                {errors.matchNumber && (
                  <p className="text-xs text-[#FF8A24] mt-1">{errors.matchNumber}</p>
                )}
              </div>
              <div>
                <label htmlFor="match-stage" className="block text-xs font-medium text-slate-300 mb-1">
                  Tournament Stage / Group
                </label>
                <input
                  id="match-stage"
                  type="text"
                  maxLength={60}
                  value={stageLabel}
                  onChange={(e) => setStageLabel(e.target.value)}
                  placeholder="e.g., Group A · Semi Final · Final"
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="match-trn" className="block text-xs font-medium text-slate-300 mb-1">
                Tournament
              </label>
              <select
                id="match-trn"
                value={tournamentId}
                onChange={(e) => handleTournamentChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
              >
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="match-teama"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Team A
                </label>
                <select
                  id="match-teama"
                  value={teamAId}
                  onChange={(e) => handleTeamAChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="match-teamb"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Team B
                </label>
                <select
                  id="match-teamb"
                  value={teamBId}
                  onChange={(e) => handleTeamBChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortCode})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {errors.teams && <p className="text-xs text-[#FF8A24]">{errors.teams}</p>}

            <div>
              <label htmlFor="match-venue" className="block text-xs font-medium text-slate-300 mb-1">
                Venue
              </label>
              <input
                id="match-venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
              />
              {errors.venue && <p className="text-xs text-[#FF8A24] mt-1">{errors.venue}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="match-ball" className="block text-xs font-medium text-slate-300 mb-1">
                  Ball Type
                </label>
                <select
                  id="match-ball"
                  value={ballType}
                  onChange={(e) => setBallType(e.target.value as BallType)}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                >
                  <option value="Tape Tennis">Tape Tennis</option>
                  <option value="Hard Tennis">Hard Tennis</option>
                  <option value="Leather Ball">Leather Ball</option>
                </select>
              </div>
              <div>
                <label htmlFor="match-overs" className="block text-xs font-medium text-slate-300 mb-1">
                  Overs
                </label>
                <input
                  id="match-overs"
                  type="number"
                  min={1}
                  max={50}
                  value={overs}
                  onChange={(e) => setOvers(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                />
                {errors.overs && <p className="text-xs text-[#FF8A24] mt-1">{errors.overs}</p>}
              </div>
              <div>
                <label htmlFor="match-time" className="block text-xs font-medium text-slate-300 mb-1">
                  Date & Time
                </label>
                <input
                  id="match-time"
                  type="text"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                />
                {errors.scheduledAt && (
                  <p className="text-xs text-[#FF8A24] mt-1">{errors.scheduledAt}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'lineup' && (
          <div className="space-y-3">
            {(errors.teamAPlayingXI || errors.teamBPlayingXI) && (
              <p className="text-xs text-[#FF8A24]">
                {errors.teamAPlayingXI || errors.teamBPlayingXI}
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                {renderOrderColumn(
                  teamA?.name ?? 'Team A',
                  teamA?.captainName,
                  teamAPlayers,
                  teamABowlerCount,
                  teamAPlayingXI,
                  battingOrderTeamA,
                  toggleTeamAPlayer,
                  (id, dir) => setBattingOrderTeamA((prev) => movePlayerInBattingOrder(prev, id, dir)),
                  () => {
                    const ids = teamAPlayers.slice(0, 11).map((p) => p.id);
                    setTeamAPlayingXI(ids);
                    setBattingOrderTeamA(ids);
                  }
                )}
                {onQuickAddPlayer && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={quickPlayerA}
                      onChange={(e) => setQuickPlayerA(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickAdd('A');
                        }
                      }}
                      placeholder={`Add ${teamA?.shortCode ?? 'Team A'} player`}
                      className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00D9FF]"
                    />
                    <select
                      aria-label="Quick add Team A player role"
                      value={quickRoleA}
                      onChange={(e) => setQuickRoleA(e.target.value as PlayerRole)}
                      className="px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-[11px] text-white"
                    >
                      <option value="Bowler">Bowler</option>
                      <option value="All-Rounder">All-Rounder</option>
                      <option value="Batter">Batter</option>
                      <option value="Wicketkeeper">Wicket-Keeper</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleQuickAdd('A')}
                      className="px-3 py-1.5 rounded-lg bg-[#00D9FF] text-[#071426] text-xs font-bold hover:bg-[#33E1FF] cursor-pointer shrink-0"
                    >
                      + Add
                    </button>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                {renderOrderColumn(
                  teamB?.name ?? 'Team B',
                  teamB?.captainName,
                  teamBPlayers,
                  teamBBowlerCount,
                  teamBPlayingXI,
                  battingOrderTeamB,
                  toggleTeamBPlayer,
                  (id, dir) => setBattingOrderTeamB((prev) => movePlayerInBattingOrder(prev, id, dir)),
                  () => {
                    const ids = teamBPlayers.slice(0, 11).map((p) => p.id);
                    setTeamBPlayingXI(ids);
                    setBattingOrderTeamB(ids);
                  }
                )}
                {onQuickAddPlayer && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={quickPlayerB}
                      onChange={(e) => setQuickPlayerB(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickAdd('B');
                        }
                      }}
                      placeholder={`Add ${teamB?.shortCode ?? 'Team B'} player`}
                      className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00D9FF]"
                    />
                    <select
                      aria-label="Quick add Team B player role"
                      value={quickRoleB}
                      onChange={(e) => setQuickRoleB(e.target.value as PlayerRole)}
                      className="px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-[11px] text-white"
                    >
                      <option value="Bowler">Bowler</option>
                      <option value="All-Rounder">All-Rounder</option>
                      <option value="Batter">Batter</option>
                      <option value="Wicketkeeper">Wicket-Keeper</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleQuickAdd('B')}
                      className="px-3 py-1.5 rounded-lg bg-[#00D9FF] text-[#071426] text-xs font-bold hover:bg-[#33E1FF] cursor-pointer shrink-0"
                    >
                      + Add
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'toss' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="match-status"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Match Status
                </label>
                <select
                  id="match-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MatchStatus)}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                >
                  <option value="UPCOMING">UPCOMING</option>
                  <option value="LIVE">LIVE</option>
                  <option value="INNINGS_BREAK">INNINGS_BREAK</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="match-toss-winner"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Toss Winner
                </label>
                <select
                  id="match-toss-winner"
                  value={tossWinnerTeamId}
                  disabled={!readiness.squadsReady && status !== 'COMPLETED'}
                  onChange={(e) => setTossWinnerTeamId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white disabled:opacity-40 focus:outline-none focus:border-[#00D9FF]"
                >
                  <option value="">Toss Pending</option>
                  {teamA && <option value={teamA.id}>{teamA.name}</option>}
                  {teamB && teamB.id !== teamA?.id && <option value={teamB.id}>{teamB.name}</option>}
                </select>
              </div>
              <div>
                <label
                  htmlFor="match-toss-decision"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Decision
                </label>
                <select
                  id="match-toss-decision"
                  value={tossDecision}
                  disabled={!tossWinnerTeamId}
                  onChange={(e) => setTossDecision(e.target.value as TossDecision)}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white disabled:opacity-40 focus:outline-none focus:border-[#00D9FF]"
                >
                  <option value="BAT">Bat First</option>
                  <option value="BOWL">Bowl First</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#071426] border border-white/10 text-xs space-y-1">
              <p className="text-slate-400">Recorded Toss Summary</p>
              <p className="font-semibold text-[#00D9FF]">{previewToss.tossSummary}</p>
            </div>

            {status === 'COMPLETED' && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="match-result-type"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Outcome Classification
                    </label>
                    <select
                      id="match-result-type"
                      value={resultType}
                      onChange={(e) => {
                        const next = e.target.value as MatchResultType;
                        setResultType(next);
                        if (next === 'NO_RESULT' && !resultSummary.trim()) {
                          setResultSummary('Match Abandoned · No Result');
                        } else if (next === 'TIE' && !resultSummary.trim()) {
                          setResultSummary('Match Tied');
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                    >
                      <option value="WIN">Win / Loss</option>
                      <option value="TIE">Tied Match</option>
                      <option value="NO_RESULT">No Result / Abandoned</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="match-winner"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Winning Team
                    </label>
                    <select
                      id="match-winner"
                      value={winnerTeamId}
                      disabled={resultType !== 'WIN'}
                      onChange={(e) => setWinnerTeamId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white disabled:opacity-40 focus:outline-none focus:border-[#00D9FF]"
                    >
                      <option value="">Select Winner</option>
                      {teamA && <option value={teamA.id}>{teamA.name}</option>}
                      {teamB && teamB.id !== teamA?.id && <option value={teamB.id}>{teamB.name}</option>}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="match-result"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Result Summary
                    </label>
                    <input
                      id="match-result"
                      type="text"
                      value={resultSummary}
                      onChange={(e) => setResultSummary(e.target.value)}
                      placeholder="e.g., Bogura Tigers won by 14 runs"
                      className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="match-potm"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Player of the Match
                    </label>
                    <input
                      id="match-potm"
                      type="text"
                      value={playerOfMatch}
                      onChange={(e) => setPlayerOfMatch(e.target.value)}
                      placeholder="e.g., Rashedul Karim (54* off 22)"
                      className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] cursor-pointer"
          >
            {isEdit ? 'Save Match Changes' : 'Schedule Fixture'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

interface PlayerFormModalProps {
  teams: Team[];
  initialPlayer?: Player | null;
  defaultTeamId?: string;
  onClose: () => void;
  onSave: (player: Player, photoFile?: File) => void;
  onSetCaptain?: (team: Team, captainName: string) => void;
}

export const PlayerFormModal: React.FC<PlayerFormModalProps> = ({
  teams,
  initialPlayer,
  defaultTeamId,
  onClose,
  onSave,
  onSetCaptain,
}) => {
  const isEdit = Boolean(initialPlayer);
  const [name, setName] = useState(initialPlayer?.name ?? '');
  const [teamId, setTeamId] = useState(
    initialPlayer?.teamId ?? defaultTeamId ?? teams[0]?.id ?? ''
  );
  const [role, setRole] = useState<PlayerRole>(initialPlayer?.role ?? 'Batter');
  const [setAsCaptain, setSetAsCaptain] = useState<boolean>(() => {
    const tm = teams.find((t) => t.id === (initialPlayer?.teamId ?? defaultTeamId));
    return Boolean(initialPlayer && tm && isPlayerCaptain(initialPlayer, tm.captainName));
  });
  const [battingStyle, setBattingStyle] = useState<'Right-hand bat' | 'Left-hand bat'>(
    initialPlayer?.battingStyle ?? 'Right-hand bat'
  );
  const [bowlingStyle, setBowlingStyle] = useState(
    initialPlayer?.bowlingStyle ?? 'Right-arm medium'
  );
  const [jerseyNumber, setJerseyNumber] = useState(initialPlayer?.jerseyNumber ?? 18);
  const [matchesCount, setMatchesCount] = useState(initialPlayer?.matches ?? 0);
  const [runs, setRuns] = useState(initialPlayer?.runs ?? 0);
  const [wickets, setWickets] = useState(initialPlayer?.wickets ?? 0);
  const [strikeRate, setStrikeRate] = useState(initialPlayer?.strikeRate ?? 0);
  const [economy, setEconomy] = useState(initialPlayer?.economy ?? 0);
  const [photoUrl, setPhotoUrl] = useState(initialPlayer?.photoUrl ?? '');
  const [photoFile, setPhotoFile] = useState<File | undefined>(undefined);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handlePhotoFileChange = (file?: File) => {
    if (!file) {
      setPhotoFile(undefined);
      return;
    }
    try {
      validateImageUploadFile(file);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.photoFile;
        return next;
      });
      setPhotoFile(file);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        photoFile: err instanceof Error ? err.message : 'Invalid photo image.',
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validatePlayerDraft({
      name,
      teamId,
      role,
      jerseyNumber: Number(jerseyNumber),
      bowlingStyle,
      photoUrl,
      matches: Number(matchesCount),
      runs: Number(runs),
      wickets: Number(wickets),
      strikeRate: Number(strikeRate),
      economy: Number(economy),
    });
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }

    onSave(
      {
        id: initialPlayer?.id ?? `plr-${Date.now()}`,
        name: name.trim(),
        teamId,
        role,
        battingStyle,
        bowlingStyle: bowlingStyle.trim() || 'None',
        photoUrl: photoUrl.trim() || undefined,
        jerseyNumber: Number(jerseyNumber),
        matches: Number(matchesCount),
        runs: Number(runs),
        wickets: Number(wickets),
        strikeRate: Number(strikeRate),
        economy: Number(economy),
      },
      photoFile
    );
    if (setAsCaptain && onSetCaptain) {
      const targetTeam = teams.find((t) => t.id === teamId);
      if (targetTeam) {
        onSetCaptain(targetTeam, name.trim());
      }
    }
    onClose();
  };

  return (
    <ModalShell
      title={isEdit ? 'Edit Player Profile' : 'Register Player'}
      subtitle="Manage player registration, photo, role, styles, and career statistics."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="plr-name" className="block text-xs font-medium text-slate-300 mb-1">
            Full Name
          </label>
          <input
            id="plr-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Towhid Hridoy"
            className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
          />
          {errors.name && <p className="text-xs text-[#FF8A24] mt-1">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="plr-team" className="block text-xs font-medium text-slate-300 mb-1">
              Team
            </label>
            <select
              id="plr-team"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="plr-role" className="block text-xs font-medium text-slate-300 mb-1">
              Playing Role
            </label>
            <select
              id="plr-role"
              value={role}
              onChange={(e) => setRole(e.target.value as PlayerRole)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            >
              <option value="Batter">Batter</option>
              <option value="Bowler">Bowler</option>
              <option value="All-Rounder">All-Rounder</option>
              <option value="Wicketkeeper">Wicket-Keeper</option>
            </select>
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-[#071426] border border-[#F5C451]/35 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-[#F5C451]">Set as Team Captain</p>
            <p className="text-[11px] text-slate-400">
              Captain name is displayed first in squad and match selection lists.
            </p>
          </div>
          <input
            type="checkbox"
            checked={setAsCaptain}
            onChange={(e) => setSetAsCaptain(e.target.checked)}
            className="w-4 h-4 accent-[#F5C451] shrink-0"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="plr-bat" className="block text-xs font-medium text-slate-300 mb-1">
              Batting Style
            </label>
            <select
              id="plr-bat"
              value={battingStyle}
              onChange={(e) =>
                setBattingStyle(e.target.value as 'Right-hand bat' | 'Left-hand bat')
              }
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            >
              <option value="Right-hand bat">Right-hand bat</option>
              <option value="Left-hand bat">Left-hand bat</option>
            </select>
          </div>
          <div>
            <label htmlFor="plr-bowl" className="block text-xs font-medium text-slate-300 mb-1">
              Bowling Style
            </label>
            <input
              id="plr-bowl"
              type="text"
              list="vcl-bowling-styles"
              value={bowlingStyle}
              onChange={(e) => setBowlingStyle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            <datalist id="vcl-bowling-styles">
              <option value="Right-arm fast" />
              <option value="Right-arm medium" />
              <option value="Right-arm offbreak" />
              <option value="Right-arm legbreak" />
              <option value="Slow left-arm orthodox" />
              <option value="Left-arm fast-medium" />
              <option value="None" />
            </datalist>
          </div>
          <div>
            <label htmlFor="plr-jersey" className="block text-xs font-medium text-slate-300 mb-1">
              Jersey #
            </label>
            <input
              id="plr-jersey"
              type="number"
              min={0}
              max={999}
              value={jerseyNumber}
              onChange={(e) => setJerseyNumber(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D9FF]"
            />
            {errors.jerseyNumber && (
              <p className="text-xs text-[#FF8A24] mt-1">{errors.jerseyNumber}</p>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-white/10">
          <p className="text-xs font-semibold text-slate-300 mb-2">Career Statistics</p>
          <div className="grid grid-cols-5 gap-2">
            <div>
              <label htmlFor="plr-mat" className="block text-[11px] text-slate-400 mb-1">
                Mat
              </label>
              <input
                id="plr-mat"
                type="number"
                min={0}
                value={matchesCount}
                onChange={(e) => setMatchesCount(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs font-mono-tabular text-white"
              />
            </div>
            <div>
              <label htmlFor="plr-runs" className="block text-[11px] text-slate-400 mb-1">
                Runs
              </label>
              <input
                id="plr-runs"
                type="number"
                min={0}
                value={runs}
                onChange={(e) => setRuns(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs font-mono-tabular text-white"
              />
            </div>
            <div>
              <label htmlFor="plr-sr" className="block text-[11px] text-slate-400 mb-1">
                SR
              </label>
              <input
                id="plr-sr"
                type="number"
                min={0}
                step="0.1"
                value={strikeRate}
                onChange={(e) => setStrikeRate(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs font-mono-tabular text-white"
              />
            </div>
            <div>
              <label htmlFor="plr-wkts" className="block text-[11px] text-slate-400 mb-1">
                Wkts
              </label>
              <input
                id="plr-wkts"
                type="number"
                min={0}
                value={wickets}
                onChange={(e) => setWickets(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs font-mono-tabular text-white"
              />
            </div>
            <div>
              <label htmlFor="plr-econ" className="block text-[11px] text-slate-400 mb-1">
                Econ
              </label>
              <input
                id="plr-econ"
                type="number"
                min={0}
                step="0.01"
                value={economy}
                onChange={(e) => setEconomy(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs font-mono-tabular text-white"
              />
            </div>
          </div>
          {(errors.matches || errors.runs || errors.wickets || errors.strikeRate || errors.economy) && (
            <p className="text-xs text-[#FF8A24] mt-1">
              {errors.matches || errors.runs || errors.wickets || errors.strikeRate || errors.economy}
            </p>
          )}
        </div>

        <div className="space-y-2 p-3 rounded-lg bg-[#071426]/60 border border-white/10">
          <label htmlFor="plr-photo-url" className="block text-xs font-medium text-slate-300">
            Player Photograph URL (https://...)
          </label>
          <div className="flex items-center gap-2">
            {photoUrl.trim() && !validateOptionalMediaUrl(photoUrl) && (
              <img
                src={photoUrl.trim()}
                alt="Player photograph preview"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0"
              />
            )}
            <input
              id="plr-photo-url"
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://example.com/player-photo.jpg"
              className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00D9FF]"
            />
          </div>
          {errors.photoUrl && <p className="text-xs text-[#FF8A24]">{errors.photoUrl}</p>}

          <label htmlFor="plr-photo" className="block text-[11px] text-slate-400 pt-1">
            Or upload file (PNG/JPG/WebP ≤ 2MB · requires Storage)
          </label>
          <input
            id="plr-photo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => handlePhotoFileChange(e.target.files?.[0])}
            className="w-full text-xs text-slate-300 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border file:border-white/15 file:bg-[#071426] file:text-white file:text-[11px] file:font-medium hover:file:bg-white/10"
          />
          {errors.photoFile && <p className="text-xs text-[#FF8A24]">{errors.photoFile}</p>}
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] cursor-pointer"
          >
            {isEdit ? 'Save Player Changes' : 'Add Player'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
