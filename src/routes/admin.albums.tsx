import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
// import { slugify } from "@/lib/admin-helpers";
import { slugify, uploadToBucket } from "@/lib/admin-helpers";

export const Route = createFileRoute("/admin/albums")({
  component: AlbumsPage,
});

type ArtistOpt = { id: string; name: string };
// type AlbumRow = { id: string; title: string; artist_id: string; artists: { name: string } | null };

type AlbumRow = {
  id: string;
  title: string;
  artist_id: string;
  cover_url: string | null;
  artists: { name: string } | null;
};

function AlbumsPage() {
  const [rows, setRows] = useState<AlbumRow[]>([]);
  const [artists, setArtists] = useState<ArtistOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [artistId, setArtistId] = useState("");
  const [year, setYear] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    const [a, b] = await Promise.all([
      // supabase.from("albums").select("id, title, artist_id, artists(name)").order("title"),
      supabase.from("albums").select("id, title, artist_id, cover_url, artists(name)").order("title"),
      supabase.from("artists").select("id, name").order("name"),
    ]);
    setRows((a.data as AlbumRow[]) ?? []);
    setArtists(b.data ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artistId) return toast.error("Title and Artist are required");
    setSaving(true);
    const { error } = await supabase.from("albums").insert({
      title: title.trim(),
      artist_id: artistId,
      slug: slugify(title) || "album",
      release_year: year ? Number(year) : null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Album added");
    setTitle(""); setArtistId(""); setYear("");
    load();
  };

  const changeCover = async (
  id: string,
  e: React.ChangeEvent<HTMLInputElement>
) => {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    const uploaded = await uploadToBucket(
      "covers",
      file,
      "albums"
    );

    const { error } = await supabase
      .from("albums")
      .update({
        cover_url: uploaded.signedUrl,
      })
      .eq("id", id);

    if (error) throw error;

    toast.success("Album cover updated");

    load();
  } catch (err: any) {
    toast.error(err.message);
  }
};

  const del = async (id: string) => {
    if (!confirm("Delete album?")) return;
    const { error } = await supabase.from("albums").delete().eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };

  const inp = "w-full bg-background border border-border rounded-lg px-3 py-2 text-sm";
//   const filteredRows = rows.filter(r =>
//   r.title.toLowerCase().includes(search.toLowerCase())
// );
  const filteredRows = rows.filter(r => {
  const text = search.toLowerCase();

  return (
    r.title.toLowerCase().includes(text) ||
    (r.artists?.name ?? "").toLowerCase().includes(text)
  );
});

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Albums</h1>
        <p className="text-sm text-muted-foreground mt-1">{loading ? "Loading…" : `${rows.length} total`}</p>
      </div>

      <form onSubmit={submit} className="bg-surface border border-border rounded-2xl p-4 md:p-5 space-y-3">
        <div className="grid md:grid-cols-3 gap-3">
          <div>
            <label className="text-xs uppercase text-muted-foreground mb-1.5 block">Movie / Album *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className={inp} maxLength={200} />
          </div>
          <div>
            <label className="text-xs uppercase text-muted-foreground mb-1.5 block">Artist *</label>
            <select value={artistId} onChange={e => setArtistId(e.target.value)} className={inp}>
              <option value="">Select…</option>
              {artists.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs uppercase text-muted-foreground mb-1.5 block">Release year</label>
            <input type="number" min={1900} max={2100} value={year} onChange={e => setYear(e.target.value)} className={inp} />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold disabled:opacity-60">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add
          </button>
        </div>
      </form>
      
      <div className="mb-4">
  <input
    type="text"
    placeholder="🔍 Search Movie / Album..."
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    className="w-full bg-background border border-border rounded-lg px-4 py-3 text-sm"
  />
</div>

      <div className="bg-surface border border-border rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin size-5 text-muted-foreground" /></div>
        ) : filteredRows.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">No albums yet.</div>
        ) : filteredRows.map(r => (
          <div key={r.id} className="flex items-center justify-between px-4 py-3 border-b border-border last:border-0 text-sm">
            {/* <div className="min-w-0">
              <div className="font-medium truncate">{r.title}</div>
              <div className="text-xs text-muted-foreground truncate">{r.artists?.name ?? "—"}</div>
            </div> */}
            <div className="flex items-center gap-3">
  <img
    src={r.cover_url || "/placeholder.svg"}
    alt={r.title}
    className="w-14 h-14 rounded-lg object-cover border"
  />

  <div className="min-w-0">
    <div className="font-medium truncate">{r.title}</div>
    <div className="text-xs text-muted-foreground truncate">
      {r.artists?.name ?? "—"}
    </div>
  </div>
</div>

            {/* <button onClick={() => del(r.id)} className="p-2 text-muted-foreground hover:text-destructive" aria-label="Delete">
              <Trash2 className="size-4" />
            </button> */}

             <div className="flex items-center gap-2">

  <label className="cursor-pointer rounded-lg bg-primary px-3 py-2 text-xs text-primary-foreground">
    Change Cover

    <input
      type="file"
      accept="image/*"
      className="hidden"
      onChange={(e) => changeCover(r.id, e)}
    />
  </label>

  <button
    onClick={() => del(r.id)}
    className="p-2 text-muted-foreground hover:text-destructive"
    aria-label="Delete"
  >
    <Trash2 className="size-4" />
  </button>

</div>

          </div>
        ))}
      </div>
    </div>
  );
}
