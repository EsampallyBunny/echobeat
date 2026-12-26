import { createFileRoute, useNavigate, Link, Navigate } from "@tanstack/react-router";
import { useState } from "react";
import { Radio, Mail, Lock, User, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Create account — EchoBeat" }] }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingVerify, setPendingVerify] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/home`,
        data: { display_name: name.trim() },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      // Don't navigate manually — the session resolving here doesn't mean
      // AuthProvider's context has processed the SIGNED_IN event yet
      // (that arrives on a later tick via onAuthStateChange). Navigating
      // immediately would race the _protected.tsx guard and bounce back to
      // /login. The `if (user) return <Navigate />` check below fires once
      // context has actually caught up.
      return;
    }
    setPendingVerify(true);
    toast.success("Verification email sent — check your inbox.");
  };

  const onResend = async () => {
    setBusy(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/home` },
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else toast.success("Verification email resent.");
  };


  const onGoogle = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error("Google sign-in failed");
      return;
    }
    // Same reasoning as above: let the reactive `user` check redirect once
    // context has actually updated, rather than racing it here.
    setBusy(false);
  };

  if (user) {
    return <Navigate to="/home" replace />;
  }

  if (pendingVerify) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute -top-40 -left-40 size-[500px] rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 size-[500px] rounded-full bg-primary-glow/10 blur-3xl" />
        <div className="relative w-full max-w-md bg-surface/80 backdrop-blur border border-border rounded-2xl p-6 sm:p-8 shadow-2xl animate-fade-up text-center">
          <div className="mx-auto size-14 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
            <MailCheck className="size-7 text-primary-foreground" />
          </div>
          <h1 className="mt-4 text-2xl font-bold font-display tracking-tight">Verify your email</h1>
          <p className="text-sm text-muted-foreground mt-2">
            We sent a confirmation link to <span className="text-foreground font-medium">{email}</span>.
            Click it to activate your account — you must verify before signing in.
          </p>
          <button
            onClick={onResend}
            disabled={busy}
            className="mt-6 w-full h-11 rounded-md border border-border bg-background/40 hover:bg-surface-elevated transition-colors text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-60"
          >{busy && <Loader2 className="size-4 animate-spin" />} Resend email</button>
          <p className="mt-4 text-sm text-muted-foreground">
            Already verified? <Link to="/login" className="text-primary hover:underline font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-40 -left-40 size-[500px] rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute -bottom-40 -right-40 size-[500px] rounded-full bg-primary-glow/10 blur-3xl" />

      <div className="relative w-full max-w-md bg-surface/80 backdrop-blur border border-border rounded-2xl p-6 sm:p-8 shadow-2xl animate-fade-up">

        <div className="flex flex-col items-center mb-6">
          <div className="size-14 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
            <Radio className="size-7 text-primary-foreground" />
          </div>
          <h1 className="mt-4 text-3xl font-bold font-display tracking-tight">Join EchoBeat</h1>
          <p className="text-sm text-muted-foreground mt-1">Create your free account to start listening.</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Display name</span>
            <div className="mt-1 relative">
              <User className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text" required value={name} onChange={e => setName(e.target.value)}
                placeholder="Your name"
                className="w-full h-11 pl-10 pr-3 rounded-md bg-background/60 border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 text-sm"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email</span>
            <div className="mt-1 relative">
              <Mail className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email" required value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@echobeat.app"
                className="w-full h-11 pl-10 pr-3 rounded-md bg-background/60 border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 text-sm"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Password</span>
            <div className="mt-1 relative">
              <Lock className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type={show ? "text" : "password"} required minLength={8} value={password} onChange={e => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full h-11 pl-10 pr-10 rounded-md bg-background/60 border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 text-sm"
              />
              <button type="button" onClick={() => setShow(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </label>

          <label className="flex items-start gap-2 text-sm text-muted-foreground">
            <input type="checkbox" required className="accent-primary size-4 mt-0.5" />
            <span>I agree to the <a className="text-primary hover:underline">Terms</a> and <a className="text-primary hover:underline">Privacy Policy</a>.</span>
          </label>

          <button
            type="submit" disabled={busy}
            className="w-full h-11 rounded-md bg-primary text-primary-foreground font-semibold hover:bg-primary-glow transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >{busy && <Loader2 className="size-4 animate-spin" />} Create account</button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="flex-1 h-px bg-border" /> OR <div className="flex-1 h-px bg-border" />
        </div>

        <button onClick={onGoogle} disabled={busy} className="w-full h-11 rounded-md border border-border bg-background/40 hover:bg-surface-elevated transition-colors flex items-center justify-center gap-3 text-sm font-medium disabled:opacity-60">
          <svg viewBox="0 0 24 24" className="size-4"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.56c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.56-2.77c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.77.42 3.45 1.18 4.95l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
          Sign up with Google
        </button>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account? <Link to="/login" className="text-primary hover:underline font-medium">Log in</Link>
        </p>
      </div>
    </div>
  );
}
