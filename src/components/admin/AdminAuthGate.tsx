import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';

const ADMIN_SESSION_KEY = 'mas_2027_admin_session_email';
const REQUIRED_ADMIN_PASSWORD = 'GES_Machaenge';

interface AdminAuthGateProps {
  onBackToSite: () => void;
  children: (ctx: { adminEmail: string; signOut: () => void }) => React.ReactNode;
}

export default function AdminAuthGate({
  onBackToSite,
  children,
}: AdminAuthGateProps) {
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(ADMIN_SESSION_KEY);
      if (saved) {
        setAdminEmail(saved);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = emailInput.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid admin email address.');
      return;
    }

    if (passwordInput !== REQUIRED_ADMIN_PASSWORD) {
      setErrorMsg('Invalid access password. Authorized MAS Admin credentials required.');
      return;
    }

    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, trimmedEmail);
    } catch {
      // Ignore
    }
    setAdminEmail(trimmedEmail);
    setPasswordInput('');
  };

  const signOut = () => {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore
    }
    setAdminEmail(null);
    setPasswordInput('');
  };

  if (adminEmail) {
    return <>{children({ adminEmail, signOut })}</>;
  }

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-y-auto bg-[#05060a] px-4 py-10 text-white">
      {/* Subtle Ambient Gold + Lime Glow */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 15%, rgba(240, 212, 138, 0.1) 0%, transparent 48%), radial-gradient(circle at 80% 85%, rgba(158, 255, 26, 0.08) 0%, transparent 45%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md">
        <button
          type="button"
          onClick={onBackToSite}
          className="mb-5 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-[#090d16] px-3.5 py-2 font-mono text-xs text-[#e4d5b7] transition-colors hover:border-[#9eff1a] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Million At Stake</span>
        </button>

        <div className="rounded-2xl border border-[#f0d48a]/30 bg-[#090d16]/95 p-6 shadow-[0_25px_70px_rgba(0,0,0,0.8)] sm:p-8">
          <div className="mb-6 flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#9eff1a]/40 bg-[#9eff1a]/15 text-[#9eff1a]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#f0d48a] uppercase">
                SECURED DATABASE CONSOLE
              </p>
              <h1 className="font-['Syne'] text-xl font-extrabold text-white sm:text-2xl">
                MAS &apos;27 Admin Portal
              </h1>
            </div>
          </div>

          <p className="mb-5 text-xs leading-relaxed text-[#e4d5b7]/80">
            Sign in with your coordinator email and the GES 2027 administrator
            passphrase to monitor live Supabase startup registrations, run advanced
            filters, and bulk-import verified sheets.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-2.5 rounded-xl border border-red-400/45 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} noValidate className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-login-email"
                className="font-mono text-xs tracking-wider text-[#e4d5b7] uppercase"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#e4d5b7]/50" />
                <input
                  id="admin-login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="coordinator@ecell-iitkgp.org"
                  className="w-full rounded-xl border border-white/15 bg-[#050811] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-login-password"
                className="font-mono text-xs tracking-wider text-[#e4d5b7] uppercase"
              >
                Access Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#e4d5b7]/50" />
                <input
                  id="admin-login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter admin access password"
                  className="w-full rounded-xl border border-white/15 bg-[#050811] py-2.5 pr-10 pl-10 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#e4d5b7]/65 hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 flex w-full cursor-pointer items-center justify-center rounded-xl bg-[#9eff1a] py-3 font-mono text-xs font-bold tracking-[0.16em] text-[#05060a] uppercase shadow-[0_0_24px_rgba(158,255,26,0.35)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
            >
              Unlock Live Database
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
