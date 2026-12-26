import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { SectionHeader, CardGrid, PlaylistCard, AlbumCard, ArtistCard, EmptyState } from "@/components/app/cards";
import { useAlbums, useArtists, usePlaylists, useLikedTracks } from "@/lib/catalog";
import { useAuth } from "@/lib/auth-context";
import { Link } from "@tanstack/react-router";
import { Heart, Download, Library as LibraryIcon } from "lucide-react";
import { AuthGuard } from "@/components/app/auth-guard";

export const Route = createFileRoute("/_protected/library")({
  head: () => ({
    meta: [
      { title: "Your Library — EchoBeat" },
      { name: "description", content: "Your playlists, albums, artists and liked songs on EchoBeat." },
      { property: "og:title", content: "Your Library — EchoBeat" },
      { property: "og:description", content: "Your playlists, albums, artists and liked songs on EchoBeat." },
    ],
  }),
  // component: LibraryPage,
component: ProtectedLibraryPage,
});

function ProtectedLibraryPage() {
  return (
    <AuthGuard>
      <LibraryPage />
    </AuthGuard>
  );
}

function LibraryPage() {
  const { user } = useAuth();
  const { data: playlists = [] } = usePlaylists();
  const { data: albums = [] } = useAlbums();
  const { data: artists = [] } = useArtists();
  const { data: liked = [] } = useLikedTracks(user?.id);

  return (
    <AppShell>
      <div className="p-6 md:p-8 space-y-10">
        <div className="flex items-center gap-3">
          <LibraryIcon className="size-7 text-primary" />
          <h1 className="text-3xl font-bold font-display">Your Library</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link to="/liked" className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-br from-primary/30 to-primary/5 hover:from-primary/40 transition-colors">
            <div className="size-12 rounded bg-primary flex items-center justify-center"><Heart className="size-6 fill-current text-primary-foreground" /></div>
            <div><div className="font-semibold">Liked Songs</div><div className="text-xs text-muted-foreground">{liked.length} songs</div></div>
          </Link>
          <Link to="/downloads" className="flex items-center gap-3 p-4 rounded-xl bg-surface hover:bg-surface-elevated transition-colors">
            <div className="size-12 rounded bg-accent flex items-center justify-center"><Download className="size-6" /></div>
            <div><div className="font-semibold">Downloads</div><div className="text-xs text-muted-foreground">Offline mode</div></div>
          </Link>
        </div>

        <section>
          <SectionHeader title="Playlists" />
          {playlists.length ? <CardGrid>{playlists.map(p => <PlaylistCard key={p.id} p={p} />)}</CardGrid> : <EmptyState message="No playlists yet." />}
        </section>
        <section>
          <SectionHeader title="Albums" />
          {albums.length ? <CardGrid>{albums.map(a => <AlbumCard key={a.id} a={a} />)}</CardGrid> : <EmptyState message="No albums yet." />}
        </section>


      {/* Mobile Only - Artists */}
<div className="md:hidden">
  <SectionHeader title="Artists" />

  {artists.length ? (
    <div className="grid grid-cols-3 gap-2">
      {artists.slice(0, 6).map((a) => (
        // <ArtistCard key={a.id} a={a} />
        <ArtistCard key={a.id}a={a}compact/>
      ))}
    </div>
  ) : (
    <EmptyState message="No artists yet." />
  )}
</div>
      </div>
    </AppShell>
  );
}
