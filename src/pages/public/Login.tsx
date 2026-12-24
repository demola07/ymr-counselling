import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, KeyRound, MailCheck, ShieldCheck } from "lucide-react";
import { FORCED_SIGN_OUT_KEY, useAuth } from "@/auth/AuthProvider";
import { DEMO_ACCOUNTS, MOCK_PASSWORD } from "@/auth/mockUsers";
import { Embers } from "@/components/brand/Embers";
import { BrandLockup, YmrTenLogo } from "@/components/brand/Logo";
import { NationsBurst } from "@/components/brand/NationsBurst";
import { Skyline } from "@/components/brand/Skyline";
import { Field, inputCls } from "@/components/forms/FormKit";
import { API_MODE, ApiError, api } from "@/data/api";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { isEmail } from "./useStepForm";

function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-fg lg:grid lg:grid-cols-2">
      <aside className="grain relative hidden overflow-hidden lg:block">
        <NationsBurst intensity={0.7} />
        <Embers density={40} className="absolute inset-0 h-full w-full" />
        <div className="relative z-10 flex h-full flex-col justify-between p-12">
          <BrandLockup />
          <div>
            <YmrTenLogo className="w-28" />
            <h1 className="mt-8 font-display text-6xl font-black leading-[0.9] text-metal">
              Staff
              <br />
              Portal
            </h1>
            <p className="mt-6 max-w-sm text-fg/70">Capture forms with AI, follow up every soul, and see the whole picture — across every edition of YMR.</p>
          </div>
          <p className="text-xs text-fg/40">Restricted to the YMR Counselling & Follow-up team.</p>
        </div>
        <Skyline className="absolute inset-x-0 bottom-0 h-56" seed={10} />
      </aside>
      <main className="flex min-h-screen flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-fg/60 hover:text-fg">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
          <span className="flex items-center gap-2">
            <ThemeToggle />
            <span className="lg:hidden">
              <BrandLockup />
            </span>
          </span>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}

export default function Login() {
  const { login, user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string; notice?: string; email?: string } };
  // Shown once after the portal signed someone out because the server ended their session
  const [forced] = useState(() => {
    try {
      const was = sessionStorage.getItem(FORCED_SIGN_OUT_KEY) === "1";
      sessionStorage.removeItem(FORCED_SIGN_OUT_KEY);
      return was;
    } catch {
      return false;
    }
  });
  const notice = loc.state?.notice ?? (forced ? "You've been signed out. Your session ended or your account was changed; if you can't sign in again, contact the team lead." : null);
  const [email, setEmail] = useState(loc.state?.email ?? "");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={loc.state?.from ?? "/portal"} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
      nav(loc.state?.from ?? "/portal", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-brand">
          <ShieldCheck className="h-6 w-6" />
        </span>
        <h2 className="mt-6 font-display text-4xl font-bold">Welcome back</h2>
        <p className="mt-2 text-fg/60">Sign in with your team account.</p>
        {notice && (
          <p role="status" className="mt-6 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
            <MailCheck className="mt-0.5 h-4 w-4 flex-none" /> {notice}
          </p>
        )}

        <form onSubmit={submit} className="mt-8 space-y-5">
          <Field label="Email">
            <input className={inputCls} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Password">
            <div className="relative">
              <input className={cn(inputCls, "pr-12")} type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-fg/50 hover:text-fg" aria-label={show ? "Hide password" : "Show password"}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <div className="-mt-2 text-right">
            <Link to="/forgot-password" className="text-sm text-fg/60 hover:text-brand">
              Forgot password?
            </Link>
          </div>
          {error && (
            <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn-ember w-full !py-3.5 disabled:opacity-60">
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-fg/60">
          New to the counselling team?{" "}
          <Link to="/join" className="font-semibold text-brand hover:underline">
            Join the team
          </Link>
        </p>

        {API_MODE === "mock" && (
          <div className="mt-10 rounded-2xl border border-dashed border-fg/15 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-fg/50">
              <KeyRound className="h-3.5 w-3.5" /> Demo accounts (mock mode)
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => {
                    setEmail(a.email);
                    setPassword(MOCK_PASSWORD);
                  }}
                  className="rounded-full border border-fg/10 bg-fg/[0.04] px-3 py-1.5 text-xs hover:border-gold/60 hover:text-brand"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) return setError("Enter the email you use to sign in.");
    setBusy(true);
    setError(null);
    try {
      await api.auth.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      {sent ? (
        <div>
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-brand">
            <MailCheck className="h-6 w-6" />
          </span>
          <h2 className="mt-6 font-display text-4xl font-bold">Check your email</h2>
          <p className="mt-3 text-fg/65">
            If <strong className="text-fg">{email}</strong> belongs to an approved team member, we've sent a link to choose a new password. It works once and expires in 2 hours.
          </p>
          <p className="mt-3 text-sm text-fg/50">Nothing arrived? Check spam, or ask a super admin for a setup link.</p>
          <Link to="/login" className="btn-ghost-gold mt-8">
            Back to sign in
          </Link>
        </div>
      ) : (
        <>
          <h2 className="font-display text-4xl font-bold">Forgot your password?</h2>
          <p className="mt-2 text-fg/60">Enter your email and we'll send you a link to choose a new one.</p>
          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            <Field label="Email">
              <input className={inputCls} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            <button type="submit" disabled={busy} className="btn-ember w-full !py-3.5 disabled:opacity-60">
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-fg/60">
            Remembered it?{" "}
            <Link to="/login" className="font-semibold text-brand hover:underline">
              Sign in
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}

/** Opened from an invite or a forgot-password email: /setup-password?token=…[&reset=1] */
export function SetupPassword() {
  const nav = useNavigate();
  const params = new URLSearchParams(useLocation().search);
  const tokenValue = params.get("token") ?? "";
  const isReset = params.get("reset") === "1";
  const [pw, setPw] = useState({ password: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.password.length < 8) return setError("Use at least 8 characters.");
    if (pw.password !== pw.confirm) return setError("Passwords don't match.");
    setBusy(true);
    setError(null);
    try {
      // Saving a password never signs anyone in: they sign in with it next
      const { email } = await api.auth.setupPassword(tokenValue, pw.password);
      const notice = isReset ? "Password changed. Sign in with your new password." : "Password set. Sign in to get started.";
      nav("/login", { replace: true, state: { notice, email } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-brand">
        <KeyRound className="h-6 w-6" />
      </span>
      <h2 className="mt-6 font-display text-4xl font-bold">{isReset ? "Choose a new password" : "Set up your password"}</h2>
      <p className="mt-2 text-fg/60">{isReset ? "Your old password stops working once you save this one." : "Welcome to the YMR counselling team. Choose a password to finish setting up your account."}</p>
      {!tokenValue ? (
        <p className="mt-8 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          This link is incomplete. Open it again from your email, or ask a super admin for a new one.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
          <Field label="New password" hint="At least 8 characters">
            <input className={inputCls} type="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} />
          </Field>
          <Field label="Confirm password">
            <input className={inputCls} type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </Field>
          {error && (
            <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn-ember w-full !py-3.5 disabled:opacity-60">
            {busy ? "Saving…" : isReset ? "Save new password" : "Save password"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
