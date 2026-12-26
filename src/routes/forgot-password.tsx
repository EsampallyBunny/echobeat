import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Radio, Mail, Loader2, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset password — EchoBeat" }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
    toast.success("Reset link sent! Check your inbox.");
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
          <h1 className="mt-4 text-2xl font-bold font-display tracking-tight">Reset your password</h1>
          <p className="text-sm text-muted-foreground mt-1 text-center">
            {sent ? "Check your inbox for the reset link." : "Enter your email and we'll send you a reset link."}
          </p>
        </div>

        {!sent ? (
          <form onSubmit={onSubmit} className="space-y-4">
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
            <button
              type="submit" disabled={busy}
              className="w-full h-11 rounded-md bg-primary text-primary-foreground font-semibold hover:bg-primary-glow transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >{busy && <Loader2 className="size-4 animate-spin" />} Send reset link</button>
          </form>
        ) : (
          <div className="rounded-md bg-primary/10 border border-primary/30 p-4 text-sm text-muted-foreground">
            We sent a password reset link to <span className="text-foreground font-medium">{email}</span>. Click it to choose a new password.
          </div>
        )}

        <p className="mt-6 text-center text-sm">
          <Link to="/login" className="text-primary hover:underline font-medium inline-flex items-center gap-1">
            <ArrowLeft className="size-3" /> Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
