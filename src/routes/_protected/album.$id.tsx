import { createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app/app-shell";
import { fetchAlbum, fetchSongsByAlbum, fmtTime, coverStyle } from "@/lib/catalog";
import { TrackList } from "@/components/app/track-list";
import { usePlayer } from "@/lib/player-store";
import { Play, Shuffle } from "lucide-react";

export const Route = createFileRoute("/_protected/album/$id")({
  head: () => ({
    meta: [
      { title: "Album — EchoBeat" },
      { name: "description", content: "Listen to this album on EchoBeat." },
      { property: "og:title", content: "Album — EchoBeat" },
      { property: "og:description", content: "Listen to this album on EchoBeat." },
    ],
  }),
  component: AlbumPage,
  notFoundComponent: () => <AppShell><div className="p-8">Album not found.</div></AppShell>,
  errorComponent: () => <AppShell><div className="p-8">Couldn't load this album.</div></AppShell>,
});

function AlbumPage() {
  const { id } = Route.useParams();
  const playList = usePlayer(s => s.playList);
  const toggleShuffle = usePlayer(s => s.toggleShuffle);
  const shuffle = usePlayer(s => s.shuffle);

  const { data: album, isLoading } = useQuery({ queryKey: ["album", id], queryFn: () => fetchAlbum(id) });
  const { data: ts = [] } = useQuery({ queryKey: ["album-tracks", id], queryFn: () => fetchSongsByAlbum(id) });

  if (isLoading) return <AppShell><div className="p-8 text-muted-foreground">Loading…</div></AppShell>;
  if (!album) throw notFound();

  const total = ts.reduce((s, t) => s + t.duration, 0);

  return (
    <AppShell>
      <div>
        <div className="flex flex-col md:flex-row md:items-end gap-6 p-6 md:p-8 pt-12 pb-10 bg-gradient-to-b from-surface-elevated to-transparent">
          <div className="size-44 md:size-56 rounded-md shadow-2xl shrink-0 bg-cover bg-center" style={coverStyle(album)} />
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold">Album</p>
            <h1 className="text-4xl md:text-7xl font-extrabold font-display tracking-tight mt-2">{album.name}</h1>
            <p className="mt-3 text-sm">
              <span className="font-semibold">{album.artist}</span>
              <span className="text-muted-foreground">
                {album.year ? ` • ${album.year}` : ""} • {ts.length} songs, {fmtTime(total)}
              </span>
            </p>
          </div>
        </div>

        <div className="px-6 md:px-8 py-4 flex items-center gap-4">
          <button
            onClick={() => playList(ts)}
            className="size-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
            aria-label="Play"
          ><Play className="size-6 fill-current ml-1" /></button>
          <button
            onClick={toggleShuffle}
            className={`size-10 rounded-full border border-border flex items-center justify-center ${shuffle ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
            aria-label="Shuffle"
          ><Shuffle className="size-5" /></button>
        </div>

        <TrackList tracks={ts} showAlbum={false} />
      </div>
    </AppShell>
  );
}
