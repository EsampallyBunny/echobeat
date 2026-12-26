import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Search, Bell } from "lucide-react";
import { useState } from "react";

export function TopBar() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: s => s.location.pathname });
  const isSearch = pathname.startsWith("/search");
  const [q, setQ] = useState("");

  return (
    <header className="h-16 shrink-0 flex items-center gap-3 px-4 md:px-6 sticky top-0 z-10 bg-background/70 backdrop-blur border-b border-border">
      <div className="hidden md:flex items-center gap-1">
        <button
          onClick={() => window.history.back()}
          className="size-8 rounded-full bg-surface-elevated/60 flex items-center justify-center text-muted-foreground hover:text-foreground"
          aria-label="Back"
        ><ChevronLeft className="size-5" /></button>
        <button
          onClick={() => window.history.forward()}
          className="size-8 rounded-full bg-surface-elevated/60 flex items-center justify-center text-muted-foreground hover:text-foreground"
          aria-label="Forward"
        ><ChevronRight className="size-5" /></button>
      </div>

      <div className="flex-1 max-w-md">
        {isSearch && (
          <div className="relative">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="What do you want to play?"
              className="w-full h-10 pl-9 pr-3 rounded-full bg-surface-elevated text-sm outline-none focus:ring-2 focus:ring-primary/60"
            />
          </div>
        )}
      </div>

      <button className="text-muted-foreground hover:text-foreground" aria-label="Notifications">
        <Bell className="size-5" />
      </button>
      <Link
        to="/profile"
        className="size-9 rounded-full bg-gradient-to-br from-primary to-primary-glow text-primary-foreground font-semibold flex items-center justify-center text-sm"
        aria-label="Profile"
      >EB</Link>
    </header>
  );
}
