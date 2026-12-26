import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Loader2, UploadCloud } from "lucide-react";
import { uploadToBucket } from "@/lib/admin-helpers";

export const Route = createFileRoute("/admin/songs/$id/audio")({
  component: AttachAudioPage,
});

type SongDraft = {
  id: string;
  title: string;
  lyrics: string | null;
  published: boolean;
  audio_path: string | null;
  artists: { name: string } | null;
  albums: { title: string } | null;
};

function AttachAudioPage() {
  const { id } = useParams({ from: "/admin/songs/$id/audio" });
  const navigate = useNavigate();
  const [song, setSong] = useState<SongDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [lyrics, setLyrics] = useState("");
  const [publishNow, setPublishNow] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("songs")
        .select("id, title, lyrics, published, audio_path, artists(name), albums(title)")
        .eq("id", id)
        .single();
      if (error || !data) {
        toast.error(error?.message ?? "Song not found");
        navigate({ to: "/admin/songs" });
        return;
      }
      setSong(data as unknown as SongDraft);
      setLyrics(data.lyrics ?? "");
      setLoading(false);
    })();
  }, [id, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile) {
      toast.error("Choose an audio file");
      return;
    }
    setSubmitting(true);
    try {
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

      const audio = await uploadToBucket("audio", audioFile, "songs");

      const { error } = await supabase
        .from("songs")
        .update({
          audio_path: audio.signedUrl,
          duration,
          lyrics: lyrics || null,
          published: publishNow,
        })
        .eq("id", id);
      if (error) throw error;

      toast.success(publishNow ? "Song published" : "Audio attached");
      navigate({ to: "/admin/songs" });
    } catch (err) {
      toast.error(String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const field = "w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40";
  const label = "text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block";

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/admin/songs" className="p-2 -ml-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">Attach audio</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {song?.title} {song?.artists?.name ? `· ${song.artists.name}` : ""}
            {song?.albums?.title ? ` · ${song.albums.title}` : ""}
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="bg-surface border border-border rounded-2xl p-4 md:p-6 space-y-5">
        <div>
          <label className={label}>MP3 file *</label>
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
            className={field}
            required
          />
          <p className="text-xs text-muted-foreground mt-1">Only upload audio you have the rights to distribute.</p>
        </div>

        <div>
          <label className={label}>Lyrics {lyrics ? "" : "(unavailable — add manually if you have them)"}</label>
          <textarea value={lyrics} onChange={(e) => setLyrics(e.target.value)} className={field + " min-h-32"} />
        </div>

        <label className="inline-flex items-center gap-2 text-sm">
          <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
          Publish immediately
        </label>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition disabled:opacity-60"
          >
            {submitting ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
            {submitting ? "Saving…" : "Save audio"}
          </button>
        </div>
      </form>
    </div>
  );
}
