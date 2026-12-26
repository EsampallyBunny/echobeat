import { createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app/app-shell";
import { fetchPlaylist, fetchPlaylistTracks, fmtTime, coverStyle } from "@/lib/catalog";
import { TrackList } from "@/components/app/track-list";
import { usePlayer } from "@/lib/player-store";
import { Play, Shuffle } from "lucide-react";

export const Route = createFileRoute("/_protected/playlist/$id")({
  head: () => ({
    meta: [
      { title: "Playlist — EchoBeat" },
      { name: "description", content: "Listen to this playlist on EchoBeat." },
      { property: "og:title", content: "Playlist — EchoBeat" },
      { property: "og:description", content: "Listen to this playlist on EchoBeat." },
    ],
  }),
  component: PlaylistPage,
  notFoundComponent: () => <AppShell><div className="p-8">Playlist not found.</div></AppShell>,
  errorComponent: () => <AppShell><div className="p-8">Couldn't load this playlist.</div></AppShell>,
});

function PlaylistPage() {
  const { id } = Route.useParams();
  const playList = usePlayer(s => s.playList);
  const toggleShuffle = usePlayer(s => s.toggleShuffle);
  const shuffle = usePlayer(s => s.shuffle);

  const { data: p, isLoading } = useQuery({ queryKey: ["playlist", id], queryFn: () => fetchPlaylist(id) });
  const { data: ts = [] } = useQuery({ queryKey: ["playlist-tracks", id], queryFn: () => fetchPlaylistTracks(id) });

  if (isLoading) return <AppShell><div className="p-8 text-muted-foreground">Loading…</div></AppShell>;
  if (!p) throw notFound();

  const total = ts.reduce((s, t) => s + t.duration, 0);

  return (
    <AppShell>
      <div>
        <div className="flex flex-col md:flex-row md:items-end gap-6 p-6 md:p-8 pt-12 pb-10 bg-gradient-to-b from-surface-elevated to-transparent">
          <div className="size-44 md:size-56 rounded-md shadow-2xl shrink-0 bg-cover bg-center" style={coverStyle(p)} />
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold">Playlist</p>
            <h1 className="text-4xl md:text-7xl font-extrabold font-display tracking-tight mt-2">{p.name}</h1>
            {p.description && <p className="mt-3 text-muted-foreground text-sm">{p.description}</p>}
            <p className="mt-2 text-sm text-muted-foreground">{ts.length} songs, {fmtTime(total)}</p>
          </div>
        </div>

        <div className="px-6 md:px-8 py-4 flex items-center gap-4">
          <button
            onClick={() => playList(ts)}
            className="size-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
            aria-label="Play all"
          ><Play className="size-6 fill-current ml-1" /></button>
          <button
            onClick={toggleShuffle}
            className={`size-10 rounded-full border border-border flex items-center justify-center ${shuffle ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
            aria-label="Shuffle"
          ><Shuffle className="size-5" /></button>
        </div>

        <TrackList tracks={ts} />
      </div>
    </AppShell>
  );
}
