import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { CardGrid, ArtistCard, EmptyState } from "@/components/app/cards";
import { useArtists } from "@/lib/catalog";

export const Route = createFileRoute("/_protected/artists")({
  head: () => ({
    meta: [
      { title: "Artists — EchoBeat" },
      { name: "description", content: "Discover every artist featured on EchoBeat." },
      { property: "og:title", content: "Artists — EchoBeat" },
      { property: "og:description", content: "Discover every artist featured on EchoBeat." },
    ],
  }),
  component: ArtistsPage,
});

function ArtistsPage() {
  const { data: artists = [], isLoading } = useArtists();
  return (
    <AppShell>
      <div className="p-6 md:p-8 space-y-6">
        <h1 className="text-3xl font-bold font-display">Artists</h1>
        {artists.length ? (
          <CardGrid>{artists.map(a => <ArtistCard key={a.id} a={a} />)}</CardGrid>
        ) : !isLoading && <EmptyState message="No artists yet." />}
      </div>
    </AppShell>
  );
}
