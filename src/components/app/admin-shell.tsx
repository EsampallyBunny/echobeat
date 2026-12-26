import { type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Music, Mic2, Disc3, Tag, Languages, Smile,
  ArrowLeft, Radio, Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminGuard } from "./admin-guard";
import { useState } from "react";

const nav = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/songs", label: "Songs", icon: Music },
  { to: "/admin/artists", label: "Artists", icon: Mic2 },
  { to: "/admin/albums", label: "Albums", icon: Disc3 },
  { to: "/admin/genres", label: "Genres", icon: Tag },
  { to: "/admin/languages", label: "Languages", icon: Languages },
  { to: "/admin/moods", label: "Moods", icon: Smile },
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: s => s.location.pathname });
  const [open, setOpen] = useState(false);
  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(to + "/");

  return (
    <AdminGuard>
      <div className="min-h-screen w-full bg-background text-foreground flex">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed md:sticky top-0 z-40 h-screen w-64 shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform",
            open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          )}
        >
          <div className="px-6 py-5 flex items-center gap-2 border-b border-sidebar-border">
            <div className="size-8 rounded-lg bg-primary flex items-center justify-center">
              <Radio className="size-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-base">EchoBeat</div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Admin Console</div>
            </div>
          </div>
          <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
            {nav.map(item => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive(item.to, "exact" in item ? item.exact : false)
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent/50"
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="p-3 border-t border-sidebar-border">
            <Link
              to="/home"
              className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-primary/10 text-primary hover:bg-primary/20 transition"
            >
              <ArrowLeft className="size-4" /> Back to App
            </Link>
          </div>
        </aside>

        {open && (
          <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setOpen(false)} />
        )}

        {/* Main */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="md:hidden sticky top-0 z-20 h-14 bg-surface border-b border-border flex items-center gap-3 px-4">
            <button onClick={() => setOpen(true)} aria-label="Menu" className="p-2 -ml-2">
              <Menu className="size-5" />
            </button>
            <span className="font-display font-bold">Admin Console</span>
          </header>
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </AdminGuard>
  );
}
