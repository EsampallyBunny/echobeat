import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { usePlayer } from "@/lib/player-store";
import {
  coverStyle,
  fetchPlaylistTracks,
  fetchSongsByAlbum,
  fetchSongsByArtist,
  type AlbumItem,
  type ArtistItem,
  type PlaylistItem,
} from "@/lib/catalog";

export function CardGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4">
      {children}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
      {message}
    </div>
  );
}

// function CardShell({
//   to, params, style, title, subtitle, rounded, onPlay,
// }: {
//   to: string; params?: Record<string, string>; style: React.CSSProperties; title: string; subtitle: string;
//   rounded?: boolean; onPlay?: () => void;
// }) {
function CardShell({
  to,
  params,
  style,
  title,
  subtitle,
  rounded,
  onPlay,
  compact = false,
}: {
  to: string;
  params?: Record<string, string>;
  style: React.CSSProperties;
  title: string;
  subtitle: string;
  rounded?: boolean;
  onPlay?: () => void;
  compact?: boolean;
}) {

  // return (
  //   <Link
  //     to={to}
  //     params={params}
  //     className="group relative p-2.5 md:p-4 rounded-xl bg-surface hover:bg-surface-elevated transition-colors animate-fade-up"
  //   >
  //     <div className="relative mb-2 md:mb-3">
  //       <div
  //         className={`aspect-square w-full shadow-lg bg-cover bg-center ${rounded ? "rounded-full" : "rounded-md"}`}
  //         style={style}
  //       />
  //       {onPlay && (
  //         <button
  //           onClick={e => { e.preventDefault(); onPlay(); }}
  //           className="absolute bottom-2 right-2 size-10 md:size-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xl opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all hover:scale-105"
  //           aria-label="Play"
  //         >
  //           <Play className="size-5 fill-current ml-0.5" />
  //         </button>
  //       )}
  //     </div>
  //     <div className="font-semibold truncate text-sm md:text-base">{title}</div>
  //     <div className="text-[11px] md:text-xs text-muted-foreground line-clamp-2 mt-0.5 md:mt-1">{subtitle}</div>
  //   </Link>
  // );
return (
  <Link
    to={to}
    params={params}
    className={`group relative ${
      compact
        ? "p-1.5 md:p-4"
        : "p-2.5 md:p-4"
    } rounded-xl bg-surface hover:bg-surface-elevated transition-colors animate-fade-up`}
  >
    <div className={`relative ${compact ? "mb-1" : "mb-2 md:mb-3"}`}>
      <div
        className={`aspect-square w-full shadow-lg bg-cover bg-center ${
          rounded ? "rounded-full" : "rounded-md"
        }`}
        style={style}
      />

      {onPlay && (
        <button
          onClick={(e) => {
            e.preventDefault();
            onPlay();
          }}
          className={`absolute bottom-2 right-2 ${
            compact
              ? "size-8 md:size-11"
              : "size-10 md:size-11"
          } rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xl opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all`}
        >
          <Play className={compact ? "size-4" : "size-5"} />
        </button>
      )}
    </div>

    <div
      className={`font-semibold truncate ${
        compact
          ? "text-xs md:text-base"
          : "text-sm md:text-base"
      }`}
    >
      {title}
    </div>

    <div
      className={`text-muted-foreground ${
        compact
          ? "text-[10px]"
          : "text-[11px] md:text-xs"
      } line-clamp-2 mt-0.5`}
    >
      {subtitle}
    </div>
  </Link>
);

}

export function PlaylistCard({ p }: { p: PlaylistItem }) {
  const playList = usePlayer(s => s.playList);
  return (
    <CardShell
      to="/playlist/$id"
      params={{ id: p.id }}
      style={coverStyle(p)}
      title={p.name}
      subtitle={p.description || "Playlist"}
      onPlay={async () => {
        const ts = await fetchPlaylistTracks(p.id);
        playList(ts);
      }}
    />
  );
}

export function AlbumCard({ a }: { a: AlbumItem }) {
  const playList = usePlayer(s => s.playList);
  return (
    <CardShell
      to="/album/$id"
      params={{ id: a.id }}
      style={coverStyle(a)}
      title={a.name}
      subtitle={[a.year, a.artist].filter(Boolean).join(" • ")}
      onPlay={async () => {
        const ts = await fetchSongsByAlbum(a.id);
        playList(ts);
      }}
    />
  );
}

// export function ArtistCard({ a }: { a: ArtistItem }) {
//   const playList = usePlayer(s => s.playList);
//   return (
    // <CardShell
    //   to="/artist/$id"
    //   params={{ id: a.id }}
    //   style={coverStyle(a)}
    //   title={a.name}
    //   subtitle="Artist"
    //   rounded
    //   onPlay={async () => {
    //     const ts = await fetchSongsByArtist(a.id);
    //     playList(ts);
    //   }}
    // />
//       <CardShell
//   compact
//   to="/artist/$id"
//   params={{ id: a.id }}
//   style={coverStyle(a)}
//   title={a.name}
//   subtitle="Artist"
//   rounded
//   onPlay={async () => {
//     const ts = await fetchSongsByArtist(a.id);
//     playList(ts);
//   }}
// />

//   );
// }
export function ArtistCard({
  a,
  compact = false,
}: {
  a: ArtistItem;
  compact?: boolean;
}) {
  const playList = usePlayer((s) => s.playList);

  return (
    <CardShell
      compact={compact}
      to="/artist/$id"
      params={{ id: a.id }}
      style={coverStyle(a)}
      title={a.name}
      subtitle="Artist"
      rounded
      onPlay={async () => {
        const ts = await fetchSongsByArtist(a.id);
        playList(ts);
      }}
    />
  );
}



// export function SectionHeader({ title, more }: { title: string; more?: boolean }) {
//   return (
//     <div className="flex items-end justify-between mb-3 md:mb-4">
//       <h2 className="text-lg md:text-2xl font-bold font-display tracking-tight">{title}</h2>
//       {more && <button className="text-[10px] md:text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground">Show all</button>}
//     </div>
//   );
// }
export function SectionHeader({
  title,
  more,
  to,
}: {
  title: string;
  more?: boolean;
  to?: string;
}) {
  return (
    <div className="flex items-end justify-between mb-3 md:mb-4">
      <h2 className="text-lg md:text-2xl font-bold font-display tracking-tight">
        {title}
      </h2>

      {more && to && (
        <Link
          to={to}
          className="text-[10px] md:text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          Show all
        </Link>
      )}
    </div>
  );
}
