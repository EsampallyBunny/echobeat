import { Link, useRouterState } from "@tanstack/react-router";
import {
  Home, Search, Library, Heart, ListMusic, Disc3, Mic2, Podcast,
  ListOrdered, Clock, Download, Settings, Plus, Radio, ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";


const main = [
  { to: "/home", label: "Home", icon: Home, exact: true },
  { to: "/search", label: "Search", icon: Search },
  { to: "/library", label: "Your Library", icon: Library },
];

const library = [
  { to: "/liked", label: "Liked Songs", icon: Heart },
  { to: "/playlists", label: "Playlists", icon: ListMusic },
  { to: "/albums", label: "Albums", icon: Disc3 },
  { to: "/artists", label: "Artists", icon: Mic2 },
  { to: "/podcasts", label: "Podcasts", icon: Podcast },
  { to: "/queue", label: "Queue", icon: ListOrdered },
  { to: "/recently-played", label: "Recently Played", icon: Clock },
  { to: "/downloads", label: "Downloads", icon: Download },
];

export function Sidebar() {
  const pathname = useRouterState({ select: s => s.location.pathname });
  const { isAdmin } = useAuth();
  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(to + "/");


  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col bg-sidebar border-r border-sidebar-border">
      <div className="px-6 py-5 flex items-center gap-2">
        <div className="size-8 rounded-lg bg-primary flex items-center justify-center">
          <Radio className="size-5 text-primary-foreground" />
        </div>
        <span className="font-display font-bold text-lg tracking-tight">EchoBeat</span>
      </div>

      <nav className="px-3 space-y-1">
        {main.map(item => (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
              isActive(item.to, item.exact)
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent/50"
            )}
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6 px-6 pb-2 flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Library</span>
        <button className="text-muted-foreground hover:text-foreground transition-colors" aria-label="Create playlist">
          <Plus className="size-4" />
        </button>
      </div>

      <nav className="px-3 space-y-1 overflow-y-auto scrollbar-thin flex-1">
        {library.map(item => (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
              isActive(item.to)
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent/50"
            )}
          >
            <item.icon className="size-4" />
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="p-3 border-t border-sidebar-border space-y-1">
        {isAdmin && (
          <Link
            to="/admin"
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
              isActive("/admin")
                ? "bg-primary/15 text-primary"
                : "text-primary hover:bg-primary/10"
            )}
          >
            <ShieldCheck className="size-4" />
            Admin Console
          </Link>
        )}
        <Link
          to="/settings"
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
            isActive("/settings")
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent/50"
          )}
        >
          <Settings className="size-4" />
          Settings
        </Link>
      </div>

    </aside>
  );
}
