import { supabase } from "@/integrations/supabase/client";

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const SIGNED_YEAR = 60 * 60 * 24 * 365;

export async function uploadToBucket(
  bucket: string,
  file: File,
  prefix = ""
): Promise<{ path: string; signedUrl: string }> {
  const ext = file.name.split(".").pop() ?? "bin";
  const path = `${prefix ? prefix + "/" : ""}${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });
  if (error) throw error;
  const { data, error: sErr } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_YEAR);
  if (sErr || !data) throw sErr ?? new Error("Failed to sign URL");
  return { path, signedUrl: data.signedUrl };
}

export async function signedUrlFor(bucket: string, path: string, expires = 60 * 60): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expires);
  if (error || !data) return null;
  return data.signedUrl;
}

/** Find an album by title (case-insensitive) scoped to artist_id, or create it.
 *  Reuses existing rows. Scoping by artist matters: two different artists can
 *  each have an album/movie with the same title, and those must stay separate
 *  (this matches the DB's own unique index on (artist_id, lower(title))). */
export async function findOrCreateAlbum(
  title: string,
  artistId: string,
  coverUrl?: string | null,
  releaseYear?: number | null
): Promise<string> {
  const trimmed = title.trim();

  const { data: found, error: fErr } = await supabase
    .from("albums")
    .select("id, cover_url")
    .eq("artist_id", artistId)
    .ilike("title", trimmed)
    .maybeSingle();

  if (fErr) throw fErr;

  if (found) {
    // keep existing cover unless it was empty
    if (!found.cover_url && coverUrl) {
      await supabase.from("albums").update({ cover_url: coverUrl }).eq("id", found.id);
    }
    return found.id;
  }

  const baseSlug = slugify(trimmed) || "album";
  let slug = baseSlug;
  for (let i = 1; i < 20; i++) {
    const { data: clash } = await supabase.from("albums").select("id").eq("slug", slug).maybeSingle();
    if (!clash) break;
    slug = `${baseSlug}-${i}`;
  }
  const { data: inserted, error: iErr } = await supabase
    .from("albums")
    .insert({
      title: trimmed,
      artist_id: artistId,
      slug,
      cover_url: coverUrl ?? null,
      release_year: releaseYear ?? null,
    })
    .select("id")
    .single();
  if (iErr) throw iErr;
  return inserted.id;
}
