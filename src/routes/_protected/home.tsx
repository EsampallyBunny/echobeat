import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { SectionHeader, CardGrid, PlaylistCard, AlbumCard, ArtistCard, EmptyState } from "@/components/app/cards";
import {useAlbums, useArtists, usePlaylists, useTrendingSongs, useFeaturedSongs, useRecentTracks,coverStyle, type Track,} from "@/lib/catalog";
import { usePlayer } from "@/lib/player-store";
import { useAuth } from "@/lib/auth-context";
import { Play } from "lucide-react";

export const Route = createFileRoute("/_protected/home")({
  head: () => ({
    meta: [
      { title: "Home — EchoBeat" },
      { name: "description", content: "Your EchoBeat home: trending songs, new albums, artists and playlists." },
      { property: "og:title", content: "Home — EchoBeat" },
      { property: "og:description", content: "Your EchoBeat home: trending songs, new albums, artists and playlists." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return <HomePageContent />;
}

function greetingFor(hour: number) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good night";
}

function QuickTrack({ t, all }: { t: Track; all: Track[] }) {
  const playList = usePlayer(s => s.playList);
  const index = all.findIndex(x => x.id === t.id);
  return (
    <Link
      to="/album/$id"
      params={{ id: t.albumId ?? "" }}
      disabled={!t.albumId}
      className="group flex items-center gap-3 bg-surface/70 hover:bg-surface-elevated rounded-md overflow-hidden pr-3 transition-colors h-14 md:h-16"
    >
      <div className="size-14 md:size-16 shrink-0 bg-cover bg-center" style={coverStyle(t)} />
      <span className="font-semibold truncate flex-1 text-sm md:text-base">{t.title}</span>
      <button
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); playList(all, Math.max(index, 0)); }}
        className="hidden md:flex size-10 rounded-full bg-primary text-primary-foreground items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
        aria-label="Play"
      >
        <Play className="size-4 fill-current ml-0.5" />
      </button>
    </Link>
  );
}

function HomePageContent() {
  const playList = usePlayer((s) => s.playList);
  const { displayName, user } = useAuth();

  const [greeting, setGreeting] = useState("Good evening");
  useEffect(() => {
    setGreeting(greetingFor(new Date().getHours()));
  }, []);

  const { data: recent = [] } = useRecentTracks(user?.id, 6);
  const { data: trending = [] } = useTrendingSongs(12);
  const { data: featured = [] } = useFeaturedSongs(12);
  const { data: albums = [] } = useAlbums(24);
  const { data: artists = [] } = useArtists(12);
  const { data: playlists = [] } = usePlaylists(24);

  const heading = displayName ? `${greeting} ${displayName}` : greeting;
  const quick = recent.length ? recent : trending.slice(0, 6);

  return (
    <AppShell>
      <div className="p-4 md:p-8 space-y-8 md:space-y-10">
        <div>
          <h1 className="text-2xl md:text-4xl font-extrabold font-display tracking-tight">{heading}</h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-1">Pick up where you left off.</p>
          {quick.length > 0 && (
            <div className="mt-4 md:mt-6 grid grid-cols-2 lg:grid-cols-3 gap-2 md:gap-3">
              {quick.slice(0, 6).map((t) => <QuickTrack key={t.id} t={t} all={quick} />)}
            </div>
          )}
        </div>

        {featured.length > 0 && (
          <section>
            <SectionHeader title="Made for you" more />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
              {featured.map((t, i) => (
                <button
                  key={t.id}
                  onClick={() => playList(featured, i)}
                  className="group flex items-center gap-3 p-2 rounded-md hover:bg-surface-elevated/60 text-left"
                >
                  <div className="size-11 md:size-12 rounded shrink-0 bg-cover bg-center" style={coverStyle(t)} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{t.title}</div>
                    <div className="text-xs text-muted-foreground truncate">{t.artist}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        <section>
          {/* <SectionHeader title="Trending songs" more /> */}
          <SectionHeader title="Trending songs" more to="/songs"/>
          {trending.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
              {trending.map((t, i) => (
                // <button
                //   key={t.id}
                //   onClick={() => playList(trending, i)}
                //   className="group flex items-center gap-3 p-2 rounded-md hover:bg-surface-elevated/60 text-left"
                // >
                <button
                   key={t.id}
                    onClick={() => playList(trending, i)}
                     className="group flex items-center gap-4 px-1 py-2 rounded-md hover:bg-surface-elevated/60 text-left"
                      >
                  {/* <span className="w-5 md:w-6 text-right text-muted-foreground tabular-nums text-xs md:text-sm">{i + 1}</span> */}
                  <div className="size-11 md:size-12 rounded shrink-0 bg-cover bg-center" style={coverStyle(t)} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{t.title}</div>
                    <div className="text-xs text-muted-foreground truncate">{t.artist}</div>
                  </div>
                  <span className="text-xs text-muted-foreground hidden sm:inline truncate max-w-[40%]">{t.album}</span>
                </button>
              ))}
            </div>
          ) : <EmptyState message="No songs yet. Upload songs from the admin console and they'll show up here." />}
        </section>

        <section>
          {/* <SectionHeader title="New releases" more /> */}
          <SectionHeader title="New releases" more to="/albums"/>
          {albums.length ? (
            <CardGrid>{albums.slice(0, 12).map((a) => <AlbumCard key={a.id} a={a} />)}</CardGrid>
          ) : <EmptyState message="No albums yet." />}
        </section>

        {/* <section>
          <SectionHeader title="Popular artists" more />
          {artists.length ? (
            <CardGrid>{artists.map((a) => <ArtistCard key={a.id} a={a} />)}</CardGrid>
          ) : <EmptyState message="No artists yet." />}
        </section> */}

        {playlists.length > 0 && (
          <section>
            {/* <SectionHeader title="Playlists" more /> */}
            <SectionHeader title="Playlists" more to="/playlists" />
            <CardGrid>{playlists.map((p) => <PlaylistCard key={p.id} p={p} />)}</CardGrid>
          </section>
        )}
        {/* Mobile Only - Recently Added Artists
<section className="block lg:hidden">
  <SectionHeader title="Recently Added Artists" />

  {artists.length ? (
    <CardGrid>
      {artists.slice(0, 4).map((a) => (
        <ArtistCard key={a.id} a={a} />
      ))}
    </CardGrid>
  ) : (
    <EmptyState message="No artists yet." />
  )}
</section> */}
      </div>
    </AppShell>
  );
}