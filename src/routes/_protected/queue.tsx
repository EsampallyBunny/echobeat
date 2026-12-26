import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { usePlayer } from "@/lib/player-store";
import { fmtTime, coverStyle, type Track } from "@/lib/catalog";
import { Play, Pause, X, Shuffle, Repeat, Repeat1, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_protected/queue")({
  head: () => ({
    meta: [
      { title: "Queue — EchoBeat" },
      { name: "description", content: "See what's playing next on EchoBeat and reorder your listening queue." },
      { property: "og:title", content: "Queue — EchoBeat" },
      { property: "og:description", content: "See what's playing next on EchoBeat and reorder your listening queue." },
    ],
  }),
  component: QueuePage,
});

function Row({
  track,
  onPlay,
  onRemove,
}: {
  track: Track;
  onPlay?: () => void;
  onRemove?: () => void;
}) {
  return (
    <div className="group flex items-center gap-3 p-2 rounded-md hover:bg-surface-elevated/60">
      <button
        type="button"
        onClick={onPlay}
        disabled={!onPlay}
        className="size-10 rounded shrink-0 relative bg-cover bg-center"
        style={coverStyle(track)}
        aria-label={onPlay ? `Play ${track.title}` : track.title}
      >
        {onPlay && (
          <span className="absolute inset-0 rounded bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
            <Play className="size-4 fill-current text-white" />
          </span>
        )}
      </button>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{track.title}</div>
        <div className="text-xs text-muted-foreground truncate">{track.artist}</div>
      </div>
      <span className="text-xs text-muted-foreground tabular-nums">{fmtTime(track.duration)}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
          aria-label={`Remove ${track.title} from queue`}
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

function QueuePage() {
  const p = usePlayer();
  const { current, queue, history } = p;
  const RepeatIcon = p.repeat === "one" ? Repeat1 : Repeat;

  return (
    <AppShell>
      <div className="p-6 md:p-8 space-y-8 max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-bold font-display">Queue</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={p.toggleShuffle}
              className={cn(
                "size-9 rounded-full flex items-center justify-center transition-colors",
                p.shuffle ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
              )}
              aria-label="Shuffle"
            ><Shuffle className="size-4" /></button>
            <button
              onClick={p.cycleRepeat}
              className={cn(
                "size-9 rounded-full flex items-center justify-center transition-colors",
                p.repeat !== "off" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
              )}
              aria-label={`Repeat: ${p.repeat}`}
            ><RepeatIcon className="size-4" /></button>
            {queue.length > 0 && (
              <button
                onClick={p.clearQueue}
                className="h-9 px-3 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground border border-border flex items-center gap-1.5"
              ><Trash2 className="size-3.5" /> Clear</button>
            )}
          </div>
        </div>

        {current && (
          <section>
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Now playing</h2>
            <div className="flex items-center gap-3 p-3 rounded-md bg-primary/10 border border-primary/30">
              <div className="size-12 rounded shrink-0 bg-cover bg-center" style={coverStyle(current)} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-primary truncate">{current.title}</div>
                <div className="text-xs text-muted-foreground truncate">{current.artist}</div>
              </div>
              <button onClick={p.toggle} className="text-primary" aria-label={p.isPlaying ? "Pause" : "Play"}>
                {p.isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
              </button>
            </div>
          </section>
        )}

        <section>
          <h2 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Next up</h2>
          <div className="space-y-1">
            {queue.length ? queue.map((t, i) => (
              <Row
                key={t.id + i}
                track={t}
                onPlay={() => p.jumpToQueueIndex(i)}
                onRemove={() => p.removeFromQueue(t.id)}
              />
            )) : (
              <p className="text-sm text-muted-foreground p-2">Queue is empty.</p>
            )}
          </div>
        </section>

        {history.length > 0 && (
          <section>
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Recently played</h2>
            <div className="space-y-1">
              {history.map((t, i) => (
                <Row key={t.id + i} track={t} onPlay={() => p.play(t)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
