import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { TrackList } from "@/components/app/track-list";
import { fmtTime, useLikedTracks } from "@/lib/catalog";
import { usePlayer } from "@/lib/player-store";
import { useAuth } from "@/lib/auth-context";
import { Play, Shuffle, Heart } from "lucide-react";

export const Route = createFileRoute("/_protected/liked")({
  head: () => ({
    meta: [
      { title: "Liked Songs — EchoBeat" },
      { name: "description", content: "Every song you've liked on EchoBeat, in one place." },
      { property: "og:title", content: "Liked Songs — EchoBeat" },
      { property: "og:description", content: "Every song you've liked on EchoBeat, in one place." },
    ],
  }),
  component: LikedPage,
});

function LikedPage() {
  const { user } = useAuth();
  const playList = usePlayer(s => s.playList);
  const toggleShuffle = usePlayer(s => s.toggleShuffle);
  const shuffle = usePlayer(s => s.shuffle);
  const { data: likedTracks = [] } = useLikedTracks(user?.id);
  const totalSec = likedTracks.reduce((s, t) => s + t.duration, 0);

  return (
    <AppShell>
      <div>
        <div className="relative flex items-end gap-6 p-6 md:p-8 pt-12 pb-10 bg-gradient-to-b from-primary/40 via-primary/15 to-transparent">
          <div className="size-32 md:size-56 rounded-md bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center shadow-2xl shrink-0">
            <Heart className="size-14 md:size-20 text-primary-foreground fill-current" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold">Playlist</p>
            <h1 className="text-3xl md:text-7xl font-extrabold font-display tracking-tight mt-2">Liked Songs</h1>
            <p className="mt-4 text-sm text-muted-foreground">
              You • <span className="text-foreground">{likedTracks.length} songs</span> • {fmtTime(totalSec)}
            </p>
          </div>
        </div>

        <div className="px-6 md:px-8 py-4 flex items-center gap-4">
          <button
            onClick={() => playList(likedTracks)}
            className="size-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
            aria-label="Play all"
          ><Play className="size-6 fill-current ml-1" /></button>
          <button
            onClick={toggleShuffle}
            className={`size-10 rounded-full border border-border flex items-center justify-center ${shuffle ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
            aria-label="Shuffle"
          ><Shuffle className="size-5" /></button>
        </div>

        {!user ? (
          <p className="px-6 md:px-8 text-sm text-muted-foreground">Sign in to see your liked songs.</p>
        ) : (
          <TrackList tracks={likedTracks} />
        )}
      </div>
    </AppShell>
  );
}
