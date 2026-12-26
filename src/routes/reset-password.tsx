import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Radio, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Set new password — EchoBeat" }] }),
  component: ResetPasswordPage,
  ssr: false,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Supabase recovery links land here with the session populated via URL hash.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated. You're signed in!");
    navigate({ to: "/home" });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-40 -left-40 size-[500px] rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute -bottom-40 -right-40 size-[500px] rounded-full bg-primary-glow/10 blur-3xl" />

      <div className="relative w-full max-w-md bg-surface/80 backdrop-blur border border-border rounded-2xl p-6 sm:p-8 shadow-2xl animate-fade-up">
        <div className="flex flex-col items-center mb-6">
          <div className="size-14 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
            <Radio className="size-7 text-primary-foreground" />
          </div>
          <h1 className="mt-4 text-2xl font-bold font-display tracking-tight">Set a new password</h1>
          <p className="text-sm text-muted-foreground mt-1">Pick something strong you'll remember.</p>
        </div>

        {!ready ? (
          <div className="text-sm text-muted-foreground text-center py-6">
            Validating reset link…
            <div className="mt-4">
              <Link to="/forgot-password" className="text-primary hover:underline">Request a new link</Link>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">New password</span>
              <div className="mt-1 relative">
                <Lock className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={show ? "text" : "password"} required minLength={8} value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full h-11 pl-10 pr-10 rounded-md bg-background/60 border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 text-sm"
                />
                <button type="button" onClick={() => setShow(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </label>
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Confirm new password</span>
              <div className="mt-1 relative">
                <Lock className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={show ? "text" : "password"} required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)}
                  className="w-full h-11 pl-10 pr-3 rounded-md bg-background/60 border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 text-sm"
                />
              </div>
            </label>
            <button
              type="submit" disabled={busy}
              className="w-full h-11 rounded-md bg-primary text-primary-foreground font-semibold hover:bg-primary-glow transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >{busy && <Loader2 className="size-4 animate-spin" />} Update password</button>
          </form>
        )}
      </div>
    </div>
  );
}
