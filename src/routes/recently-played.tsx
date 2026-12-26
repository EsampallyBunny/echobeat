import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { useRecentTracks } from "@/lib/catalog";
import { useAuth } from "@/lib/auth-context";
import { TrackList } from "@/components/app/track-list";
import { AuthGuard } from "@/components/app/auth-guard";


export const Route = createFileRoute("/recently-played")({
  head: () => ({
    meta: [
      { title: "Recently Played — EchoBeat" },
      { name: "description", content: "The songs you played most recently on EchoBeat." },
      { property: "og:title", content: "Recently Played — EchoBeat" },
      { property: "og:description", content: "The songs you played most recently on EchoBeat." },
    ],
  }),
 component: ProtectedRecentlyPlayedPage,
});

function ProtectedRecentPage() {
  return (
    <AuthGuard>
      <RecentlyPlayedPage />
    </AuthGuard>
  );
}


function ProtectedRecentlyPlayedPage() {
  return (
    <AuthGuard>
      <RecentlyPlayedPage />
    </AuthGuard>
  );
}

function RecentlyPlayedPage() {
  const { user } = useAuth();
  const { data: recent = [] } = useRecentTracks(user?.id, 50);

  return (
    <AppShell>
      <div className="p-6 md:p-8 space-y-2">
        <h1 className="text-3xl font-bold font-display">Recently Played</h1>
        <p className="text-sm text-muted-foreground">
          {user ? "Your listening history" : "Sign in to track your listening history."}
        </p>
      </div>
      <TrackList tracks={recent} />
    </AppShell>
  );
}
