import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Music, Mic2, Disc3, Users, ListMusic, PlayCircle, HardDrive,
  UploadCloud, Rocket,
} from "lucide-react";

export const Route = createFileRoute("/admin/")({
  component: DashboardPage,
});

type Counts = {
  songs: number; artists: number; albums: number;
  users: number; playlists: number; streams: number;
};

function DashboardPage() {
  const [c, setC] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const head = { count: "exact" as const, head: true };
      const [songs, artists, albums, users, playlists, streams] = await Promise.all([
        supabase.from("songs").select("*", head),
        supabase.from("artists").select("*", head),
        supabase.from("albums").select("*", head),
        supabase.from("profiles").select("*", head),
        supabase.from("playlists").select("*", head),
        supabase.from("history").select("*", head),
      ]);
      setC({
        songs: songs.count ?? 0,
        artists: artists.count ?? 0,
        albums: albums.count ?? 0,
        users: users.count ?? 0,
        playlists: playlists.count ?? 0,
        streams: streams.count ?? 0,
      });
      setLoading(false);
    })();
  }, []);

  const cards = [
    { label: "Total Songs", icon: Music, value: c?.songs, to: "/admin/songs" },
    { label: "Total Artists", icon: Mic2, value: c?.artists, to: "/admin/artists" },
    { label: "Total Albums", icon: Disc3, value: c?.albums, to: "/admin/albums" },
    { label: "Total Users", icon: Users, value: c?.users, to: "/admin" },
    { label: "Total Playlists", icon: ListMusic, value: c?.playlists, to: "/admin" },
    { label: "Total Streams", icon: PlayCircle, value: c?.streams, to: "/admin" },
  ];

  return (
    <div className="p-4 md:p-8 space-y-8 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Live overview of your EchoBeat catalog.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
        {cards.map(({ icon: Icon, label, value, to }) => (
          <Link
            key={label}
            to={to}
            className="bg-surface border border-border rounded-2xl p-4 md:p-5 hover:border-primary/40 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="mt-3 text-2xl md:text-3xl font-bold font-display tabular-nums">
              {loading ? "…" : value?.toLocaleString() ?? 0}
            </div>
          </Link>
        ))}
      </div>

      <section className="bg-surface border border-border rounded-2xl p-5 md:p-6">
        <div className="flex items-center gap-3 mb-3">
          <HardDrive className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-bold font-display">Storage</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          {["audio", "covers", "banners", "avatars"].map(b => (
            <div key={b} className="bg-background rounded-lg border border-border p-3">
              <div className="text-xs text-muted-foreground uppercase tracking-wide">{b}</div>
              <div className="text-sm font-semibold mt-1">Private bucket</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface border border-border rounded-2xl p-5 md:p-6">
        <div className="flex items-center gap-3 mb-4">
          <Rocket className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-bold font-display">Getting started</h2>
        </div>
        <ol className="space-y-3 text-sm">
          <li className="flex gap-3">
            <span className="size-6 shrink-0 rounded-full bg-primary/15 text-primary font-bold text-xs flex items-center justify-center">1</span>
            <span>Add an <Link to="/admin/artists" className="text-primary underline">artist</Link>, then optionally seed <Link to="/admin/genres" className="text-primary underline">genres</Link>, <Link to="/admin/languages" className="text-primary underline">languages</Link>, and <Link to="/admin/moods" className="text-primary underline">moods</Link>.</span>
          </li>
          <li className="flex gap-3">
            <span className="size-6 shrink-0 rounded-full bg-primary/15 text-primary font-bold text-xs flex items-center justify-center">2</span>
            <span><Link to="/admin/songs/new" className="text-primary underline inline-flex items-center gap-1"><UploadCloud className="size-3.5"/> Upload a song</Link> — pick or type the movie/album name and it will auto-reuse an existing album.</span>
          </li>
          <li className="flex gap-3">
            <span className="size-6 shrink-0 rounded-full bg-primary/15 text-primary font-bold text-xs flex items-center justify-center">3</span>
            <span>Mark songs as Published so listeners can see them in the app.</span>
          </li>
        </ol>
      </section>
    </div>
  );
}
