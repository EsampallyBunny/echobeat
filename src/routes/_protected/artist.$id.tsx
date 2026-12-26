import { createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app/app-shell";
import { fetchArtist, fetchSongsByArtist, fetchAlbumsByArtist, coverStyle } from "@/lib/catalog";
import { TrackList } from "@/components/app/track-list";
import { CardGrid, AlbumCard } from "@/components/app/cards";
import { Play, BadgeCheck } from "lucide-react";
import { useState } from "react";
import { usePlayer } from "@/lib/player-store";

export const Route = createFileRoute("/_protected/artist/$id")({
  head: () => ({
    meta: [
      { title: "Artist — EchoBeat" },
      { name: "description", content: "Explore this artist's songs and albums on EchoBeat." },
      { property: "og:title", content: "Artist — EchoBeat" },
      { property: "og:description", content: "Explore this artist's songs and albums on EchoBeat." },
    ],
  }),
  component: ArtistPage,
  notFoundComponent: () => <AppShell><div className="p-8">Artist not found.</div></AppShell>,
  errorComponent: () => <AppShell><div className="p-8">Couldn't load this artist.</div></AppShell>,
});

function ArtistPage() {
  const { id } = Route.useParams();
  const [following, setFollowing] = useState(false);
  const playList = usePlayer(s => s.playList);

  const { data: artist, isLoading } = useQuery({ queryKey: ["artist", id], queryFn: () => fetchArtist(id) });
  const { data: popular = [] } = useQuery({ queryKey: ["artist-songs", id], queryFn: () => fetchSongsByArtist(id) });
  const { data: artistAlbums = [] } = useQuery({ queryKey: ["artist-albums", id], queryFn: () => fetchAlbumsByArtist(id) });

  if (isLoading) return <AppShell><div className="p-8 text-muted-foreground">Loading…</div></AppShell>;
  if (!artist) throw notFound();

  return (
    <AppShell>
      <div>
        <div className="relative h-72 flex items-end p-6 md:p-8 bg-cover bg-center" style={coverStyle(artist)}>
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
          <div className="relative">
            <div className="flex items-center gap-2 text-sm font-semibold"><BadgeCheck className="size-5 text-primary" /> Verified Artist</div>
            <h1 className="text-4xl md:text-7xl font-extrabold font-display tracking-tight mt-2">{artist.name}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{popular.length} songs on EchoBeat</p>
          </div>
        </div>

        <div className="px-6 md:px-8 py-4 flex items-center gap-4">
          <button
            onClick={() => playList(popular)}
            className="size-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
            aria-label="Play"
          ><Play className="size-6 fill-current ml-1" /></button>
          <button
            onClick={() => setFollowing(f => !f)}
            className="px-5 py-2 rounded-full border border-border text-sm font-semibold hover:bg-surface-elevated transition-colors"
          >{following ? "Following" : "Follow"}</button>
        </div>

        <section>
          <h2 className="px-6 md:px-8 text-2xl font-bold font-display mb-2">Popular</h2>
          <TrackList tracks={popular.slice(0, 10)} />
        </section>

        {artistAlbums.length > 0 && (
          <section className="px-6 md:px-8 pb-10">
            <h2 className="text-2xl font-bold font-display mb-4">Albums</h2>
            <CardGrid>{artistAlbums.map(al => <AlbumCard key={al.id} a={al} />)}</CardGrid>
          </section>
        )}

        {artist.bio && (
          <section className="px-6 md:px-8 pb-10 max-w-3xl">
            <h2 className="text-2xl font-bold font-display mb-3">About</h2>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{artist.bio}</p>
          </section>
        )}
      </div>
    </AppShell>
  );
}
