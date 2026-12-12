import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Tv,
  UploadCloud,
  Users,
} from 'lucide-react';
import { firebaseConfig } from '../../firebase';
import { AdminSession, Match, UserRole } from '../../types/vcl';
import {
  DESIGNATED_INITIAL_ADMIN_EMAIL,
  FirestoreUserProfile,
  fetchUsersForAdmin,
  updateUserRoleAndMatches,
  verifySessionViaServer,
} from '../../utils/firestoreService';

interface SettingsSectionProps {
  session: AdminSession;
  matches: Match[];
  onSeedFirestore: () => Promise<void>;
  isFirestoreBacked: boolean;
}

const PHASES = [
  {
    phase: 'Phase 1',
    title: 'Branding, Responsive UI, Landing Page & Admin Console',
    status: 'COMPLETE',
  },
  {
    phase: 'Phase 2',
    title: 'Firebase Auth, RBAC, Cloud Firestore Rules & Indexes, Storage & Admin SDK',
    status: 'COMPLETE',
  },
  {
    phase: 'Phase 3',
    title: 'Tournament, Team, Player & Match Management Modules',
    status: 'COMPLETE',
  },
  {
    phase: 'Phase 4',
    title: 'Ball-by-Ball Cricket Scoring Engine & Cloud Run Event Validation',
    status: 'COMPLETE',
  },
  {
    phase: 'Phase 5',
    title: 'Mobile-First Scorer Panel & Durable IndexedDB Offline Queue',
    status: 'COMPLETE',
  },
  {
    phase: 'Phase 6',
    title: 'OBS Studio 1920x1080 Broadcast Overlays & Director Control Panel',
    status: 'COMPLETE',
  },
  {
    phase: 'Phase 7',
    title: 'Public Live Match Center, Real-Time Scorecards & SEO Metadata',
    status: 'COMPLETE',
  },
  {
    phase: 'Phase 8',
    title: 'Tournament Analytics, ICC Net Run Rate, Standings & Leaderboards',
    status: 'COMPLETE',
  },
  {
    phase: 'Phase 9',
    title: 'Production Hardening, Security Testing & Cloud Run CI/CD Readiness',
    status: 'COMPLETE',
  },
];

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  session,
  matches,
  onSeedFirestore,
  isFirestoreBacked,
}) => {
  const [healthResult, setHealthResult] = useState<string | null>(null);
  const [tokenVerifyResult, setTokenVerifyResult] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const [users, setUsers] = useState<FirestoreUserProfile[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [roleFeedback, setRoleFeedback] = useState<string | null>(null);

  const isFirebaseAdmin = session.role === 'ADMIN' && !session.isLocalPreview;

  const loadUsers = async () => {
    if (!isFirebaseAdmin) return;
    setUsersLoading(true);
    setUsersError(null);
    try {
      const list = await fetchUsersForAdmin();
      setUsers(list);
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Unable to load user directory.');
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, [isFirebaseAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  const checkApiHealth = async () => {
    setCheckingHealth(true);
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setHealthResult(
        `OK (${res.status}) · Project: ${data.firebaseProjectId} · AppCheck: ${data.appCheckEnforced ? 'ON' : 'OPTIONAL'}`
      );
    } catch (err) {
      setHealthResult(err instanceof Error ? err.message : 'Health check failed.');
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleVerifyServerToken = async () => {
    setVerifyingToken(true);
    setTokenVerifyResult(null);
    try {
      const verified = await verifySessionViaServer();
      if (!verified) {
        setTokenVerifyResult('Sign in with Google first to verify a live Firebase ID token.');
      } else {
        setTokenVerifyResult(
          `Verified UID ${verified.uid} · Role: ${verified.role} · EmailVerified: ${String(verified.emailVerified)}`
        );
      }
    } catch (err) {
      setTokenVerifyResult(err instanceof Error ? err.message : 'Token verification failed.');
    } finally {
      setVerifyingToken(false);
    }
  };

  const handleSeedClick = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      await onSeedFirestore();
      setSeedMessage(
        'Sample Bangladesh tournaments, teams, players, and matches synced to Cloud Firestore.'
      );
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Failed to seed Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveUserRole = async (
    target: FirestoreUserProfile,
    nextRole: UserRole | 'VIEWER',
    nextMatchIds: string[],
    nextActive: boolean
  ) => {
    setSavingUid(target.uid);
    setRoleFeedback(null);
    try {
      await updateUserRoleAndMatches(target, nextRole, nextMatchIds, nextActive);
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === target.uid
            ? { ...u, role: nextRole, assignedMatchIds: nextMatchIds, active: nextActive }
            : u
        )
      );
      setRoleFeedback(`Updated ${target.email} -> ${nextRole}.`);
    } catch (err) {
      setRoleFeedback(err instanceof Error ? err.message : 'Role update rejected.');
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-5 rounded-xl bg-[#10233D] border border-white/10 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <Database className="w-4 h-4 text-[#00D9FF]" />
            <h2 className="font-display text-xl font-bold text-white">
              Firebase & Cloud Run Status
            </h2>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-400">Signed In Account</dt>
              <dd className="font-medium text-white truncate">{session.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-400">Active Role</dt>
              <dd className="font-mono-tabular text-[#00D9FF] font-semibold">{session.role}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-400">Auth Mode</dt>
              <dd className={session.isLocalPreview ? 'text-[#FF8A24]' : 'text-[#00D9FF]'}>
                {session.isLocalPreview ? 'Local Preview Mode' : 'Firebase Authentication'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-400">Firebase Project</dt>
              <dd className="font-mono-tabular text-xs text-slate-200">{firebaseConfig.projectId}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-400">Firestore Data Source</dt>
              <dd className="text-slate-200">
                {isFirestoreBacked ? 'Live Cloud Firestore' : 'Sample Fallback (Ready to Seed)'}
              </dd>
            </div>
          </dl>

          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={checkApiHealth}
              disabled={checkingHealth}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-white/15 text-white hover:bg-white/10 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
              <span>Verify /api/health</span>
            </button>

            <button
              type="button"
              onClick={handleVerifyServerToken}
              disabled={verifyingToken || Boolean(session.isLocalPreview)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#00D9FF]/40 text-[#00D9FF] hover:bg-[#00D9FF]/10 disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{verifyingToken ? 'Verifying...' : 'Verify ID Token'}</span>
            </button>

            <button
              type="button"
              onClick={handleSeedClick}
              disabled={seeding || Boolean(session.isLocalPreview) || session.role !== 'ADMIN'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] disabled:opacity-50 cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>{seeding ? 'Seeding Firestore...' : 'Seed Sample Data'}</span>
            </button>
          </div>

          {healthResult && (
            <p className="text-xs font-mono-tabular text-[#00D9FF] flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 shrink-0" />
              <span>{healthResult}</span>
            </p>
          )}
          {tokenVerifyResult && (
            <p className="text-xs font-mono-tabular text-[#00D9FF]">{tokenVerifyResult}</p>
          )}
          {seedMessage && <p className="text-xs text-[#FF8A24]">{seedMessage}</p>}
        </section>

        <section className="p-5 rounded-xl bg-[#10233D] border border-white/10 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <KeyRound className="w-4 h-4 text-[#FF8A24]" />
            <h2 className="font-display text-xl font-bold text-white">
              Firebase Project Configuration Requirements
            </h2>
          </div>

          <dl className="space-y-2 text-xs font-mono-tabular">
            <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10 flex justify-between gap-3">
              <dt className="text-slate-400">Project ID</dt>
              <dd className="text-[#00D9FF] truncate">{firebaseConfig.projectId}</dd>
            </div>
            <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10 flex justify-between gap-3">
              <dt className="text-slate-400">Firestore Database ID</dt>
              <dd className="text-slate-200 truncate">
                {firebaseConfig.firestoreDatabaseId || '(default)'}
              </dd>
            </div>
            <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10 flex justify-between gap-3">
              <dt className="text-slate-400">Auth Domain</dt>
              <dd className="text-slate-200 truncate">{firebaseConfig.authDomain}</dd>
            </div>
            <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10 flex justify-between gap-3">
              <dt className="text-slate-400">Storage Bucket</dt>
              <dd className="text-slate-200 truncate">{firebaseConfig.storageBucket}</dd>
            </div>
            {firebaseConfig.measurementId && (
              <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10 flex justify-between gap-3">
                <dt className="text-slate-400">Analytics Measurement ID</dt>
                <dd className="text-slate-200 truncate">{firebaseConfig.measurementId}</dd>
              </div>
            )}
            <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10 flex justify-between gap-3">
              <dt className="text-slate-400">Bootstrap Admin Email</dt>
              <dd className="text-[#FF8A24] truncate">{DESIGNATED_INITIAL_ADMIN_EMAIL}</dd>
            </div>
          </dl>

          <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4">
            <li>Authentication: Enable Google Sign-In & add Cloud Run domain to Authorized Domains.</li>
            <li>Firestore: Deploy `firestore.rules` & composite indexes in `firestore.indexes.json`.</li>
            <li>Storage: Optional — paste HTTPS image URLs on Spark plan, or enable Storage & `storage.rules` for direct file uploads.</li>
            <li>Backend Security: Uses Cloud Run Application Default Credentials — no private key files.</li>
          </ul>
        </section>
      </div>

      {/* Role-Based Authorization & Scorer Assignment (Admin Only) */}
      <section className="p-5 rounded-xl bg-[#10233D] border border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#00D9FF]" />
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Role-Based Authorization & Scorer Assignments
              </h2>
              <p className="text-xs text-slate-400">
                Public Google sign-ins default to VIEWER and cannot self-escalate. Only an ADMIN can
                assign SCORER or ADMIN access.
              </p>
            </div>
          </div>
          {isFirebaseAdmin && (
            <button
              type="button"
              onClick={() => void loadUsers()}
              disabled={usersLoading}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              {usersLoading ? 'Loading...' : 'Refresh Directory'}
            </button>
          )}
        </div>

        {!isFirebaseAdmin ? (
          <p className="text-xs text-slate-400">
            Sign in with a verified Firebase Administrator account to manage user roles and match
            scorer assignments in Firestore.
          </p>
        ) : usersError ? (
          <p className="text-xs text-[#FF8A24]">{usersError}</p>
        ) : users.length === 0 ? (
          <p className="text-xs text-slate-400">
            No user records loaded yet. Users appear automatically after their first verified Google
            sign-in.
          </p>
        ) : (
          <div className="space-y-3">
            {users.map((u) => (
              <UserRoleRow
                key={u.uid}
                user={u}
                matches={matches}
                saving={savingUid === u.uid}
                onSave={handleSaveUserRole}
              />
            ))}
          </div>
        )}

        {roleFeedback && <p className="text-xs text-[#00D9FF]">{roleFeedback}</p>}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-5 rounded-xl bg-[#10233D] border border-white/10 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <Tv className="w-4 h-4 text-[#FF8A24]" />
            <h2 className="font-display text-xl font-bold text-white">
              OBS Broadcast Target Specification
            </h2>
          </div>
          <ul className="space-y-2 text-xs text-slate-300 font-mono-tabular">
            <li className="p-2.5 rounded-lg bg-[#071426] border border-white/10 flex justify-between">
              <span>Standard Broadcast</span>
              <span className="text-[#00D9FF]">1920 x 1080 (16:9)</span>
            </li>
            <li className="p-2.5 rounded-lg bg-[#071426] border border-white/10 flex justify-between">
              <span>Compact Lower-Third</span>
              <span className="text-[#00D9FF]">1920 x 260 Overlay</span>
            </li>
            <li className="p-2.5 rounded-lg bg-[#071426] border border-white/10 flex justify-between">
              <span>Mobile Vertical Stream</span>
              <span className="text-[#00D9FF]">1080 x 1920 (9:16)</span>
            </li>
          </ul>
        </section>

        <section className="p-5 rounded-xl bg-[#10233D] border border-white/10">
          <h2 className="font-display text-xl font-bold text-white pb-3 border-b border-white/10">
            Platform Phase Roadmap
          </h2>
          <div className="divide-y divide-white/10 mt-2">
            {PHASES.map((item) => (
              <div
                key={item.phase}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#00D9FF] shrink-0" />
                  <span className="font-semibold text-white">{item.phase}:</span>
                  <span className="text-slate-300">{item.title}</span>
                </div>
                <span className="text-xs font-semibold shrink-0 text-[#00D9FF]">
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

interface UserRoleRowProps {
  user: FirestoreUserProfile;
  matches: Match[];
  saving: boolean;
  onSave: (
    target: FirestoreUserProfile,
    role: UserRole | 'VIEWER',
    assignedMatchIds: string[],
    active: boolean
  ) => Promise<void>;
}

const UserRoleRow: React.FC<UserRoleRowProps> = ({ user, matches, saving, onSave }) => {
  const [role, setRole] = useState<UserRole | 'VIEWER'>(user.role);
  const [active, setActive] = useState<boolean>(user.active);
  const [assigned, setAssigned] = useState<string[]>(user.assignedMatchIds || []);

  const toggleMatch = (matchId: string) => {
    setAssigned((prev) =>
      prev.includes(matchId) ? prev.filter((id) => id !== matchId) : [...prev, matchId]
    );
  };

  return (
    <div className="p-3.5 rounded-lg bg-[#071426] border border-white/10 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white truncate">{user.displayName}</p>
          <p className="text-xs text-slate-400 truncate">
            {user.email} · <span className="font-mono-tabular">{user.uid}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={`Role for ${user.email}`}
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole | 'VIEWER')}
            className="px-2.5 py-1.5 rounded-lg bg-[#10233D] border border-white/15 text-xs font-semibold text-white"
          >
            <option value="VIEWER">VIEWER</option>
            <option value="SCORER">SCORER</option>
            <option value="ADMIN">ADMIN</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="accent-[#00D9FF]"
            />
            <span>Active</span>
          </label>

          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(user, role, assigned, active)}
            className="px-3 py-1.5 rounded-lg bg-[#00D9FF] text-[#071426] text-xs font-semibold hover:bg-[#33E1FF] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Access'}
          </button>
        </div>
      </div>

      {role === 'SCORER' && matches.length > 0 && (
        <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2 items-center">
          <span className="text-[11px] text-slate-400">Assigned Matches:</span>
          {matches.slice(0, 8).map((m) => {
            const checked = assigned.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleMatch(m.id)}
                className={`px-2 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                  checked
                    ? 'bg-[#FF8A24]/20 border-[#FF8A24] text-[#FF8A24]'
                    : 'border-white/15 text-slate-300 hover:bg-white/5'
                }`}
              >
                {m.matchNumber}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
