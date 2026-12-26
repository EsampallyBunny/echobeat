import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app/app-shell";
import { CardGrid, PlaylistCard, ArtistCard, EmptyState } from "@/components/app/cards";
import { usePlaylists, useArtists, useLikedTracks, useRecentTracks } from "@/lib/catalog";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { LogOut } from "lucide-react";

export const Route = createFileRoute("/_protected/profile")({
  head: () => ({
    meta: [
      { title: "Your Profile — EchoBeat" },
      { name: "description", content: "Your EchoBeat profile, playlists and listening activity." },
      { property: "og:title", content: "Your Profile — EchoBeat" },
      { property: "og:description", content: "Your EchoBeat profile, playlists and listening activity." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, displayName } = useAuth();
  const { data: playlists = [] } = usePlaylists();
  const { data: artists = [] } = useArtists(5);
  const { data: liked = [] } = useLikedTracks(user?.id);
  const { data: recent = [] } = useRecentTracks(user?.id, 50);

  const name = displayName || user?.email?.split("@")[0] || "Guest";
  const initials = name.slice(0, 2).toUpperCase();

  const handleSignOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    // Don't navigate manually — same reasoning as the sign-in race. Once
    // AuthProvider's context processes SIGNED_OUT, `_protected.tsx`'s own
    // guard (this page is already inside that layout) will redirect to
    // /login on its own. Navigating here risked landing on /login while
    // `user` was still momentarily stale, which would immediately bounce
    // back to /home via login.tsx's own reactive check — sign-out
    // appearing to silently do nothing.
  };

  return (
    <AppShell>
      <div>
        <div className="flex flex-col sm:flex-row sm:items-end gap-6 p-6 md:p-8 pt-12 pb-10 bg-gradient-to-b from-primary/30 to-transparent">
          <div className="size-28 md:size-40 rounded-full bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center text-4xl md:text-5xl font-bold text-primary-foreground shadow-2xl">{initials}</div>
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold">Profile</p>
            <h1 className="text-4xl md:text-6xl font-extrabold font-display tracking-tight mt-2 break-words">{name}</h1>
            <p className="mt-4 text-sm text-muted-foreground">
              <span className="text-foreground font-semibold">{playlists.length}</span> playlists •{" "}
              <span className="text-foreground font-semibold">{liked.length}</span> liked songs •{" "}
              <span className="text-foreground font-semibold">{recent.length}</span> recent plays
            </p>
          </div>
        </div>

        <div className="px-6 md:px-8 space-y-10 pb-8">
          <section>
            <h2 className="text-2xl font-bold font-display mb-4">Artists on EchoBeat</h2>
            {artists.length ? <CardGrid>{artists.map(a => <ArtistCard key={a.id} a={a} />)}</CardGrid> : <EmptyState message="No artists yet." />}
          </section>

          <section>
            <h2 className="text-2xl font-bold font-display mb-4">Playlists</h2>
            {playlists.length ? <CardGrid>{playlists.slice(0, 5).map(p => <PlaylistCard key={p.id} p={p} />)}</CardGrid> : <EmptyState message="No playlists yet." />}
          </section>

          {user && (
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-border hover:bg-surface-elevated transition-colors text-sm font-semibold"
            ><LogOut className="size-4" /> Log out</button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
