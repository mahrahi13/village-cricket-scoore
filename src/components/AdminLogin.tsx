import React, { useState } from 'react';
import { motion } from 'motion/react';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import {
  ensureUserProfile,
  verifySessionViaServer,
} from '../utils/firestoreService';
import { AdminSession, UserRole } from '../types/vcl';
import { validateLoginCredentials } from '../utils/validation';
import { LanguageSwitcher, useLanguage } from '../utils/LanguageContext';
import { VclLogo } from './VclLogo';

interface AdminLoginProps {
  onSuccess: (session: AdminSession) => void;
  onBackHome: () => void;
  initialAuthError?: string | null;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  onSuccess,
  onBackHome,
  initialAuthError = null,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('ADMIN');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState<string | null>(initialAuthError);
  const [viewerNotice, setViewerNotice] = useState<{
    uid: string;
    email: string;
    active: boolean;
  } | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { t } = useLanguage();

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setViewerNotice(null);
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        setAuthError('A verified Google email address is required to access console tools.');
        return;
      }

      const profile = await ensureUserProfile(cred.user);
      const serverCheck = await verifySessionViaServer().catch(() => null);

      const effectiveActive = serverCheck ? serverCheck.active : profile.active;
      const effectiveRole =
        serverCheck &&
        (serverCheck.role === 'ADMIN' ||
          serverCheck.role === 'SCORER' ||
          serverCheck.role === 'VIEWER')
          ? serverCheck.role
          : profile.role;

      if (!effectiveActive) {
        setViewerNotice({
          uid: profile.uid,
          email: profile.email,
          active: false,
        });
        setAuthError('This account is currently deactivated. Contact a VCL Administrator.');
        return;
      }

      if (effectiveRole !== 'ADMIN' && effectiveRole !== 'SCORER') {
        setViewerNotice({
          uid: profile.uid,
          email: profile.email,
          active: true,
        });
        setAuthError(
          `Signed in as ${profile.email} with VIEWER role. Public users cannot self-register as ADMIN or SCORER.`
        );
        return;
      }

      onSuccess({
        uid: profile.uid,
        email: profile.email,
        displayName: profile.displayName,
        role: effectiveRole,
        assignedMatchIds: serverCheck?.assignedMatchIds ?? profile.assignedMatchIds ?? [],
        signedInAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isLocalPreview: false,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    await signOut(auth).catch(() => undefined);
    setViewerNotice(null);
    setAuthError(null);
  };

  const allowLocalPreview =
    !import.meta.env.PROD || import.meta.env.VITE_ENABLE_LOCAL_PREVIEW === 'true';

  const handleLocalPreviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allowLocalPreview) return;
    setAuthError(null);
    setViewerNotice(null);
    const validation = validateLoginCredentials(email, password);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    onSuccess({
      email: email.trim(),
      displayName: role === 'ADMIN' ? 'Tournament Administrator (Preview)' : 'Match Scorer (Preview)',
      role,
      signedInAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isLocalPreview: true,
    });
  };

  const enterQuickPreview = (demoRole: UserRole) => {
    if (!allowLocalPreview) return;
    setErrors({});
    setAuthError(null);
    onSuccess({
      email: demoRole === 'ADMIN' ? 'admin@vcl-cricket.bd' : 'scorer@vcl-cricket.bd',
      displayName:
        demoRole === 'ADMIN' ? 'Tournament Administrator (Preview)' : 'Match Scorer (Preview)',
      role: demoRole,
      signedInAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isLocalPreview: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#071426] text-white flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('backToPublic')}</span>
        </button>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <VclLogo size={28} compact />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md mx-auto my-8 bg-[#10233D] border border-white/15 rounded-xl p-6 sm:p-8"
      >
        <div className="space-y-1.5 mb-5">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#00D9FF]">
            <Lock className="w-3.5 h-3.5" />
            <span>Firebase Role-Protected Operations</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            {t('signInTitle')}
          </h1>
          <p className="text-sm text-slate-300">{t('signInSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          className="w-full py-3 px-4 rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] disabled:opacity-60 font-semibold text-sm transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
        >
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ShieldCheck className="w-4 h-4" />
          )}
          <span>{googleLoading ? 'Verifying Firebase ID Token...' : t('signInGoogle')}</span>
        </button>

        <div className="mt-3 p-3 rounded-lg bg-[#071426] border border-white/10 text-[11px] text-slate-300 space-y-1">
          <p className="font-semibold text-white flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-[#00D9FF]" />
            <span>Initial Admin & Scorer Provisioning</span>
          </p>
          <p className="text-slate-400">
            New Google sign-ins default to <strong className="text-slate-200">VIEWER</strong>. Only
            the designated project admin can assign <strong className="text-[#00D9FF]">ADMIN</strong>{' '}
            or <strong className="text-[#FF8A24]">SCORER</strong> roles and match access.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-lg bg-[#071426] border border-[#FF8A24]/50 text-xs text-[#FF8A24] space-y-2"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
            {viewerNotice && (
              <div className="pt-2 border-t border-white/10 text-[11px] text-slate-300 space-y-1.5">
                <p className="font-mono-tabular break-all">UID: {viewerNotice.uid}</p>
                <button
                  type="button"
                  onClick={() => void handleSwitchAccount()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 text-white hover:bg-white/15 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out & Switch Google Account</span>
                </button>
              </div>
            )}
          </div>
        )}

        {allowLocalPreview && (
          <>
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] font-medium text-slate-400">
                {t('localPreviewDivider')}
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <form onSubmit={handleLocalPreviewSubmit} noValidate className="space-y-4">
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-1.5">
                  Preview Role
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#071426] border border-white/10">
                  {(['ADMIN', 'SCORER'] as UserRole[]).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setRole(option)}
                      className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        role === option
                          ? 'bg-[#00D9FF] text-[#071426]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@vcl-cricket.bd"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D9FF]"
                />
                {errors.email && (
                  <p role="alert" className="text-xs text-[#FF8A24] mt-1.5">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-[#071426] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D9FF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p role="alert" className="text-xs text-[#FF8A24] mt-1.5">
                    {errors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] transition-colors cursor-pointer"
              >
                {t('enterLocalPreview')}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
              <p className="text-xs text-slate-400">Quick preview for offline UI exploration:</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => enterQuickPreview('ADMIN')}
                  className="py-2 px-3 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {t('useDemoAdmin')}
                </button>
                <button
                  type="button"
                  onClick={() => enterQuickPreview('SCORER')}
                  className="py-2 px-3 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {t('useDemoScorer')}
                </button>
              </div>
            </div>
          </>
        )}
      </motion.div>

      <p className="text-center text-xs text-slate-500">
        Village Cricket Live · Firebase Auth & Cloud Run Backend
      </p>
    </div>
  );
};
