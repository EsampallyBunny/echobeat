import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
// import { Plus, Music, Loader2, Trash2, CheckCircle2, XCircle } from "lucide-react";
import {Plus,Music,Loader2,Trash2,CheckCircle2,XCircle,Upload,} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/songs/")({
  component: SongsList,
});

type Row = {
  id: string; title: string; published: boolean; featured: boolean; audio_path: string | null;
  artists: { name: string } | null;
  albums: { title: string } | null;
};

function SongsList() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("songs")
      .select("id, title, published, featured, audio_path, artists(name), albums(title)")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setRows((data as Row[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const del = async (id: string) => {
    if (!confirm("Delete this song?")) return;
    const { error } = await supabase.from("songs").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    load();
  };

  const togglePublished = async (id: string, current: boolean, hasAudio: boolean) => {
    if (!current && !hasAudio) {
      toast.error("Attach audio before publishing");
      return;
    }
    const { error } = await supabase.from("songs").update({ published: !current }).eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">Songs</h1>
          <p className="text-sm text-muted-foreground mt-1">{loading ? "Loading…" : `${rows.length} total`}</p>
        </div>
        {/* <Link
          to="/admin/songs/new"
          className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:opacity-90 transition"
        >
          <Plus className="size-4" /> Upload song
        </Link>
      </div> */}
  </div>
  <div className="flex items-center gap-2 flex-wrap">
  <Link
    to="/admin/songs/new"
    className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:opacity-90 transition">
    <Plus className="size-4" /> Upload song
  </Link>
  <Link
    to="/admin/songs/bulk"
    className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold hover:bg-muted transition">
    <Upload className="size-4" /> Bulk import
  </Link>
</div>

      

      {loading ? (
        <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin size-5 text-muted-foreground" /></div>
      ) : rows.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl p-10 text-center">
          <Music className="mx-auto size-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">No songs yet. Upload your first one.</p>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden">
          <div className="hidden md:grid grid-cols-[1fr_1fr_1fr_100px_80px] gap-4 px-4 py-3 border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
            <div>Title</div><div>Artist</div><div>Album</div><div>Status</div><div></div>
          </div>
          {rows.map(r => (
            <div key={r.id} className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_1fr_1fr_100px_80px] gap-2 md:gap-4 px-4 py-3 border-b border-border last:border-0 items-center text-sm">
              <div className="min-w-0">
                <div className="font-medium truncate">{r.title}</div>
                <div className="md:hidden text-xs text-muted-foreground truncate">
                  {r.artists?.name ?? "—"} · {r.albums?.title ?? "—"}
                </div>
                {!r.audio_path && (
                  <Link to="/admin/songs/$id/audio" params={{ id: r.id }} className="md:hidden text-xs text-primary underline">
                    Needs audio
                  </Link>
                )}
              </div>
              <div className="hidden md:block truncate">{r.artists?.name ?? "—"}</div>
              <div className="hidden md:block truncate">{r.albums?.title ?? "—"}</div>
              <div className="hidden md:block">
                {r.audio_path ? (
                  <button onClick={() => togglePublished(r.id, r.published, !!r.audio_path)} className="inline-flex items-center gap-1 text-xs">
                    {r.published ? <CheckCircle2 className="size-3.5 text-primary" /> : <XCircle className="size-3.5 text-muted-foreground" />}
                    {r.published ? "Published" : "Draft"}
                  </button>
                ) : (
                  <Link to="/admin/songs/$id/audio" params={{ id: r.id }} className="inline-flex items-center gap-1 text-xs text-primary underline">
                    Needs audio
                  </Link>
                )}
              </div>
              <div className="justify-self-end">
                <button onClick={() => del(r.id)} aria-label="Delete" className="p-2 text-muted-foreground hover:text-destructive">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}