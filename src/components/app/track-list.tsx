import { Play, Pause, Heart, MoreHorizontal, Clock } from "lucide-react";
import { usePlayer } from "@/lib/player-store";
import { fmtTime, coverStyle, type Track } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export function TrackList({ tracks, showAlbum = true }: { tracks: Track[]; showAlbum?: boolean }) {
  const p = usePlayer();
  if (!tracks.length) {
    return <div className="px-6 pb-6 text-sm text-muted-foreground">No songs yet.</div>;
  }
  return (
    <div className="px-6 pb-6">
      <div className={cn(
        "grid items-center gap-4 px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground border-b border-border mb-2",
       showAlbum ? "grid-cols-[16px_1fr_60px] md:grid-cols-[16px_1fr_1fr_60px]": "grid-cols-[16px_1fr_60px]"
      )}>
        <span>#</span>
        <span>Title</span>
        {showAlbum && <span className="hidden md:block">Album</span>}
        <span className="justify-self-end"><Clock className="size-4" /></span>
      </div>
      {tracks.map((t, i) => {
        const isCurrent = p.current?.id === t.id;
        const liked = p.isLiked(t.id);
        return (
          // <div
          //   key={t.id}
          //   className={cn(
          //     "group grid items-center gap-4 px-4 py-2 rounded-md hover:bg-surface-elevated/60 transition-colors",
          //     showAlbum ? "grid-cols-[16px_1fr_1fr_60px]" : "grid-cols-[16px_1fr_60px]"
          //   )}>

          <div
  key={t.id}
  onClick={(e) => {
    const target = e.target as HTMLElement;

    if (
      target.closest("button") ||
      target.closest("svg")
    ) {
      return;
    }

    isCurrent ? p.toggle() : p.playList(tracks, i);
  }}
  // className={cn(
  //   "group grid items-center gap-4 px-4 py-2 rounded-md hover:bg-surface-elevated/60 transition-colors cursor-pointer ",)}>
 className={cn(
  "group grid items-center gap-4 px-4 py-2 rounded-md hover:bg-surface-elevated/60 transition-colors cursor-pointer",
  showAlbum ? "grid-cols-[16px_1fr_60px] md:grid-cols-[16px_1fr_1fr_60px]" : "grid-cols-[16px_1fr_60px]"
)}>
            <button
              onClick={() => isCurrent ? p.toggle() : p.playList(tracks, i)}
              className="text-sm text-muted-foreground group-hover:text-transparent relative w-4 h-4"
              aria-label="Play"
            >
              <span className={cn("absolute inset-0 flex items-center", isCurrent && p.isPlaying ? "text-primary" : "")}>
                {isCurrent && p.isPlaying ? (
                  <span className="flex items-end gap-0.5 h-3 mx-auto">
                    <span className="w-0.5 bg-primary eq-bar" style={{ animationDelay: "0s" }} />
                    <span className="w-0.5 bg-primary eq-bar" style={{ animationDelay: "0.2s" }} />
                    <span className="w-0.5 bg-primary eq-bar" style={{ animationDelay: "0.4s" }} />
                  </span>
                ) : i + 1}
              </span>
              <span className="absolute inset-0 hidden group-hover:flex items-center justify-center text-foreground">
                {isCurrent && p.isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
              </span>
            </button>
            <div className="flex items-center gap-3 min-w-0">

              {/* <div className="size-10 rounded shrink-0 bg-cover bg-center" style={coverStyle(t)} /> */}
              {/* <div onClick={() => isCurrent ? p.toggle() : p.playList(tracks, i)}className="size-10 rounded shrink-0 bg-cover bg-center cursor-pointer"style={coverStyle(t)}/> */}
              <div
  className="size-10 rounded shrink-0 bg-cover bg-center"
  style={coverStyle(t)}
/>

              {/* <div className="min-w-0">
                <div className={cn("text-sm truncate", isCurrent ? "text-primary" : "text-foreground")}>{t.title}</div>
                <div className="text-xs text-muted-foreground truncate">{t.artist}</div>
              </div> */}
              <div
  className="min-w-0 "
  onClick={() => isCurrent ? p.toggle() : p.playList(tracks, i)}
>
  <div
    className={cn(
      "text-sm truncate",
      isCurrent ? "text-primary" : "text-foreground"
    )}
  >
    {t.title}
  </div>

  <div className="text-xs text-muted-foreground truncate">
    {t.artist}
  </div>
</div>

{/* <div
  className="text-xs text-muted-foreground truncate cursor-pointer"
  onClick={() => isCurrent ? p.toggle() : p.playList(tracks, i)}
>
  {t.artist}
</div> */}



            </div>
            {showAlbum && <div className="hidden md:block text-sm text-muted-foreground truncate">{t.album}</div>}
            <div className="flex items-center gap-3 justify-self-end">
              <button
                onClick={() => p.toggleLike(t.id)}
                className={cn("opacity-0 group-hover:opacity-100 transition-opacity", liked && "opacity-100 text-primary")}
                aria-label="Like"
              >
                <Heart className={cn("size-4", liked && "fill-current")} />
              </button>
              <span className="text-xs text-muted-foreground tabular-nums w-9 text-right">{fmtTime(t.duration)}</span>
              <button
                onClick={() => p.addToQueue(t)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground"
                aria-label="Add to queue"
              ><MoreHorizontal className="size-4" /></button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
