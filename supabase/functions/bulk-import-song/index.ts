// Supabase Edge Function: bulk-import-song
//
// Processes ONE song URL per invocation. The client (admin.songs.bulk.tsx)
// calls this once per pasted link with a small concurrency pool, so all
// rate-limiting / retry / progress logic for the *batch* lives client-side;
// this function only has to do one song's worth of work reliably.
//
// AUDIO IS NEVER DOWNLOADED HERE. The pasted URL is only ever used to
// *identify* the song (via oEmbed title lookup or as a raw search string).
// The resulting song is inserted with audio_path = null and published =
// false ("needs audio") — the admin attaches a licensed audio file
// afterward from Admin → Songs. This avoids ever fetching or storing
// copyrighted audio without rights.
//
// Required secrets (Supabase → Edge Functions → Secrets):
//   SUPABASE_URL, SUPABASE_ANON_KEY   — auto-injected by the platform
//   MUSIXMATCH_API_KEY  (optional)    — enables licensed lyrics lookup
//   ANTHROPIC_API_KEY   (optional)    — enables AI-assisted mood fallback
//
// No service-role key is used. All database/storage writes run as the
// calling admin's own JWT, so Postgres RLS is the real authorization
// boundary — this function cannot do anything the admin couldn't already
// do by hand.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type ImportResult = {
  status: "imported" | "exists" | "failed";
  retryable?: boolean;
  url: string;
  title?: string;
  artist?: string;
  album?: string;
  songId?: string;
  error?: string;
  fields?: Record<string, boolean>;
};

function json(body: ImportResult, statusCode = 200) {
  return new Response(JSON.stringify(body), {
    status: statusCode,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastErr;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Turn a pasted line into a search query, WITHOUT ever fetching audio/video content. */
async function resolveQuery(raw: string): Promise<{ query: string; sourceTitle?: string }> {
  let url: URL | null = null;
  try {
    url = new URL(raw);
  } catch {
    // Not a URL — treat as a raw "Artist - Title" style search string.
    return { query: raw.trim() };
  }

  const host = url.hostname.replace(/^www\./, "");

  // YouTube oEmbed: public, metadata-only (title/author), no video/audio fetched.
  if (host === "youtube.com" || host === "youtu.be" || host === "m.youtube.com") {
    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(raw)}&format=json`;
      const res = await withRetry(() => fetch(oembedUrl));
      if (res.ok) {
        const data = await res.json();
        const title: string = data.title ?? "";
        const author: string = data.author_name ?? "";
        const cleaned = title
          .replace(/\(.*?(lyric|official|audio|video|full song|hd|4k).*?\)/gi, "")
          .replace(/\[.*?\]/g, "")
          .trim();
        return { query: author ? `${author} ${cleaned}` : cleaned, sourceTitle: title };
      }
    } catch {
      // fall through to path-based fallback below
    }
  }

  // Spotify oEmbed: same idea — metadata only.
  if (host === "open.spotify.com") {
    try {
      const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(raw)}`;
      const res = await withRetry(() => fetch(oembedUrl));
      if (res.ok) {
        const data = await res.json();
        if (data.title) return { query: data.title, sourceTitle: data.title };
      }
    } catch {
      // fall through
    }
  }

  // Generic fallback: use the last path segment as a rough query.
  const lastSegment = decodeURIComponent(
    url.pathname.split("/").filter(Boolean).pop() ?? ""
  ).replace(/[-_]+/g, " ");
  return { query: lastSegment || raw };
}

type ItunesTrack = {
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  releaseDate?: string;
  primaryGenreName?: string;
  country?: string;
};

async function searchItunes(query: string): Promise<ItunesTrack | null> {
  if (!query.trim()) return null;
  const searchUrl = `https://itunes.apple.com/search?media=music&entity=song&limit=1&term=${encodeURIComponent(query)}`;
  const res = await withRetry(() => fetch(searchUrl));
  if (!res.ok) throw new Error(`iTunes lookup failed (${res.status})`);
  const data = await res.json();
  const track = data?.results?.[0];
  return track ?? null;
}

/** Deezer's public search has much stronger coverage of Indian film/regional
 *  music than iTunes. No API key required for basic search. Used as a
 *  fallback when iTunes has no match. */
async function searchDeezer(query: string): Promise<ItunesTrack | null> {
  if (!query.trim()) return null;
  try {
    const searchUrl = `https://api.deezer.com/search?limit=1&q=${encodeURIComponent(query)}`;
    const res = await withRetry(() => fetch(searchUrl));
    if (!res.ok) return null;
    const data = await res.json();
    const track = data?.data?.[0];
    if (!track) return null;
    return {
      trackName: track.title,
      artistName: track.artist?.name,
      collectionName: track.album?.title,
      artworkUrl100: track.album?.cover_big ?? track.album?.cover_medium,
      releaseDate: undefined, // Deezer's search endpoint doesn't include this; left unavailable rather than guessed.
      primaryGenreName: undefined,
    };
  } catch {
    return null;
  }
}

/** Fetch external artwork bytes and store them in the existing `covers` bucket. */
async function uploadCoverFromUrl(
  supabase: ReturnType<typeof createClient>,
  artworkUrl: string,
  prefix: string
): Promise<string | null> {
  try {
    // Request a larger artwork size than the default thumbnail.
    const hiRes = artworkUrl.replace(/\d+x\d+bb(\.\w+)$/, "600x600bb$1");
    const res = await withRetry(() => fetch(hiRes));
    if (!res.ok) return null;
    const blob = await res.blob();
    const contentType = res.headers.get("content-type") ?? "image/jpeg";
    const ext = contentType.includes("png") ? "png" : "jpg";
    const path = `${prefix}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("covers")
      .upload(path, blob, { contentType, upsert: false });
    if (error) return null;
    const { data: signed } = await supabase.storage
      .from("covers")
      .createSignedUrl(path, 60 * 60 * 24 * 365);
    return signed?.signedUrl ?? null;
  } catch {
    return null;
  }
}

/** Licensed lyrics lookup via Musixmatch. Returns whatever the API tier permits
 *  (a free key legally returns only a short synced snippet, not full text —
 *  a full-catalog commercial Musixmatch license is required for complete lyrics). */
async function fetchLyrics(
  title: string,
  artist: string
): Promise<string | null> {
  const key = Deno.env.get("MUSIXMATCH_API_KEY");
  if (!key) return null;
  try {
    const url = `https://api.musixmatch.com/ws/1.1/matcher.lyrics.get?q_track=${encodeURIComponent(
      title
    )}&q_artist=${encodeURIComponent(artist)}&apikey=${key}`;
    const res = await withRetry(() => fetch(url));
    if (!res.ok) return null;
    const data = await res.json();
    const bodyText: string | undefined = data?.message?.body?.lyrics?.lyrics_body;
    if (!bodyText) return null;
    // Musixmatch appends a licensing disclaimer line on non-commercial keys — keep as-is,
    // it documents that this is the licensed portion, not a scrape.
    return bodyText.trim();
  } catch {
    return null;
  }
}

const LANG_HINTS: Record<string, RegExp> = {
  Hindi: /[\u0900-\u097F]/,
  Telugu: /[\u0C00-\u0C7F]/,
  Tamil: /[\u0B80-\u0BFF]/,
  Malayalam: /[\u0D00-\u0D7F]/,
  Kannada: /[\u0C80-\u0CFF]/,
  Bengali: /[\u0980-\u09FF]/,
  Punjabi: /[\u0A00-\u0A7F]/,
  Arabic: /[\u0600-\u06FF]/,
  Japanese: /[\u3040-\u30FF]/,
  Korean: /[\uAC00-\uD7AF]/,
  Chinese: /[\u4E00-\u9FFF]/,
};

/** Script-based language detection from title/lyrics text. Deliberately does
 *  NOT infer language from country/artist — only from actual text content. */
function detectLanguage(sampleText: string): string | null {
  for (const [lang, re] of Object.entries(LANG_HINTS)) {
    if (re.test(sampleText)) return lang;
  }
  if (/^[\x00-\x7F\s.,!?'"()-]+$/.test(sampleText) && sampleText.trim().length > 0) {
    return "English";
  }
  return null;
}

const MOOD_KEYWORDS: Record<string, string[]> = {
  Devotional: ["devotional", "bhajan", "spiritual"],
  Romantic: ["romance", "romantic", "love"],
  Party: ["dance", "party", "club"],
  Energetic: ["hip-hop", "hip hop", "rock", "electronic", "edm"],
  Calm: ["ambient", "acoustic", "chill", "lo-fi", "lofi"],
  Classical: ["classical"],
  Sad: ["sad", "melanchol", "heartbreak"],
};

/** Best-effort mood from genre keywords; falls back to an optional AI
 *  classification over title/genre/lyrics-snippet text only (no audio). */
async function classifyMood(
  genre: string | null,
  title: string,
  lyricsSnippet: string | null
): Promise<string | null> {
  const haystack = `${genre ?? ""} ${title}`.toLowerCase();
  for (const [mood, keywords] of Object.entries(MOOD_KEYWORDS)) {
    if (keywords.some((k) => haystack.includes(k))) return mood;
  }

  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!anthropicKey) return null;

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": anthropicKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 20,
        messages: [
          {
            role: "user",
            content:
              `Pick exactly one mood word for this song, from this list only: ` +
              `Happy, Sad, Romantic, Emotional, Energetic, Calm, Melancholic, Motivational, Party, Devotional, Dark, Chill. ` +
              `Respond with only the single word, nothing else.\n\n` +
              `Title: ${title}\nGenre: ${genre ?? "unknown"}\n` +
              `Lyrics excerpt: ${(lyricsSnippet ?? "").slice(0, 300)}`,
          },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text: string = data?.content?.[0]?.text?.trim();
    const allowed = [
      "Happy", "Sad", "Romantic", "Emotional", "Energetic", "Calm",
      "Melancholic", "Motivational", "Party", "Devotional", "Dark", "Chill",
    ];
    return allowed.includes(text) ? text : null;
  } catch {
    return null;
  }
}

async function findOrCreateArtist(
  supabase: ReturnType<typeof createClient>,
  name: string
): Promise<string> {
  const trimmed = name.trim();
  const { data: existing } = await supabase
    .from("artists")
    .select("id")
    .ilike("name", trimmed)
    .maybeSingle();
  if (existing) return existing.id as string;

  const baseSlug = slugify(trimmed) || "artist";
  let slug = baseSlug;
  for (let i = 1; i < 20; i++) {
    const { data: clash } = await supabase.from("artists").select("id").eq("slug", slug).maybeSingle();
    if (!clash) break;
    slug = `${baseSlug}-${i}`;
  }
  const { data: inserted, error } = await supabase
    .from("artists")
    .insert({ name: trimmed, slug })
    .select("id")
    .single();
  if (error) throw error;
  return inserted.id as string;
}

/** Reuse-first album lookup, correctly scoped by artist (fixes the old
 *  admin-helpers.ts bug where albums matched on title alone). */
async function findOrCreateAlbum(
  supabase: ReturnType<typeof createClient>,
  title: string,
  artistId: string,
  coverUrl: string | null,
  releaseYear: number | null
): Promise<string> {
  const trimmed = title.trim();
  const { data: existing } = await supabase
    .from("albums")
    .select("id, cover_url")
    .eq("artist_id", artistId)
    .ilike("title", trimmed)
    .maybeSingle();

  if (existing) {
    if (!existing.cover_url && coverUrl) {
      await supabase.from("albums").update({ cover_url: coverUrl }).eq("id", existing.id);
    }
    return existing.id as string;
  }

  const baseSlug = slugify(trimmed) || "album";
  let slug = baseSlug;
  for (let i = 1; i < 20; i++) {
    const { data: clash } = await supabase.from("albums").select("id").eq("slug", slug).maybeSingle();
    if (!clash) break;
    slug = `${baseSlug}-${i}`;
  }
  const { data: inserted, error } = await supabase
    .from("albums")
    .insert({
      title: trimmed,
      artist_id: artistId,
      slug,
      cover_url: coverUrl,
      release_year: releaseYear,
    })
    .select("id")
    .single();
  if (error) throw error;
  return inserted.id as string;
}

async function findOrCreateGenre(
  supabase: ReturnType<typeof createClient>,
  name: string | null
): Promise<string | null> {
  if (!name) return null;
  const trimmed = name.trim();
  if (!trimmed) return null;
  const { data: existing } = await supabase.from("genres").select("id").ilike("name", trimmed).maybeSingle();
  if (existing) return existing.id as string;
  const { data: inserted, error } = await supabase
    .from("genres")
    .insert({ name: trimmed, slug: slugify(trimmed) || "genre" })
    .select("id")
    .single();
  if (error) return null;
  return inserted.id as string;
}

async function findOrCreateLanguage(
  supabase: ReturnType<typeof createClient>,
  name: string | null
): Promise<string | null> {
  if (!name) return null;
  const { data: existing } = await supabase.from("languages").select("id").ilike("name", name).maybeSingle();
  if (existing) return existing.id as string;
  const code = name.slice(0, 2).toLowerCase();
  const { data: inserted, error } = await supabase
    .from("languages")
    .insert({ name, code })
    .select("id")
    .single();
  if (error) return null;
  return inserted.id as string;
}

async function findOrCreateMood(
  supabase: ReturnType<typeof createClient>,
  name: string | null
): Promise<string | null> {
  if (!name) return null;
  const { data: existing } = await supabase.from("moods").select("id").ilike("name", name).maybeSingle();
  if (existing) return existing.id as string;
  const { data: inserted, error } = await supabase
    .from("moods")
    .insert({ name, slug: slugify(name) || "mood" })
    .select("id")
    .single();
  if (error) return null;
  return inserted.id as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  let body: { url?: string };
  try {
    body = await req.json();
  } catch {
    return json({ status: "failed", url: "", error: "Invalid request body" }, 400);
  }

  const url = (body.url ?? "").trim();
  if (!url) {
    return json({ status: "failed", url, error: "Empty URL" }, 400);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return json({ status: "failed", url, error: "Not authenticated" }, 401);
  }

  // Every DB/storage call below runs as the calling admin, via their own JWT —
  // RLS enforces admin-only writes, no service-role key involved.
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) {
    return json({ status: "failed", url, error: "Not authenticated" }, 401);
  }

  const { data: isAdmin } = await supabase.rpc("has_role", {
    _user_id: userData.user.id,
    _role: "admin",
  });
  if (!isAdmin) {
    return json({ status: "failed", url, error: "Admin access required" }, 403);
  }

  try {
    // 1. Identify the song (title/artist guess) — no audio touched.
    const { query, sourceTitle } = await resolveQuery(url);
    if (!query.trim()) {
      return json({ status: "failed", url, error: "Could not identify song from URL", retryable: false });
    }

    // 2. Canonical metadata — try iTunes first, then Deezer (better regional/Indian coverage).
    let track: ItunesTrack | null;
    try {
      track = await searchItunes(query);
      if (!track) track = await searchDeezer(query);
    } catch {
      // iTunes errored outright — still worth trying Deezer before giving up.
      track = await searchDeezer(query).catch(() => null);
    }

    if (!track || !track.trackName || !track.artistName) {
      return json({
        status: "failed",
        url,
        title: sourceTitle,
        error: `Metadata not found (searched: "${query}")`,
        retryable: false,
      });
    }

    const title = track.trackName.trim();
    const artistName = track.artistName.trim();
    const albumTitle = (track.collectionName ?? artistName).trim();
    const releaseYear = track.releaseDate ? new Date(track.releaseDate).getFullYear() : null;
    const genreName = track.primaryGenreName ?? null;

    // 3. Duplicate check by source URL first, then by title+artist.
    const { data: bySource } = await supabase
      .from("songs")
      .select("id, title, artist_id, artists(name)")
      .eq("source_url", url)
      .maybeSingle();
    if (bySource) {
      return json({
        status: "exists",
        url,
        title: bySource.title as string,
        artist: (bySource as any).artists?.name,
        songId: bySource.id as string,
      });
    }

    const artistId = await findOrCreateArtist(supabase, artistName);

    const { data: byTitle } = await supabase
      .from("songs")
      .select("id, title")
      .eq("artist_id", artistId)
      .ilike("title", title)
      .maybeSingle();
    if (byTitle) {
      // Backfill source_url for future fast lookups, best-effort.
      await supabase.from("songs").update({ source_url: url }).eq("id", byTitle.id);
      return json({
        status: "exists",
        url,
        title: byTitle.title as string,
        artist: artistName,
        songId: byTitle.id as string,
      });
    }

    // 4. Cover art (optional — song still imports if unavailable).
    const coverUrl = track.artworkUrl100
      ? await uploadCoverFromUrl(supabase, track.artworkUrl100, "songs")
      : null;

    // 5. Album (reused across all songs from the same movie/album).
    const albumId = await findOrCreateAlbum(supabase, albumTitle, artistId, coverUrl, releaseYear);

    // 6. Lyrics (licensed source only — never scraped). Optional.
    const lyrics = await fetchLyrics(title, artistName);

    // 7. Language (from actual title/lyrics text, not country/artist). Optional.
    const language = detectLanguage(`${title} ${lyrics ?? ""}`);
    const languageId = await findOrCreateLanguage(supabase, language);

    // 8. Genre (from metadata). Optional.
    const genreId = await findOrCreateGenre(supabase, genreName);

    // 9. Mood (keyword heuristic, optional AI fallback). Optional.
    const mood = await classifyMood(genreName, title, lyrics);
    const moodId = await findOrCreateMood(supabase, mood);

    // 10. Insert as a draft — audio_path is null, published stays false
    //     until the admin attaches a licensed audio file.
    const { data: song, error: insertErr } = await supabase
      .from("songs")
      .insert({
        title,
        artist_id: artistId,
        album_id: albumId,
        genre_id: genreId,
        language_id: languageId,
        mood_id: moodId,
        lyrics,
        release_year: releaseYear,
        cover_url: coverUrl,
        audio_path: null,
        published: false,
        source_url: url,
        uploaded_by: userData.user.id,
      })
      .select("id")
      .single();

    if (insertErr) {
      return json({ status: "failed", url, title, artist: artistName, error: insertErr.message, retryable: false });
    }

    return json({
      status: "imported",
      url,
      title,
      artist: artistName,
      album: albumTitle,
      songId: song.id as string,
      fields: {
        cover: !!coverUrl,
        lyrics: !!lyrics,
        language: !!language,
        genre: !!genreName,
        mood: !!mood,
        releaseYear: releaseYear != null,
      },
    });
  } catch (err) {
    return json({
      status: "failed",
      url,
      error: err instanceof Error ? err.message : "Unknown error",
      retryable: true,
    });
  }
});


// // Supabase Edge Function: bulk-import-song
// //
// // Processes ONE song URL per invocation. The client (admin.songs.bulk.tsx)
// // calls this once per pasted link with a small concurrency pool, so all
// // rate-limiting / retry / progress logic for the *batch* lives client-side;
// // this function only has to do one song's worth of work reliably.
// //
// // AUDIO IS NEVER DOWNLOADED HERE. The pasted URL is only ever used to
// // *identify* the song (via oEmbed title lookup or as a raw search string)
// // The resulting song is inserted with audio_path = null and published =
// // false ("needs audio") — the admin attaches a licensed audio file
// // afterward from Admin → Songs. This avoids ever fetching or storing
// // copyrighted audio without rights.
// //
// // Required secrets (Supabase → Edge Functions → Secrets):
// //   SUPABASE_URL, SUPABASE_ANON_KEY   — auto-injected by the platform
// //   MUSIXMATCH_API_KEY  (optional)    — enables licensed lyrics lookup
// //   ANTHROPIC_API_KEY   (optional)    — enables AI-assisted mood fallback
// //
// // No service-role key is used. All database/storage writes run as the
// // calling admin's own JWT, so Postgres RLS is the real authorization
// // boundary — this function cannot do anything the admin couldn't already
// // do by hand.

// import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

// const corsHeaders = {
//   "Access-Control-Allow-Origin": "*",
//   "Access-Control-Allow-Headers":
//     "authorization, x-client-info, apikey, content-type",
// };

// type ImportResult = {
//   status: "imported" | "exists" | "failed";
//   retryable?: boolean;
//   url: string;
//   title?: string;
//   artist?: string;
//   album?: string;
//   songId?: string;
//   error?: string;
//   fields?: Record<string, boolean>;
// };

// function json(body: ImportResult, statusCode = 200) {
//   return new Response(JSON.stringify(body), {
//     status: statusCode,
//     headers: { ...corsHeaders, "Content-Type": "application/json" },
//   });
// }

// async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
//   let lastErr: unknown;
//   for (let i = 0; i < attempts; i++) {
//     try {
//       return await fn();
//     } catch (err) {
//       lastErr = err;
//       if (i < attempts - 1) await new Promise((r) => setTimeout(r, 400 * (i + 1)));
//     }
//   }
//   throw lastErr;
// }

// function slugify(s: string): string {
//   return s
//     .toLowerCase()
//     .trim()
//     .replace(/[^\w\s-]/g, "")
//     .replace(/\s+/g, "-")
//     .replace(/-+/g, "-")
//     .replace(/^-|-$/g, "");
// }

// /** Turn a pasted line into a search query, WITHOUT ever fetching audio/video content. */
// async function resolveQuery(raw: string): Promise<{ query: string; sourceTitle?: string }> {
//   let url: URL | null = null;
//   try {
//     url = new URL(raw);
//   } catch {
//     // Not a URL — treat as a raw "Artist - Title" style search string.
//     return { query: raw.trim() };
//   }

//   const host = url.hostname.replace(/^www\./, "");

//   // YouTube oEmbed: public, metadata-only (title/author), no video/audio fetched.
//   if (host === "youtube.com" || host === "youtu.be" || host === "m.youtube.com") {
//     try {
//       const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(raw)}&format=json`;
//       const res = await withRetry(() => fetch(oembedUrl));
//       if (res.ok) {
//         const data = await res.json();
//         const title: string = data.title ?? "";
//         const author: string = data.author_name ?? "";
//         const cleaned = title
//           .replace(/\(.*?(lyric|official|audio|video|full song|hd|4k).*?\)/gi, "")
//           .replace(/\[.*?\]/g, "")
//           .trim();
//         return { query: author ? `${author} ${cleaned}` : cleaned, sourceTitle: title };
//       }
//     } catch {
//       // fall through to path-based fallback below
//     }
//   }

//   // Spotify oEmbed: same idea — metadata only.
//   if (host === "open.spotify.com") {
//     try {
//       const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(raw)}`;
//       const res = await withRetry(() => fetch(oembedUrl));
//       if (res.ok) {
//         const data = await res.json();
//         if (data.title) return { query: data.title, sourceTitle: data.title };
//       }
//     } catch {
//       // fall through
//     }
//   }

//   // Generic fallback: use the last path segment as a rough query.
//   const lastSegment = decodeURIComponent(
//     url.pathname.split("/").filter(Boolean).pop() ?? ""
//   ).replace(/[-_]+/g, " ");
//   return { query: lastSegment || raw };
// }

// type ItunesTrack = {
//   trackName?: string;
//   artistName?: string;
//   collectionName?: string;
//   artworkUrl100?: string;
//   releaseDate?: string;
//   primaryGenreName?: string;
//   country?: string;
// };

// async function searchItunes(query: string): Promise<ItunesTrack | null> {
//   if (!query.trim()) return null;
//   const searchUrl = `https://itunes.apple.com/search?media=music&entity=song&limit=1&term=${encodeURIComponent(query)}`;
//   const res = await withRetry(() => fetch(searchUrl));
//   if (!res.ok) throw new Error(`iTunes lookup failed (${res.status})`);
//   const data = await res.json();
//   const track = data?.results?.[0];
//   return track ?? null;
// }

// /** Fetch external artwork bytes and store them in the existing `covers` bucket. */
// async function uploadCoverFromUrl(
//   supabase: ReturnType<typeof createClient>,
//   artworkUrl: string,
//   prefix: string
// ): Promise<string | null> {
//   try {
//     // Request a larger artwork size than the default thumbnail.
//     const hiRes = artworkUrl.replace(/\d+x\d+bb(\.\w+)$/, "600x600bb$1");
//     const res = await withRetry(() => fetch(hiRes));
//     if (!res.ok) return null;
//     const blob = await res.blob();
//     const contentType = res.headers.get("content-type") ?? "image/jpeg";
//     const ext = contentType.includes("png") ? "png" : "jpg";
//     const path = `${prefix}/${crypto.randomUUID()}.${ext}`;
//     const { error } = await supabase.storage
//       .from("covers")
//       .upload(path, blob, { contentType, upsert: false });
//     if (error) return null;
//     const { data: signed } = await supabase.storage
//       .from("covers")
//       .createSignedUrl(path, 60 * 60 * 24 * 365);
//     return signed?.signedUrl ?? null;
//   } catch {
//     return null;
//   }
// }

// /** Licensed lyrics lookup via Musixmatch. Returns whatever the API tier permits
//  *  (a free key legally returns only a short synced snippet, not full text —
//  *  a full-catalog commercial Musixmatch license is required for complete lyrics). */
// async function fetchLyrics(
//   title: string,
//   artist: string
// ): Promise<string | null> {
//   const key = Deno.env.get("MUSIXMATCH_API_KEY");
//   if (!key) return null;
//   try {
//     const url = `https://api.musixmatch.com/ws/1.1/matcher.lyrics.get?q_track=${encodeURIComponent(
//       title
//     )}&q_artist=${encodeURIComponent(artist)}&apikey=${key}`;
//     const res = await withRetry(() => fetch(url));
//     if (!res.ok) return null;
//     const data = await res.json();
//     const bodyText: string | undefined = data?.message?.body?.lyrics?.lyrics_body;
//     if (!bodyText) return null;
//     // Musixmatch appends a licensing disclaimer line on non-commercial keys — keep as-is,
//     // it documents that this is the licensed portion, not a scrape.
//     return bodyText.trim();
//   } catch {
//     return null;
//   }
// }

// const LANG_HINTS: Record<string, RegExp> = {
//   Hindi: /[\u0900-\u097F]/,
//   Telugu: /[\u0C00-\u0C7F]/,
//   Tamil: /[\u0B80-\u0BFF]/,
//   Malayalam: /[\u0D00-\u0D7F]/,
//   Kannada: /[\u0C80-\u0CFF]/,
//   Bengali: /[\u0980-\u09FF]/,
//   Punjabi: /[\u0A00-\u0A7F]/,
//   Arabic: /[\u0600-\u06FF]/,
//   Japanese: /[\u3040-\u30FF]/,
//   Korean: /[\uAC00-\uD7AF]/,
//   Chinese: /[\u4E00-\u9FFF]/,
// };

// /** Script-based language detection from title/lyrics text. Deliberately does
//  *  NOT infer language from country/artist — only from actual text content. */
// function detectLanguage(sampleText: string): string | null {
//   for (const [lang, re] of Object.entries(LANG_HINTS)) {
//     if (re.test(sampleText)) return lang;
//   }
//   if (/^[\x00-\x7F\s.,!?'"()-]+$/.test(sampleText) && sampleText.trim().length > 0) {
//     return "English";
//   }
//   return null;
// }

// const MOOD_KEYWORDS: Record<string, string[]> = {
//   Devotional: ["devotional", "bhajan", "spiritual"],
//   Romantic: ["romance", "romantic", "love"],
//   Party: ["dance", "party", "club"],
//   Energetic: ["hip-hop", "hip hop", "rock", "electronic", "edm"],
//   Calm: ["ambient", "acoustic", "chill", "lo-fi", "lofi"],
//   Classical: ["classical"],
//   Sad: ["sad", "melanchol", "heartbreak"],
// };

// /** Best-effort mood from genre keywords; falls back to an optional AI
//  *  classification over title/genre/lyrics-snippet text only (no audio). */
// async function classifyMood(
//   genre: string | null,
//   title: string,
//   lyricsSnippet: string | null
// ): Promise<string | null> {
//   const haystack = `${genre ?? ""} ${title}`.toLowerCase();
//   for (const [mood, keywords] of Object.entries(MOOD_KEYWORDS)) {
//     if (keywords.some((k) => haystack.includes(k))) return mood;
//   }

//   const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
//   if (!anthropicKey) return null;

//   try {
//     const res = await fetch("https://api.anthropic.com/v1/messages", {
//       method: "POST",
//       headers: {
//         "content-type": "application/json",
//         "x-api-key": anthropicKey,
//         "anthropic-version": "2023-06-01",
//       },
//       body: JSON.stringify({
//         model: "claude-sonnet-4-6",
//         max_tokens: 20,
//         messages: [
//           {
//             role: "user",
//             content:
//               `Pick exactly one mood word for this song, from this list only: ` +
//               `Happy, Sad, Romantic, Emotional, Energetic, Calm, Melancholic, Motivational, Party, Devotional, Dark, Chill. ` +
//               `Respond with only the single word, nothing else.\n\n` +
//               `Title: ${title}\nGenre: ${genre ?? "unknown"}\n` +
//               `Lyrics excerpt: ${(lyricsSnippet ?? "").slice(0, 300)}`,
//           },
//         ],
//       }),
//     });
//     if (!res.ok) return null;
//     const data = await res.json();
//     const text: string = data?.content?.[0]?.text?.trim();
//     const allowed = [
//       "Happy", "Sad", "Romantic", "Emotional", "Energetic", "Calm",
//       "Melancholic", "Motivational", "Party", "Devotional", "Dark", "Chill",
//     ];
//     return allowed.includes(text) ? text : null;
//   } catch {
//     return null;
//   }
// }

// async function findOrCreateArtist(
//   supabase: ReturnType<typeof createClient>,
//   name: string
// ): Promise<string> {
//   const trimmed = name.trim();
//   const { data: existing } = await supabase
//     .from("artists")
//     .select("id")
//     .ilike("name", trimmed)
//     .maybeSingle();
//   if (existing) return existing.id as string;

//   const baseSlug = slugify(trimmed) || "artist";
//   let slug = baseSlug;
//   for (let i = 1; i < 20; i++) {
//     const { data: clash } = await supabase.from("artists").select("id").eq("slug", slug).maybeSingle();
//     if (!clash) break;
//     slug = `${baseSlug}-${i}`;
//   }
//   const { data: inserted, error } = await supabase
//     .from("artists")
//     .insert({ name: trimmed, slug })
//     .select("id")
//     .single();
//   if (error) throw error;
//   return inserted.id as string;
// }

// /** Reuse-first album lookup, correctly scoped by artist (fixes the old
//  *  admin-helpers.ts bug where albums matched on title alone). */
// async function findOrCreateAlbum(
//   supabase: ReturnType<typeof createClient>,
//   title: string,
//   artistId: string,
//   coverUrl: string | null,
//   releaseYear: number | null
// ): Promise<string> {
//   const trimmed = title.trim();
//   const { data: existing } = await supabase
//     .from("albums")
//     .select("id, cover_url")
//     .eq("artist_id", artistId)
//     .ilike("title", trimmed)
//     .maybeSingle();

//   if (existing) {
//     if (!existing.cover_url && coverUrl) {
//       await supabase.from("albums").update({ cover_url: coverUrl }).eq("id", existing.id);
//     }
//     return existing.id as string;
//   }

//   const baseSlug = slugify(trimmed) || "album";
//   let slug = baseSlug;
//   for (let i = 1; i < 20; i++) {
//     const { data: clash } = await supabase.from("albums").select("id").eq("slug", slug).maybeSingle();
//     if (!clash) break;
//     slug = `${baseSlug}-${i}`;
//   }
//   const { data: inserted, error } = await supabase
//     .from("albums")
//     .insert({
//       title: trimmed,
//       artist_id: artistId,
//       slug,
//       cover_url: coverUrl,
//       release_year: releaseYear,
//     })
//     .select("id")
//     .single();
//   if (error) throw error;
//   return inserted.id as string;
// }

// async function findOrCreateGenre(
//   supabase: ReturnType<typeof createClient>,
//   name: string | null
// ): Promise<string | null> {
//   if (!name) return null;
//   const trimmed = name.trim();
//   if (!trimmed) return null;
//   const { data: existing } = await supabase.from("genres").select("id").ilike("name", trimmed).maybeSingle();
//   if (existing) return existing.id as string;
//   const { data: inserted, error } = await supabase
//     .from("genres")
//     .insert({ name: trimmed, slug: slugify(trimmed) || "genre" })
//     .select("id")
//     .single();
//   if (error) return null;
//   return inserted.id as string;
// }

// async function findOrCreateLanguage(
//   supabase: ReturnType<typeof createClient>,
//   name: string | null
// ): Promise<string | null> {
//   if (!name) return null;
//   const { data: existing } = await supabase.from("languages").select("id").ilike("name", name).maybeSingle();
//   if (existing) return existing.id as string;
//   const code = name.slice(0, 2).toLowerCase();
//   const { data: inserted, error } = await supabase
//     .from("languages")
//     .insert({ name, code })
//     .select("id")
//     .single();
//   if (error) return null;
//   return inserted.id as string;
// }

// async function findOrCreateMood(
//   supabase: ReturnType<typeof createClient>,
//   name: string | null
// ): Promise<string | null> {
//   if (!name) return null;
//   const { data: existing } = await supabase.from("moods").select("id").ilike("name", name).maybeSingle();
//   if (existing) return existing.id as string;
//   const { data: inserted, error } = await supabase
//     .from("moods")
//     .insert({ name, slug: slugify(name) || "mood" })
//     .select("id")
//     .single();
//   if (error) return null;
//   return inserted.id as string;
// }

// Deno.serve(async (req) => {
//   if (req.method === "OPTIONS") {
//     return new Response(null, { headers: corsHeaders });
//   }

//   let body: { url?: string };
//   try {
//     body = await req.json();
//   } catch {
//     return json({ status: "failed", url: "", error: "Invalid request body" }, 400);
//   }

//   const url = (body.url ?? "").trim();
//   if (!url) {
//     return json({ status: "failed", url, error: "Empty URL" }, 400);
//   }

//   const authHeader = req.headers.get("Authorization");
//   if (!authHeader) {
//     return json({ status: "failed", url, error: "Not authenticated" }, 401);
//   }

//   // Every DB/storage call below runs as the calling admin, via their own JWT —
//   // RLS enforces admin-only writes, no service-role key involved.
//   const supabase = createClient(
//     Deno.env.get("SUPABASE_URL")!,
//     Deno.env.get("SUPABASE_ANON_KEY")!,
//     { global: { headers: { Authorization: authHeader } } }
//   );

//   const { data: userData, error: userErr } = await supabase.auth.getUser();
//   if (userErr || !userData?.user) {
//     return json({ status: "failed", url, error: "Not authenticated" }, 401);
//   }

//   const { data: isAdmin } = await supabase.rpc("has_role", {
//     _user_id: userData.user.id,
//     _role: "admin",
//   });
//   if (!isAdmin) {
//     return json({ status: "failed", url, error: "Admin access required" }, 403);
//   }

//   try {
//     // 1. Identify the song (title/artist guess) — no audio touched.
//     const { query, sourceTitle } = await resolveQuery(url);
//     if (!query.trim()) {
//       return json({ status: "failed", url, error: "Could not identify song from URL", retryable: false });
//     }

//     // 2. Canonical metadata from a public music metadata API.
//     let track: ItunesTrack | null;
//     try {
//       track = await searchItunes(query);
//     } catch {
//       return json({
//         status: "failed", url, error: "Metadata service unavailable — try again", retryable: true,
//       });
//     }

//     if (!track || !track.trackName || !track.artistName) {
//       return json({
//         status: "failed",
//         url,
//         title: sourceTitle,
//         error: "Metadata not found",
//         retryable: false,
//       });
//     }

//     const title = track.trackName.trim();
//     const artistName = track.artistName.trim();
//     const albumTitle = (track.collectionName ?? artistName).trim();
//     const releaseYear = track.releaseDate ? new Date(track.releaseDate).getFullYear() : null;
//     const genreName = track.primaryGenreName ?? null;

//     // 3. Duplicate check by source URL first, then by title+artist.
//     const { data: bySource } = await supabase
//       .from("songs")
//       .select("id, title, artist_id, artists(name)")
//       .eq("source_url", url)
//       .maybeSingle();
//     if (bySource) {
//       return json({
//         status: "exists",
//         url,
//         title: bySource.title as string,
//         artist: (bySource as any).artists?.name,
//         songId: bySource.id as string,
//       });
//     }

//     const artistId = await findOrCreateArtist(supabase, artistName);

//     const { data: byTitle } = await supabase
//       .from("songs")
//       .select("id, title")
//       .eq("artist_id", artistId)
//       .ilike("title", title)
//       .maybeSingle();
//     if (byTitle) {
//       // Backfill source_url for future fast lookups, best-effort.
//       await supabase.from("songs").update({ source_url: url }).eq("id", byTitle.id);
//       return json({
//         status: "exists",
//         url,
//         title: byTitle.title as string,
//         artist: artistName,
//         songId: byTitle.id as string,
//       });
//     }

//     // 4. Cover art (optional — song still imports if unavailable).
//     const coverUrl = track.artworkUrl100
//       ? await uploadCoverFromUrl(supabase, track.artworkUrl100, "songs")
//       : null;

//     // 5. Album (reused across all songs from the same movie/album).
//     const albumId = await findOrCreateAlbum(supabase, albumTitle, artistId, coverUrl, releaseYear);

//     // 6. Lyrics (licensed source only — never scraped). Optional.
//     const lyrics = await fetchLyrics(title, artistName);

//     // 7. Language (from actual title/lyrics text, not country/artist). Optional.
//     const language = detectLanguage(`${title} ${lyrics ?? ""}`);
//     const languageId = await findOrCreateLanguage(supabase, language);

//     // 8. Genre (from metadata). Optional.
//     const genreId = await findOrCreateGenre(supabase, genreName);

//     // 9. Mood (keyword heuristic, optional AI fallback). Optional.
//     const mood = await classifyMood(genreName, title, lyrics);
//     const moodId = await findOrCreateMood(supabase, mood);

//     // 10. Insert as a draft — audio_path is null, published stays false
//     //     until the admin attaches a licensed audio file.
//     const { data: song, error: insertErr } = await supabase
//       .from("songs")
//       .insert({
//         title,
//         artist_id: artistId,
//         album_id: albumId,
//         genre_id: genreId,
//         language_id: languageId,
//         mood_id: moodId,
//         lyrics,
//         release_year: releaseYear,
//         cover_url: coverUrl,
//         audio_path: null,
//         published: false,
//         source_url: url,
//         uploaded_by: userData.user.id,
//       })
//       .select("id")
//       .single();

//     if (insertErr) {
//       return json({ status: "failed", url, title, artist: artistName, error: insertErr.message, retryable: false });
//     }

//     return json({
//       status: "imported",
//       url,
//       title,
//       artist: artistName,
//       album: albumTitle,
//       songId: song.id as string,
//       fields: {
//         cover: !!coverUrl,
//         lyrics: !!lyrics,
//         language: !!language,
//         genre: !!genreName,
//         mood: !!mood,
//         releaseYear: releaseYear != null,
//       },
//     });
//   } catch (err) {
//     return json({
//       status: "failed",
//       url,
//       error: err instanceof Error ? err.message : "Unknown error",
//       retryable: true,
//     });
//   }
// });
