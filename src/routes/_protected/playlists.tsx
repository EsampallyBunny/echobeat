import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app/app-shell";
import { CardGrid, PlaylistCard, EmptyState } from "@/components/app/cards";
import { usePlaylists } from "@/lib/catalog";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_protected/playlists")({
  head: () => ({
    meta: [
      { title: "Playlists — EchoBeat" },
      { name: "description", content: "Browse and create playlists on EchoBeat." },
      { property: "og:title", content: "Playlists — EchoBeat" },
      { property: "og:description", content: "Browse and create playlists on EchoBeat." },
    ],
  }),
  component: PlaylistsPage,
});

function PlaylistsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: playlists = [] } = usePlaylists();
  const [creating, setCreating] = useState(false);

  const createPlaylist = async () => {
    if (!user) { toast.error("Sign in to create a playlist"); return; }
    const title = window.prompt("Playlist name", "My Playlist");
    if (!title?.trim()) return;
    setCreating(true);
    const { error } = await supabase.from("playlists").insert({ title: title.trim(), owner_id: user.id });
    setCreating(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Playlist created");
    qc.invalidateQueries({ queryKey: ["playlists"] });
  };

  return (
    <AppShell>
      <div className="p-6 md:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold font-display">Playlists</h1>
          <button
            onClick={createPlaylist}
            disabled={creating}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-glow transition-colors disabled:opacity-60"
          >
            {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Create playlist
          </button>
        </div>
        {playlists.length ? (
          <CardGrid>{playlists.map(p => <PlaylistCard key={p.id} p={p} />)}</CardGrid>
        ) : <EmptyState message="No playlists yet — create your first one." />}
      </div>
    </AppShell>
  );
}
