import { useEffect, useState } from "react";
import { Radio } from "lucide-react";

export function SplashGate({ children }: { children: React.ReactNode }) {
  const [show, setShow] = useState(() => {
    if (typeof window === "undefined") return false;
    return !sessionStorage.getItem("echobeat-splash-done");
  });

  useEffect(() => {
    if (!show) return;
    const t = setTimeout(() => {
      sessionStorage.setItem("echobeat-splash-done", "1");
      setShow(false);
    }, 2400);
    return () => clearTimeout(t);
  }, [show]);

  if (!show) return <>{children}</>;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background">
      <div className="relative">
        <div className="size-20 rounded-2xl bg-primary flex items-center justify-center shadow-2xl shadow-primary/40 animate-fade-up">
          <Radio className="size-10 text-primary-foreground" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-primary animate-ping opacity-20" />
      </div>
      <h1 className="mt-6 text-4xl font-bold font-display tracking-tight text-gradient-primary">EchoBeat</h1>
      <div className="mt-8 flex items-end gap-1 h-6">
        {[0, 0.15, 0.3, 0.45, 0.6].map(d => (
          <span key={d} className="w-1 bg-primary rounded-full eq-bar" style={{ animationDelay: `${d}s`, height: "100%" }} />
        ))}
      </div>
      <p className="mt-4 text-xs text-muted-foreground uppercase tracking-[0.3em]">Loading</p>
    </div>
  );
}
