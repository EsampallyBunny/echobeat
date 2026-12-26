import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Upload, Music, X, Check, RotateCcw, AlertTriangle, Loader2, Circle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/songs/bulk")({
  component: BulkImport,
});

type ItemStatus = "waiting" | "processing" | "imported" | "exists" | "failed";

type QueueItem = {
  url: string;
  status: ItemStatus;
  title?: string;
  artist?: string;
  album?: string;
  error?: string;
};

type ImportResponse = {
  status: "imported" | "exists" | "failed";
  retryable?: boolean;
  title?: string;
  artist?: string;
  album?: string;
  songId?: string;
  error?: string;
};

const CONCURRENCY = 3;
const MAX_ATTEMPTS = 3;

async function importOne(url: string): Promise<ImportResponse> {
  let lastResult: ImportResponse = { status: "failed", error: "Unknown error", retryable: true };

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const { data, error } = await supabase.functions.invoke<ImportResponse>("bulk-import-song", {
        body: { url },
      });

      if (error) {
        lastResult = { status: "failed", error: error.message, retryable: true };
      } else if (data) {
        lastResult = data;
        if (data.status !== "failed" || data.retryable === false) {
          return data;
        }
      }
    } catch (err) {
      lastResult = {
        status: "failed",
        error: err instanceof Error ? err.message : "Network error",
        retryable: true,
      };
    }

    if (attempt < MAX_ATTEMPTS) {
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }

  return lastResult;
}

function BulkImport() {
  const [links, setLinks] = useState("");
  const [importing, setImporting] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [done, setDone] = useState(false);
  const cancelledRef = useRef(false);

  const parsedLinks = useMemo(() => {
    return links
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [links]);

  const removeLink = (index: number) => {
    const updated = parsedLinks.filter((_, i) => i !== index);
    setLinks(updated.join("\n"));
  };

  const completedCount = queue.filter((q) => q.status !== "waiting" && q.status !== "processing").length;
  const progress = queue.length > 0 ? Math.round((completedCount / queue.length) * 100) : 0;

  const summary = useMemo(() => {
    if (!done) return null;
    return {
      imported: queue.filter((q) => q.status === "imported").length,
      exists: queue.filter((q) => q.status === "exists").length,
      failed: queue.filter((q) => q.status === "failed").length,
    };
  }, [done, queue]);

  const startBulkImport = async () => {
    if (parsedLinks.length === 0 || importing) return;

    cancelledRef.current = false;
    setDone(false);
    setImporting(true);
    const initial: QueueItem[] = parsedLinks.map((url) => ({ url, status: "waiting" }));
    setQueue(initial);

    const updateItem = (index: number, patch: Partial<QueueItem>) => {
      setQueue((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], ...patch };
        return next;
      });
    };

    let cursor = 0;
    const worker = async () => {
      while (cursor < initial.length) {
        if (cancelledRef.current) return;
        const index = cursor++;
        const url = initial[index].url;
        updateItem(index, { status: "processing" });

        const result = await importOne(url);

        updateItem(index, {
          status: result.status,
          title: result.title,
          artist: result.artist,
          album: result.album,
          error: result.error,
        });
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, initial.length) }, worker));

    setImporting(false);
    setDone(true);
  };

  const statusIcon = (status: ItemStatus) => {
    switch (status) {
      case "imported":
        return <Check className="size-4 text-primary" />;
      case "exists":
        return <RotateCcw className="size-4 text-muted-foreground" />;
      case "failed":
        return <AlertTriangle className="size-4 text-destructive" />;
      case "processing":
        return <Loader2 className="size-4 animate-spin text-primary" />;
      default:
        return <Circle className="size-3 text-muted-foreground" />;
    }
  };

  const statusLabel = (item: QueueItem) => {
    switch (item.status) {
      case "imported":
        return `Imported${item.title ? ` — ${item.title}${item.artist ? ` · ${item.artist}` : ""}` : ""}`;
      case "exists":
        return `Already exists${item.title ? ` — ${item.title}` : ""}`;
      case "failed":
        return item.error ? `Failed — ${item.error}` : "Failed";
      case "processing":
        return "Processing…";
      default:
        return "Waiting";
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-6xl mx-auto">

      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          to="/admin/songs"
          className="p-2 rounded-full hover:bg-muted transition"
          aria-label="Back"
        >
          <ArrowLeft className="size-5" />
        </Link>

        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">
            Bulk Import
          </h1>

          <p className="text-sm text-muted-foreground mt-1">
            Import multiple songs at once.
          </p>
        </div>
      </div>

      {/* Import box */}
      <div className="bg-surface border border-border rounded-2xl p-5 md:p-6 space-y-5">

        {/* Title */}
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Music className="size-5" />
            Song links
          </h2>

          <p className="text-sm text-muted-foreground mt-1">
            Paste one song URL per line. Metadata, artwork, lyrics and other details
            are collected automatically — audio is attached per song afterward from Songs.
          </p>
        </div>

        {/* Links textarea */}
        {!importing && !done && (
          <textarea
            value={links}
            onChange={(e) => setLinks(e.target.value)}
            placeholder={`Paste song links here...

Example:
https://youtube.com/watch?v=xxxxx
https://youtube.com/watch?v=yyyyy
https://youtube.com/watch?v=zzzzz`}
            className="w-full min-h-[280px] rounded-xl border border-border bg-background p-4 text-sm outline-none focus:ring-2 focus:ring-primary resize-y"
          />
        )}

        {/* Count */}
        {!importing && !done && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {parsedLinks.length} song
              {parsedLinks.length === 1 ? "" : "s"} detected
            </span>

            {parsedLinks.length > 0 && (
              <button
                type="button"
                onClick={() => setLinks("")}
                className="text-muted-foreground hover:text-destructive transition"
              >
                Clear all
              </button>
            )}
          </div>
        )}

        {/* Import queue (before import: editable list) */}
        {!importing && !done && parsedLinks.length > 0 && (
          <div className="border border-border rounded-xl overflow-hidden">

            <div className="px-4 py-3 border-b border-border text-sm font-semibold">
              Import queue
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              {parsedLinks.map((link, index) => (
                <div
                  key={`${link}-${index}`}
                  className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0"
                >
                  <div className="flex items-center justify-center size-7 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                    {index + 1}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">
                      {link}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeLink(index)}
                    className="p-1.5 text-muted-foreground hover:text-destructive transition"
                    aria-label="Remove"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* Import queue (during/after import: real status per song) */}
        {(importing || done) && queue.length > 0 && (
          <div className="border border-border rounded-xl overflow-hidden">

            <div className="px-4 py-3 border-b border-border text-sm font-semibold">
              Import queue
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              {queue.map((item, index) => (
                <div
                  key={`${item.url}-${index}`}
                  className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0"
                >
                  <div className="flex items-center justify-center size-7 shrink-0">
                    {statusIcon(item.status)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">
                      {statusLabel(item)}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {item.url}
                    </p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* Progress */}
        {(importing || done) && (
          <div className="space-y-2">

            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="text-sm text-muted-foreground">
              {done
                ? "Import finished."
                : `Importing ${progress}% — ${completedCount} / ${queue.length} songs processed`}
            </p>

          </div>
        )}

        {/* Final summary */}
        {done && summary && (
          <div className="rounded-xl border border-border bg-background px-4 py-3 text-sm space-y-1">
            <p>✓ {summary.imported} imported</p>
            <p>↻ {summary.exists} already existed</p>
            <p>⚠ {summary.failed} failed</p>
          </div>
        )}

        {/* ONE import button */}
        {!done ? (
          <button
            type="button"
            onClick={startBulkImport}
            disabled={parsedLinks.length === 0 || importing}
            className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload className="size-4" />

            {importing
              ? `Importing ${progress}%`
              : "Start bulk import"}
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setLinks("");
                setQueue([]);
                setDone(false);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
            >
              <Upload className="size-4" />
              Import more
            </button>
            <Link
              to="/admin/songs"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-muted transition"
            >
              Go to Songs
            </Link>
          </div>
        )}

      </div>

      {/* Information */}
      <div className="bg-surface border border-border rounded-2xl p-5">

        <h2 className="font-semibold mb-2">
          How it works
        </h2>

        <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
          <li>Paste multiple song links.</li>
          <li>EchoBeat identifies each song and looks up its metadata, artwork, lyrics, language and genre automatically.</li>
          <li>Songs are created as drafts — one already-imported song never gets duplicated.</li>
          <li>Open Songs to attach the licensed audio file for each draft, then publish it.</li>
        </ol>

      </div>

    </div>
  );
}
