import { usePlayer } from "@/lib/player-store";
import { fmtTime } from "@/lib/catalog";
import {
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1,
  Heart, Volume2, Mic2, ListOrdered, Maximize2, Cast, Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";

function isImageUrl(cover?: string | null): boolean {
  if (!cover) return false;
  return /^https?:\/\//i.test(cover) || cover.startsWith("data:image") || cover.startsWith("/");
}

function coverStyle(t: { cover: string; cover_url?: string | null }) {
  const src = t.cover_url ?? t.cover;
  if (isImageUrl(src)) {
    return { backgroundImage: `url(${src})`, backgroundSize: "cover", backgroundPosition: "center" };
  }
  return { background: src };
}

export function Player() {
  const p = usePlayer();
  const t = p.current;
  if (!t) return null;

  const dur = p.duration || t.duration;
  const cur = p.currentTime;
  const liked = p.isLiked(t.id);
  const RepeatIcon = p.repeat === "one" ? Repeat1 : Repeat;
  const marquee = (t.title + " — " + t.artist).length > 28;
  const bg = coverStyle(t);

  return (
    <>
      {/* MOBILE mini-player: floats above the bottom nav */}
      <footer className="md:hidden fixed left-2 right-2 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 h-14 rounded-lg bg-surface-elevated/95 backdrop-blur shadow-2xl border border-border flex items-center gap-2 px-2">
        <button
          type="button"
          onClick={p.openExpanded}
          className="size-10 rounded shrink-0 shadow bg-cover bg-center"
          style={bg}
          aria-label="Open full screen player"
        />
        <button
          type="button"
          onClick={p.openExpanded}
          className="min-w-0 flex-1 overflow-hidden text-left"
          aria-label="Open full screen player"
        >
          <div className={cn("text-sm font-semibold whitespace-nowrap", marquee && "animate-marquee")}>
            {t.title} <span className="text-muted-foreground font-normal">— {t.artist}</span>
          </div>
        </button>
        <button className="text-muted-foreground hover:text-foreground p-1.5" aria-label="Connect device">
          <Cast className="size-4" />
        </button>
        <button
          onClick={() => p.toggleLike(t.id)}
          className={cn("p-1.5", liked ? "text-primary" : "text-muted-foreground hover:text-foreground")}
          aria-label={liked ? "Unlike" : "Like"}
        >
          {liked ? <Heart className="size-4 fill-current" /> : <Plus className="size-4" />}
        </button>
        <button
          onClick={p.toggle}
          className="size-9 rounded-full bg-foreground text-background flex items-center justify-center"
          aria-label={p.isPlaying ? "Pause" : "Play"}
        >
          {p.isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current ml-0.5" />}
        </button>
      </footer>

      {/* DESKTOP / TABLET full player */}
      <footer className="hidden md:grid h-20 shrink-0 bg-sidebar border-t border-sidebar-border px-4 grid-cols-3 items-center gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={p.openExpanded}
            className="size-14 rounded-md shrink-0 shadow-lg bg-cover bg-center hover:ring-2 hover:ring-primary/60 transition"
            style={bg}
            aria-label="Open full screen player"
          />
          <button type="button" onClick={p.openExpanded} className="min-w-0 text-left group">
            <div className="font-medium text-sm truncate group-hover:underline">{t.title}</div>
            <div className="text-xs text-muted-foreground truncate">{t.artist}</div>
          </button>
          <button
            onClick={() => p.toggleLike(t.id)}
            className={cn("ml-2 transition-colors", liked ? "text-primary" : "text-muted-foreground hover:text-foreground")}
            aria-label={liked ? "Unlike" : "Like"}
          ><Heart className={cn("size-4", liked && "fill-current")} /></button>
        </div>

        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-4">
            <button onClick={p.toggleShuffle} className={cn("transition-colors", p.shuffle ? "text-primary" : "text-muted-foreground hover:text-foreground")} aria-label="Shuffle"><Shuffle className="size-4" /></button>
            <button onClick={p.prev} className="text-muted-foreground hover:text-foreground" aria-label="Previous"><SkipBack className="size-5 fill-current" /></button>
            <button onClick={p.toggle} className="size-9 rounded-full bg-foreground text-background flex items-center justify-center hover:scale-105 transition-transform" aria-label={p.isPlaying ? "Pause" : "Play"}>
              {p.isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current ml-0.5" />}
            </button>
            <button onClick={p.next} className="text-muted-foreground hover:text-foreground" aria-label="Next"><SkipForward className="size-5 fill-current" /></button>
            <button onClick={p.cycleRepeat} className={cn("transition-colors", p.repeat !== "off" ? "text-primary" : "text-muted-foreground hover:text-foreground")} aria-label="Repeat"><RepeatIcon className="size-4" /></button>
          </div>
          <div className="flex items-center gap-2 w-full max-w-md">
            <span className="text-[10px] text-muted-foreground tabular-nums w-9 text-right">{fmtTime(cur)}</span>
            <input type="range" min={0} max={1} step={0.001} value={p.progress} onChange={e => p.setProgress(Number(e.target.value))} className="flex-1 accent-primary h-1" aria-label="Seek" />
            <span className="text-[10px] text-muted-foreground tabular-nums w-9">{fmtTime(dur)}</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 text-muted-foreground">
          <button onClick={p.openExpanded} className="hover:text-foreground" aria-label="Lyrics"><Mic2 className="size-4" /></button>
          <Link to="/queue" className="hover:text-foreground" aria-label="Queue"><ListOrdered className="size-4" /></Link>
          <Volume2 className="size-4" />
          <input type="range" min={0} max={1} step={0.01} value={p.volume} onChange={e => p.setVolume(Number(e.target.value))} className="w-24 accent-primary h-1" aria-label="Volume" />
          <button onClick={p.openExpanded} className="hover:text-foreground" aria-label="Full screen player"><Maximize2 className="size-4" /></button>
        </div>
      </footer>
    </>
  );
}
