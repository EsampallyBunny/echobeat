import { usePlayer } from "@/lib/player-store";
import { fmtTime } from "@/lib/catalog";
import {
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1,
  Heart, ChevronDown, ListOrdered, Volume2, Mic2, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

function isImageUrl(cover?: string | null): boolean {
  if (!cover) return false;
  return /^https?:\/\//i.test(cover) || cover.startsWith("data:image") || cover.startsWith("/");
}

export function ExpandedPlayer() {
  const p = usePlayer();
  const t = p.current;
  const expanded = p.expanded;
  const [showLyrics, setShowLyrics] = useState(false);

  // Prevent body scroll while overlay is open
  useEffect(() => {
    if (!expanded) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [expanded]);

  // Reset lyrics panel whenever the overlay closes
  useEffect(() => {
    if (!expanded) setShowLyrics(false);
  }, [expanded]);

  // Esc to close
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (showLyrics) setShowLyrics(false);
      else p.closeExpanded();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded, showLyrics, p]);

  if (!t) return null;

  const dur = p.duration || t.duration || 0;
  const cur = p.currentTime;
  const liked = p.isLiked(t.id);
  const RepeatIcon = p.repeat === "one" ? Repeat1 : Repeat;
  const coverImg = isImageUrl(t.cover_url ?? t.cover) ? (t.cover_url ?? t.cover) : null;
  const coverBg = coverImg ? undefined : (t.cover_url ?? t.cover ?? "linear-gradient(135deg,#1db954,#0f172a)");
  const lyrics = (t.lyrics ?? "").trim();

  const lyricsBody = lyrics ? (
    <pre className="whitespace-pre-wrap font-sans text-[15px] md:text-base leading-8 text-white/90">
      {lyrics}
    </pre>
  ) : (
    <p className="text-sm text-white/50 italic">Lyrics are not available for this song.</p>
  );

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] transition-all duration-300",
        expanded ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
      )}
      aria-hidden={!expanded}
      role="dialog"
      aria-label="Now playing"
    >
      {/* Backdrop */}
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-br from-neutral-900 via-black to-neutral-950 transition-transform duration-300",
          expanded ? "scale-100" : "scale-105",
        )}
      />
      {/* Cover-derived color wash */}
      <div
        className="absolute inset-0 opacity-40 blur-3xl"
        style={coverImg ? { backgroundImage: `url(${coverImg})`, backgroundSize: "cover", backgroundPosition: "center" } : { background: coverBg }}
        aria-hidden
      />
      <div className="absolute inset-0 bg-black/50" aria-hidden />

      {/* Content */}
      <div className="relative h-full w-full flex flex-col text-white">
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 md:px-8 pt-[env(safe-area-inset-top)] h-14 md:h-16 shrink-0">
          <button
            onClick={p.closeExpanded}
            className="size-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
            aria-label="Minimize player"
          >
            <ChevronDown className="size-5" />
          </button>
          <div className="text-xs uppercase tracking-widest text-white/70 truncate max-w-[60%] text-center">
            {t.album}
          </div>
          <Link to="/queue" onClick={p.closeExpanded} className="size-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors" aria-label="Queue">
            <ListOrdered className="size-5" />
          </Link>
        </div>

        {/* Main */}
        <div className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden">
          <div
            className={cn(
              "mx-auto h-full px-4 md:px-8 pb-6 grid gap-6 md:items-center transition-all duration-300 ease-out",
              showLyrics
                ? "max-w-6xl md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
                : "max-w-2xl md:grid-cols-1 md:justify-items-center",
            )}
          >
            {/* LEFT: Cover + info + controls */}
            <div className="flex flex-col items-center md:items-start justify-center min-w-0 w-full">
              <div
                className="w-[min(85vw,340px)] md:w-full md:max-w-[420px] aspect-square rounded-2xl shadow-2xl shadow-black/60 bg-neutral-800 bg-cover bg-center mx-auto md:mx-0"
                style={coverImg ? { backgroundImage: `url(${coverImg})` } : { background: coverBg }}
                aria-hidden
              />
              <div className="mt-6 w-full flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <h1 className="text-2xl md:text-3xl font-bold truncate">{t.title}</h1>
                  <p className="text-sm md:text-base text-white/70 truncate mt-1">{t.artist}</p>
                </div>
                <button
                  onClick={() => p.toggleLike(t.id)}
                  className={cn("size-10 rounded-full flex items-center justify-center transition-colors", liked ? "text-primary" : "text-white/70 hover:text-white")}
                  aria-label={liked ? "Unlike" : "Like"}
                >
                  <Heart className={cn("size-5", liked && "fill-current")} />
                </button>
              </div>

              {/* Progress */}
              <div className="mt-4 w-full">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.001}
                  value={p.progress}
                  onChange={e => p.setProgress(Number(e.target.value))}
                  className="w-full accent-primary h-1"
                  aria-label="Seek"
                />
                <div className="flex justify-between text-[11px] text-white/60 tabular-nums mt-1">
                  <span>{fmtTime(cur)}</span>
                  <span>{fmtTime(dur)}</span>
                </div>
              </div>

              {/* Controls */}
              <div className="mt-4 w-full flex items-center justify-between md:justify-center md:gap-8">
                <button onClick={p.toggleShuffle} className={cn("transition-colors", p.shuffle ? "text-primary" : "text-white/70 hover:text-white")} aria-label="Shuffle">
                  <Shuffle className="size-5" />
                </button>
                <button onClick={p.prev} className="text-white/80 hover:text-white" aria-label="Previous">
                  <SkipBack className="size-7 fill-current" />
                </button>
                <button
                  onClick={p.toggle}
                  className="size-16 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform shadow-lg"
                  aria-label={p.isPlaying ? "Pause" : "Play"}
                >
                  {p.isPlaying ? <Pause className="size-7 fill-current" /> : <Play className="size-7 fill-current ml-1" />}
                </button>
                <button onClick={p.next} className="text-white/80 hover:text-white" aria-label="Next">
                  <SkipForward className="size-7 fill-current" />
                </button>
                <button onClick={p.cycleRepeat} className={cn("transition-colors", p.repeat !== "off" ? "text-primary" : "text-white/70 hover:text-white")} aria-label="Repeat">
                  <RepeatIcon className="size-5" />
                </button>
              </div>

              {/* Lyrics toggle */}
              <div className="mt-5 w-full flex justify-center md:justify-start">
                <button
                  onClick={() => setShowLyrics(v => !v)}
                  aria-pressed={showLyrics}
                  aria-label={showLyrics ? "Hide lyrics" : "Show lyrics"}
                  className={cn(
                    "h-9 px-4 rounded-full text-sm font-medium flex items-center gap-2 border transition-colors",
                    showLyrics
                      ? "bg-primary/20 border-primary/40 text-primary"
                      : "border-white/20 text-white/70 hover:text-white hover:bg-white/10",
                  )}
                >
                  <Mic2 className="size-4" /> Lyrics
                </button>
              </div>

              {/* Volume — desktop only */}
              <div className="mt-4 hidden md:flex items-center gap-2 w-full max-w-xs text-white/60">
                <Volume2 className="size-4" />
                <input
                  type="range" min={0} max={1} step={0.01}
                  value={p.volume}
                  onChange={e => p.setVolume(Number(e.target.value))}
                  className="flex-1 accent-primary h-1"
                  aria-label="Volume"
                />
              </div>
            </div>

            {/* RIGHT: Lyrics — desktop only, slides in */}
            <div
              className={cn(
                "hidden min-w-0 md:h-full md:max-h-[min(80vh,720px)] transition-all duration-300 ease-out",
                showLyrics
                  ? "md:block opacity-100 translate-x-0"
                  : "md:hidden opacity-0 translate-x-6 pointer-events-none",
              )}
            >
              <div className="h-full rounded-2xl bg-black/40 backdrop-blur border border-white/10 flex flex-col overflow-hidden">
                <div className="px-5 py-4 border-b border-white/10 shrink-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold">Lyrics</h2>
                    <p className="text-xs text-white/50 mt-0.5 truncate">{t.title} — {t.artist}</p>
                  </div>
                  <button
                    onClick={() => setShowLyrics(false)}
                    className="size-8 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                    aria-label="Close lyrics"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-5">
                  {lyricsBody}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile lyrics bottom sheet */}
      <div
        className={cn(
          "md:hidden absolute inset-x-0 bottom-0 top-24 z-10 transition-transform duration-300 ease-out",
          showLyrics ? "translate-y-0" : "translate-y-full pointer-events-none",
        )}
        aria-hidden={!showLyrics}
      >
        <div className="h-full rounded-t-2xl bg-neutral-950/95 backdrop-blur border-t border-white/10 flex flex-col overflow-hidden text-white">
          <div className="px-5 py-4 border-b border-white/10 shrink-0 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">Lyrics</h2>
              <p className="text-xs text-white/50 mt-0.5 truncate">{t.title} — {t.artist}</p>
            </div>
            <button
              onClick={() => setShowLyrics(false)}
              className="size-8 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              aria-label="Close lyrics"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-5">
            {lyricsBody}
          </div>
        </div>
      </div>
    </div>
  );
}
