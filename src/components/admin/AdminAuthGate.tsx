import React, { useState, useEffect } from 'react';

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
      setErrorMsg('Enter a valid email address.');
      return;
    }

    if (passwordInput !== REQUIRED_ADMIN_PASSWORD) {
      setErrorMsg('Incorrect password.');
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
    <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-y-auto bg-[#06070a] px-4 py-10 text-white">
      <div className="w-full max-w-[380px]">
        <div className="rounded-xl border border-white/[0.08] bg-[#0a0c10] p-7">
          <img
            src="/mas-logo.png"
            alt="Million At Stake"
            className="h-6 w-auto object-contain"
          />

          <h1 className="mt-5 text-lg font-semibold tracking-[-0.02em] text-white">
            Sign in to MAS Admin
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Enter your coordinator email and access password to manage startup
            registrations.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-200"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} noValidate className="mt-5 space-y-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-login-email"
                className="text-xs font-medium text-zinc-300"
              >
                Email
              </label>
              <input
                id="admin-login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="name@ecell-iitkgp.co.in"
                className="w-full rounded-lg border border-white/10 bg-[#06070a] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-white/35"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-login-password"
                  className="text-xs font-medium text-zinc-300"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="cursor-pointer text-[11px] text-zinc-500 hover:text-zinc-300"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="admin-login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Access password"
                className="w-full rounded-lg border border-white/10 bg-[#06070a] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-white/35"
              />
            </div>

            <button
              type="submit"
              className="mt-1 w-full cursor-pointer rounded-lg bg-white py-2.5 text-xs font-semibold text-[#05060a] transition-colors hover:bg-zinc-200"
            >
              Sign in
            </button>
          </form>
        </div>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={onBackToSite}
            className="cursor-pointer text-xs text-zinc-500 transition-colors hover:text-zinc-300"
          >
            Return to Million At Stake website
          </button>
        </div>
      </div>
    </div>
  );
}
