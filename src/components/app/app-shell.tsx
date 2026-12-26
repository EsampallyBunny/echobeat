import { type ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { Player } from "./player";
import { TopBar } from "./topbar";
import { MobileNav } from "./mobile-nav";
import { usePlayer } from "@/lib/player-store";

export function AppShell({ children }: { children: ReactNode }) {
  const hasTrack = usePlayer(s => !!s.current);
  // Mobile reserves space at the bottom: 4rem nav + (mini-player ~3.5rem if a track is loaded)
  const mobilePad = hasTrack ? "pb-[calc(4rem+3.75rem)]" : "pb-16";

  return (
    <div className="md:h-screen w-full md:flex md:flex-col bg-background text-foreground md:overflow-hidden">
      <div className="md:flex md:flex-1 md:min-h-0">
        <Sidebar />
        <main className={`flex-1 flex flex-col min-w-0 bg-gradient-to-b from-surface to-background ${mobilePad} md:pb-0`}>
          <TopBar />
          <div className="flex-1 md:overflow-y-auto md:scrollbar-thin">
            {children}
          </div>
        </main>
      </div>
      <Player />
      <MobileNav />
    </div>
  );
}
