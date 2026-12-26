import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { CardGrid, AlbumCard, EmptyState } from "@/components/app/cards";
import { useAlbums } from "@/lib/catalog";

export const Route = createFileRoute("/_protected/albums")({
  head: () => ({
    meta: [
      { title: "Albums — EchoBeat" },
      { name: "description", content: "Browse every album in the EchoBeat catalog." },
      { property: "og:title", content: "Albums — EchoBeat" },
      { property: "og:description", content: "Browse every album in the EchoBeat catalog." },
    ],
  }),
  component: AlbumsPage,
});

function AlbumsPage() {
  const { data: albums = [], isLoading } = useAlbums();
  return (
    <AppShell>
      <div className="p-6 md:p-8 space-y-6">
        <h1 className="text-3xl font-bold font-display">Albums</h1>
        {albums.length ? (
          <CardGrid>{albums.map(a => <AlbumCard key={a.id} a={a} />)}</CardGrid>
        ) : !isLoading && <EmptyState message="No albums yet." />}
      </div>
    </AppShell>
  );
}
