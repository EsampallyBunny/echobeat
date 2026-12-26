import { Link, useLocation } from "@tanstack/react-router";
import { Home, Search, Library, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/search", label: "Search", icon: Search },
  { to: "/library", label: "Library", icon: Library },
  { to: "/liked", label: "Liked", icon: Heart },
] as const;

export function MobileNav() {
  const { pathname } = useLocation();
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-sidebar/95 backdrop-blur border-t border-sidebar-border flex items-stretch pb-[env(safe-area-inset-bottom)]">
      {items.map(({ to, label, icon: Icon }) => {
        const active = pathname === to || (to !== "/home" && pathname.startsWith(to));
        return (
          <Link
            key={to}
            to={to}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
              active ? "text-foreground" : "text-muted-foreground"
            )}
          >
            <Icon className={cn("size-5", active && "scale-110")} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
