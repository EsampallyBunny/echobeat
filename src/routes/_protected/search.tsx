import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon, Loader2 } from "lucide-react";
import { searchCatalog } from "@/lib/catalog";
import { CardGrid, PlaylistCard, AlbumCard, ArtistCard, SectionHeader } from "@/components/app/cards";
import { TrackList } from "@/components/app/track-list";

export const Route = createFileRoute("/_protected/search")({
  head: () => ({
    meta: [
      { title: "Search — EchoBeat" },
      { name: "description", content: "Search songs, artists, albums and playlists across the EchoBeat catalog." },
      { property: "og:title", content: "Search — EchoBeat" },
      { property: "og:description", content: "Search songs, artists, albums and playlists across the EchoBeat catalog." },
    ],
  }),
  component: SearchPage,
});

const genres = [
  { label: "Pop", bg: "linear-gradient(135deg,#ec4899,#831843)" },
  { label: "Rock", bg: "linear-gradient(135deg,#ef4444,#450a0a)" },
  { label: "Hip-Hop", bg: "linear-gradient(135deg,#fbbf24,#7c2d12)" },
  { label: "Electronic", bg: "linear-gradient(135deg,#0ea5e9,#1e3a8a)" },
  { label: "Chill", bg: "linear-gradient(135deg,#a855f7,#312e81)" },
  { label: "Workout", bg: "linear-gradient(135deg,#10b981,#064e3b)" },
  { label: "Sleep", bg: "linear-gradient(135deg,#6366f1,#020617)" },
  { label: "Classical", bg: "linear-gradient(135deg,#f59e0b,#713f12)" },
  { label: "Indie", bg: "linear-gradient(135deg,#22d3ee,#155e75)" },
  { label: "Jazz", bg: "linear-gradient(135deg,#fb7185,#7f1d1d)" },
];

function SearchPage() {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(id);
  }, [q]);

  const { data: results, isFetching } = useQuery({
    queryKey: ["search", debounced],
    queryFn: () => searchCatalog(debounced),
    enabled: debounced.length > 0,
  });

  return (
    <AppShell>
      <div className="p-6 md:p-8 space-y-8">
        <div className="relative max-w-xl">
          <SearchIcon className="size-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Songs, artists, albums…"
            className="w-full h-12 pl-12 pr-10 rounded-full bg-surface-elevated text-base outline-none focus:ring-2 focus:ring-primary/50"
          />
          {isFetching && <Loader2 className="size-4 animate-spin absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground" />}
        </div>

        {!debounced && (
          <section>
            <SectionHeader title="Browse all" />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {genres.map(g => (
                <button
                  key={g.label}
                  onClick={() => setQ(g.label)}
                  className="relative aspect-square sm:aspect-[2/1] rounded-xl overflow-hidden p-4 font-display font-bold text-xl text-left hover:scale-[1.02] transition-transform"
                  style={{ background: g.bg }}
                >{g.label}</button>
              ))}
            </div>
          </section>
        )}

        {debounced && results && (
          <div className="space-y-10">
            {results.artists.length > 0 && (
              <section><SectionHeader title="Artists" /><CardGrid>{results.artists.map(a => <ArtistCard key={a.id} a={a} />)}</CardGrid></section>
            )}
            {results.tracks.length > 0 && (
              <section><SectionHeader title="Songs" /><div className="-mx-6"><TrackList tracks={results.tracks} /></div></section>
            )}
            {results.albums.length > 0 && (
              <section><SectionHeader title="Albums" /><CardGrid>{results.albums.map(a => <AlbumCard key={a.id} a={a} />)}</CardGrid></section>
            )}
            {results.playlists.length > 0 && (
              <section><SectionHeader title="Playlists" /><CardGrid>{results.playlists.map(p => <PlaylistCard key={p.id} p={p} />)}</CardGrid></section>
            )}
            {!results.tracks.length && !results.albums.length && !results.artists.length && !results.playlists.length && (
              <p className="text-muted-foreground">No results for "{q}".</p>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
