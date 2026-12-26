import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Loader2, UploadCloud } from "lucide-react";
import { uploadToBucket, findOrCreateAlbum } from "@/lib/admin-helpers";

export const Route = createFileRoute("/admin/songs/new")({
  component: UploadSongPage,
});

type Opt = { id: string; name: string };
type ArtistOpt = { id: string; name: string };
type AlbumOpt = { id: string; title: string; artist_id: string };

function UploadSongPage() {
  const navigate = useNavigate();
  const [artists, setArtists] = useState<ArtistOpt[]>([]);
  const [albums, setAlbums] = useState<AlbumOpt[]>([]);
  const [genres, setGenres] = useState<Opt[]>([]);
  const [languages, setLanguages] = useState<Opt[]>([]);
  const [moods, setMoods] = useState<Opt[]>([]);

  const [title, setTitle] = useState("");
  const [artistId, setArtistId] = useState("");
  const [albumTitle, setAlbumTitle] = useState(""); // free text — reuses if exists
  const [genreId, setGenreId] = useState("");
  const [languageId, setLanguageId] = useState("");
  const [moodId, setMoodId] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [albumCoverFile, setAlbumCoverFile] = useState<File | null>(null);
  const [featured, setFeatured] = useState(false);
  const [explicit, setExplicit] = useState(false);
  const [published, setPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const [a, al, g, l, m] = await Promise.all([
        supabase.from("artists").select("id, name").order("name"),
        supabase.from("albums").select("id, title, artist_id").order("title"),
        supabase.from("genres").select("id, name").order("name"),
        supabase.from("languages").select("id, name").order("name"),
        supabase.from("moods").select("id, name").order("name"),
      ]);
      setArtists(a.data ?? []);
      setAlbums(al.data ?? []);
      setGenres(g.data ?? []);
      setLanguages(l.data ?? []);
      setMoods(m.data ?? []);
    })();
  }, []);

  const albumSuggestions = artistId ? albums.filter(a => a.artist_id === artistId) : [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !artistId || !albumTitle || !genreId || !languageId || !moodId || !releaseDate || !lyrics || !audioFile || !coverFile) {
      toast.error("Please fill all required fields");
      return;
    }
    setSubmitting(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      const releaseYear = new Date(releaseDate).getFullYear();

      // 1. Upload cover first (reused for album if new)
      // const cover = await uploadToBucket("covers", coverFile, "songs");

      // 1. Upload album cover (optional)
let albumCoverUrl: string | null = null;

if (albumCoverFile) {
  const albumCover = await uploadToBucket(
    "covers",
    albumCoverFile,
    "albums"
  );

  albumCoverUrl = albumCover.signedUrl;
}

// 2. Upload song cover
const cover = await uploadToBucket(
  "covers",
  coverFile,
  "songs"
);
      // Read audio duration
// const duration = await new Promise<number>((resolve) => {
//   const audioElement = document.createElement("audio");
//   audioElement.preload = "metadata";

//   audioElement.onloadedmetadata = () => {
//     resolve(Math.round(audioElement.duration));
//     URL.revokeObjectURL(audioElement.src);
//   };

//   audioElement.src = URL.createObjectURL(audioFile);
// });
// Read audio duration safely before uploading
const duration = await new Promise<number>((resolve, reject) => {
  const audioElement = document.createElement("audio");
  const objectUrl = URL.createObjectURL(audioFile);

  audioElement.preload = "metadata";

  const cleanup = () => {
    URL.revokeObjectURL(objectUrl);
    audioElement.removeAttribute("src");
    audioElement.load();
  };

  audioElement.onloadedmetadata = () => {
    const seconds = audioElement.duration;

    console.log("AUDIO DURATION:", seconds);

    if (Number.isFinite(seconds) && seconds > 0) {
      cleanup();
      resolve(Math.round(seconds));
    } else {
      cleanup();
      reject(new Error("Could not read audio duration"));
    }
  };

  audioElement.onerror = () => {
    cleanup();
    reject(new Error("Could not load audio file to read duration"));
  };

  audioElement.src = objectUrl;
});

      // 2. Upload audio
      const audio = await uploadToBucket("audio", audioFile, "songs");
      // 3. Find or create album (reuse by title+artist)
      // const albumId = await findOrCreateAlbum(albumTitle, artistId, cover.signedUrl, releaseYear);

      const albumId = await findOrCreateAlbum(albumTitle,artistId,albumCoverUrl,releaseYear);

      // 4. Insert song
      const { error } = await supabase.from("songs").insert({
        title: title.trim(),
        artist_id: artistId,
        album_id: albumId,
        genre_id: genreId,
        language_id: languageId,
        mood_id: moodId,
        audio_path: audio.signedUrl,
        cover_url: cover.signedUrl,
        duration,
        lyrics,
        release_year: releaseYear,
        featured,
        explicit,
        published,
        uploaded_by: uid,

      });
      if (error) throw error;
      toast.success("Song uploaded");
      navigate({ to: "/admin/songs" });
    // } catch (err: unknown) {
    //   const msg = err instanceof Error ? err.message : "Upload failed";
    //   toast.error(msg);
    // } finally {
    //   setSubmitting(false);
    // }

    } catch (err) {
  // console.error("UPLOAD ERROR:", err);

console.error("UPLOAD ERROR:", err);
console.log("MESSAGE:", (err as any)?.message);
console.log("DETAILS:", (err as any)?.details);
console.log("HINT:", (err as any)?.hint);
console.log("CODE:", (err as any)?.code);

  toast.error(String(err));
} finally {
  setSubmitting(false);
}

  };

  const field = "w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40";
  const label = "text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block";

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/admin/songs" className="p-2 -ml-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">Upload song</h1>
          <p className="text-sm text-muted-foreground mt-1">Files are stored in private buckets and served via signed URLs.</p>
        </div>
      </div>

      <form onSubmit={submit} className="bg-surface border border-border rounded-2xl p-4 md:p-6 space-y-5">
        <div>
          <label className={label}>Title *</label>
          <input value={title} onChange={e => setTitle(e.target.value)} className={field} required maxLength={200} />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className={label}>Artist *</label>
            <select value={artistId} onChange={e => setArtistId(e.target.value)} className={field} required>
              <option value="">Select artist…</option>
              {artists.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            {artists.length === 0 && (
              <p className="text-xs text-muted-foreground mt-1">No artists yet. <Link to="/admin/artists" className="text-primary underline">Add one</Link>.</p>
            )}
          </div>
          <div>
            <label className={label}>Movie / Album *</label>
            <input
              value={albumTitle}
              onChange={e => setAlbumTitle(e.target.value)}
              list="album-list"
              className={field}
              placeholder="Type or pick existing"
              required
              maxLength={200}
            />
            <datalist id="album-list">
              {albumSuggestions.map(a => <option key={a.id} value={a.title} />)}
            </datalist>
            <p className="text-xs text-muted-foreground mt-1">Existing album is reused automatically.</p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className={label}>Genre *</label>
            <select value={genreId} onChange={e => setGenreId(e.target.value)} className={field} required>
              <option value="">Select…</option>
              {genres.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Language *</label>
            <select value={languageId} onChange={e => setLanguageId(e.target.value)} className={field} required>
              <option value="">Select…</option>
              {languages.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Mood *</label>
            <select value={moodId} onChange={e => setMoodId(e.target.value)} className={field} required>
              <option value="">Select…</option>
              {moods.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className={label}>Release date *</label>
          <input type="date" value={releaseDate} onChange={e => setReleaseDate(e.target.value)} className={field} required />
        </div>

        <div>
          <label className={label}>Lyrics *</label>
          <textarea value={lyrics} onChange={e => setLyrics(e.target.value)} className={field + " min-h-32"} required />
        </div>

        {/* <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className={label}>MP3 file *</label>
            <input type="file" accept="audio/*" onChange={e => setAudioFile(e.target.files?.[0] ?? null)} className={field} required />
          </div>
          <div>
            <label className={label}>Cover image *</label>
            <input type="file" accept="image/*" onChange={e => setCoverFile(e.target.files?.[0] ?? null)} className={field} required />
          </div>
        </div> */}

        <div className="grid md:grid-cols-3 gap-4">
  <div>
    <label className={label}>MP3 file *</label>
    <input
      type="file"
      accept="audio/*"
      onChange={e => setAudioFile(e.target.files?.[0] ?? null)}
      className={field}
      required
    />
  </div>

  <div>
    <label className={label}>Album Cover *</label>
    <input
      type="file"
      accept="image/*"
      onChange={e => setAlbumCoverFile(e.target.files?.[0] ?? null)}
      className={field}
    />
  </div>

  <div>
    <label className={label}>Song Cover *</label>
    <input
      type="file"
      accept="image/*"
      onChange={e => setCoverFile(e.target.files?.[0] ?? null)}
      className={field}
      required
    />
  </div>
</div>

        <div className="flex flex-wrap gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={featured} onChange={e => setFeatured(e.target.checked)} />
            Featured
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={explicit} onChange={e => setExplicit(e.target.checked)} />
            Explicit
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={published} onChange={e => setPublished(e.target.checked)} />
            Published
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition disabled:opacity-60"
          >
            {submitting ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
            {submitting ? "Uploading…" : "Upload song"}
          </button>
        </div>
      </form>
    </div>
  );
}
