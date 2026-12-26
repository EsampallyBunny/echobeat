import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Track = {
  id: string;
  title: string;
  artist: string;
  artistId: string | null;
  album: string;
  albumId: string | null;
  duration: number;
  cover: string; // gradient fallback
  cover_url?: string | null;
  audio_path?: string | null;
  lyrics?: string | null;
};

export type AlbumItem = {
  id: string;
  name: string;
  artist: string;
  artistId: string | null;
  year: number | null;
  cover: string;
  cover_url?: string | null;
};

export type ArtistItem = {
  id: string;
  name: string;
  cover: string;
  cover_url?: string | null;
  bio?: string | null;
};

export type PlaylistItem = {
  id: string;
  name: string;
  description: string;
  owner: string;
  cover: string;
  cover_url?: string | null;
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export const fmtTime = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
};

const PALETTE: [string, string][] = [
  ["#10b981", "#064e3b"],
  ["#0ea5e9", "#1e3a8a"],
  ["#a855f7", "#581c87"],
  ["#ef4444", "#450a0a"],
  ["#f59e0b", "#78350f"],
  ["#ec4899", "#831843"],
  ["#22d3ee", "#155e75"],
  ["#84cc16", "#365314"],
];

/** Deterministic gradient so every entity has a stable, pretty placeholder. */
export function gradientFor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const [a, b] = PALETTE[h % PALETTE.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

export function isImageUrl(cover?: string | null): boolean {
  if (!cover) return false;
  return /^https?:\/\//i.test(cover) || cover.startsWith("data:image") || cover.startsWith("/");
}

/** Inline style for any cover: image when we have a URL, gradient otherwise. */
export function coverStyle(item: { cover?: string; cover_url?: string | null }): React.CSSProperties {
  const src = item.cover_url ?? item.cover;
  if (isImageUrl(src)) {
    return { backgroundImage: `url(${src})`, backgroundSize: "cover", backgroundPosition: "center" };
  }
  return { background: src ?? gradientFor("x") };
}

// Typed as plain string so supabase-js doesn't parse the literal (keeps typecheck fast).
const sel = (s: string): string => s;

const SONG_SELECT =
  "id,title,duration,cover_url,audio_path,lyrics,release_year,play_count,featured,trending,created_at,artist_id,album_id,artists(name),albums(title)";


type SongRow = {
  id: string;
  title: string;
  duration: number | null;
  cover_url: string | null;
  audio_path: string | null;
  lyrics: string | null;
  release_year: number | null;
  play_count: number | null;
  featured: boolean | null;
  trending: boolean | null;
  created_at: string;
  artist_id: string | null;
  album_id: string | null;
  artists: { name: string } | null;
  albums: { title: string } | null;
};

export function mapSong(r: SongRow): Track {
  return {
    id: r.id,
    title: r.title,
    artist: r.artists?.name ?? "Unknown artist",
    artistId: r.artist_id,
    album: r.albums?.title ?? "Single",
    albumId: r.album_id,
    duration: r.duration ?? 0,
    cover: gradientFor(r.id),
    cover_url: r.cover_url,
    audio_path: r.audio_path,
    lyrics: r.lyrics,
  };
}

/* ------------------------------------------------------------------ */
/* Fetchers                                                            */
/* ------------------------------------------------------------------ */

export async function fetchSongs(limit = 100): Promise<Track[]> {
  const { data, error } = await supabase
    .from("songs")
    .select(sel(SONG_SELECT))
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<SongRow[]>();
  if (error) throw error;
  return (data ?? []).map(mapSong);
}

export async function fetchTrending(limit = 12): Promise<Track[]> {
  const { data, error } = await supabase
    .from("songs")
    .select(sel(SONG_SELECT))
    .eq("published", true)
    .order("play_count", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<SongRow[]>();
  if (error) throw error;
  return (data ?? []).map(mapSong);
}

export async function fetchFeaturedSongs(limit = 12): Promise<Track[]> {
  const { data, error } = await supabase
    .from("songs")
    .select(sel(SONG_SELECT))
    .eq("published", true)
    .eq("featured", true)
    .limit(limit)
    .returns<SongRow[]>();
  if (error) throw error;
  return (data ?? []).map(mapSong);
}

export async function fetchSongsByAlbum(albumId: string): Promise<Track[]> {
  const { data, error } = await supabase
    .from("songs")
    .select(sel(SONG_SELECT))
    .eq("published", true)
    .eq("album_id", albumId)
    .order("created_at", { ascending: true })
    .returns<SongRow[]>();
  if (error) throw error;
  return (data ?? []).map(mapSong);
}

export async function fetchSongsByArtist(artistId: string): Promise<Track[]> {
  const { data, error } = await supabase
    .from("songs")
    .select(sel(SONG_SELECT))
    .eq("published", true)
    .eq("artist_id", artistId)
    .order("play_count", { ascending: false })
    .returns<SongRow[]>();
  if (error) throw error;
  return (data ?? []).map(mapSong);
}

export async function fetchSongsByIds(ids: string[]): Promise<Track[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from("songs")
    .select(sel(SONG_SELECT))
    .in("id", ids)
    .returns<SongRow[]>();
  if (error) throw error;
  const map = new Map((data ?? []).map(r => [r.id, mapSong(r)]));
  return ids.map(id => map.get(id)).filter(Boolean) as Track[];
}

type AlbumRow = {
  id: string;
  title: string;
  release_year: number | null;
  cover_url: string | null;
  featured: boolean | null;
  artist_id: string;
  created_at: string;
  artists: { name: string } | null;
};

const ALBUM_SELECT = "id,title,release_year,cover_url,featured,artist_id,created_at,artists(name)";

function mapAlbum(r: AlbumRow): AlbumItem {
  return {
    id: r.id,
    name: r.title,
    artist: r.artists?.name ?? "Unknown artist",
    artistId: r.artist_id,
    year: r.release_year,
    cover: gradientFor(r.id),
    cover_url: r.cover_url,
  };
}

export async function fetchAlbums(limit = 60): Promise<AlbumItem[]> {
  const { data, error } = await supabase
    .from("albums")
    .select(sel(ALBUM_SELECT))
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<AlbumRow[]>();
  if (error) throw error;
  return (data ?? []).map(mapAlbum);
}

export async function fetchAlbum(id: string): Promise<AlbumItem | null> {
  const { data, error } = await supabase
    .from("albums")
    .select(sel(ALBUM_SELECT))
    .eq("id", id)
    .maybeSingle<AlbumRow>();
  if (error) throw error;
  return data ? mapAlbum(data) : null;
}

export async function fetchAlbumsByArtist(artistId: string): Promise<AlbumItem[]> {
  const { data, error } = await supabase
    .from("albums")
    .select(sel(ALBUM_SELECT))
    .eq("artist_id", artistId)
    .returns<AlbumRow[]>();
  if (error) throw error;
  return (data ?? []).map(mapAlbum);
}

type ArtistRow = {
  id: string;
  name: string;
  image_url: string | null;
  biography: string | null;
  created_at: string;
};

const ARTIST_SELECT = "id,name,image_url,biography,created_at";

function mapArtist(r: ArtistRow): ArtistItem {
  return {
    id: r.id,
    name: r.name,
    cover: gradientFor(r.id),
    cover_url: r.image_url,
    bio: r.biography,
  };
}

export async function fetchArtists(limit = 60): Promise<ArtistItem[]> {
  const { data, error } = await supabase
    .from("artists")
    .select(sel(ARTIST_SELECT))
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<ArtistRow[]>();
  if (error) throw error;
  return (data ?? []).map(mapArtist);
}

export async function fetchArtist(id: string): Promise<ArtistItem | null> {
  const { data, error } = await supabase
    .from("artists")
    .select(sel(ARTIST_SELECT))
    .eq("id", id)
    .maybeSingle<ArtistRow>();
  if (error) throw error;
  return data ? mapArtist(data) : null;
}

type PlaylistRow = {
  id: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  owner_id: string;
  is_public: boolean;
  featured: boolean;
  created_at: string;
};

const PLAYLIST_SELECT = "id,title,description,cover_url,owner_id,is_public,featured,created_at";

function mapPlaylist(r: PlaylistRow, ownerLabel = "EchoBeat"): PlaylistItem {
  return {
    id: r.id,
    name: r.title,
    description: r.description ?? "",
    owner: ownerLabel,
    cover: gradientFor(r.id),
    cover_url: r.cover_url,
  };
}

export async function fetchPlaylists(limit = 60): Promise<PlaylistItem[]> {
  const { data, error } = await supabase
    .from("playlists")
    .select(sel(PLAYLIST_SELECT))
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<PlaylistRow[]>();
  if (error) throw error;
  return (data ?? []).map(r => mapPlaylist(r));
}

export async function fetchPlaylist(id: string): Promise<PlaylistItem | null> {
  const { data, error } = await supabase
    .from("playlists")
    .select(sel(PLAYLIST_SELECT))
    .eq("id", id)
    .maybeSingle<PlaylistRow>();
  if (error) throw error;
  return data ? mapPlaylist(data) : null;
}

export async function fetchPlaylistTracks(playlistId: string): Promise<Track[]> {
  const { data, error } = await supabase
    .from("playlist_songs")
    .select("song_id, position")
    .eq("playlist_id", playlistId)
    .order("position", { ascending: true });
  if (error) throw error;
  return fetchSongsByIds((data ?? []).map(r => r.song_id));
}

export async function fetchLikedTracks(userId: string): Promise<Track[]> {
  const { data, error } = await supabase
    .from("favorites")
    .select("song_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return fetchSongsByIds((data ?? []).map(r => r.song_id));
}

export async function fetchRecentTracks(userId: string, limit = 12): Promise<Track[]> {
  const { data, error } = await supabase
    .from("history")
    .select("song_id, played_at")
    .eq("user_id", userId)
    .order("played_at", { ascending: false })
    .limit(60);
  if (error) throw error;
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const r of data ?? []) {
    if (!seen.has(r.song_id)) { seen.add(r.song_id); ids.push(r.song_id); }
    if (ids.length >= limit) break;
  }
  return fetchSongsByIds(ids);
}

export async function searchCatalog(q: string) {
  const term = `%${q}%`;
  const [songsRes, albumsRes, artistsRes, playlistsRes] = await Promise.all([
    supabase.from("songs").select(sel(SONG_SELECT)).eq("published", true).ilike("title", term).limit(30).returns<SongRow[]>(),
    supabase.from("albums").select(sel(ALBUM_SELECT)).ilike("title", term).limit(18).returns<AlbumRow[]>(),
    supabase.from("artists").select(sel(ARTIST_SELECT)).ilike("name", term).limit(18).returns<ArtistRow[]>(),
    supabase.from("playlists").select(sel(PLAYLIST_SELECT)).ilike("title", term).limit(18).returns<PlaylistRow[]>(),
  ]);

  const artists = (artistsRes.data ?? []).map(mapArtist);
  let songs = (songsRes.data ?? []).map(mapSong);

  // Also include songs by any matching artist (so "ed sheeran" finds his songs).
  if (artists.length) {
    const byArtist = await supabase
      .from("songs")
      .select(sel(SONG_SELECT))
      .eq("published", true)
      .in("artist_id", artists.map(a => a.id))
      .limit(30)
      .returns<SongRow[]>();
    const existing = new Set(songs.map(s => s.id));
    songs = songs.concat((byArtist.data ?? []).map(mapSong).filter(s => !existing.has(s.id)));
  }

  return {
    tracks: songs,
    albums: (albumsRes.data ?? []).map(mapAlbum),
    artists,
    playlists: (playlistsRes.data ?? []).map(r => mapPlaylist(r)),
  };
}

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

const staleTime = 30_000;

export const useSongs = (limit?: number) =>
  useQuery({ queryKey: ["songs", limit ?? 100], queryFn: () => fetchSongs(limit), staleTime });

export const useTrendingSongs = (limit?: number) =>
  useQuery({ queryKey: ["songs", "trending", limit ?? 12], queryFn: () => fetchTrending(limit), staleTime });

export const useFeaturedSongs = (limit?: number) =>
  useQuery({ queryKey: ["songs", "featured", limit ?? 12], queryFn: () => fetchFeaturedSongs(limit), staleTime });

export const useAlbums = (limit?: number) =>
  useQuery({ queryKey: ["albums", limit ?? 60], queryFn: () => fetchAlbums(limit), staleTime });

export const useArtists = (limit?: number) =>
  useQuery({ queryKey: ["artists", limit ?? 60], queryFn: () => fetchArtists(limit), staleTime });

export const usePlaylists = (limit?: number) =>
  useQuery({ queryKey: ["playlists", limit ?? 60], queryFn: () => fetchPlaylists(limit), staleTime });

export const useLikedTracks = (userId?: string | null) =>
  useQuery({
    queryKey: ["liked", userId],
    queryFn: () => fetchLikedTracks(userId as string),
    enabled: !!userId,
    staleTime: 5_000,
  });

export const useRecentTracks = (userId?: string | null, limit?: number) =>
  useQuery({
    queryKey: ["recent", userId, limit ?? 12],
    queryFn: () => fetchRecentTracks(userId as string, limit),
    enabled: !!userId,
    staleTime: 5_000,
  });
