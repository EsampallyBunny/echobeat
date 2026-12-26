import { useEffect, useRef } from "react";
import { usePlayer } from "@/lib/player-store";

/**
 * AudioEngine
 * Single global <audio> element mounted at the app root.
 * Subscribes to Zustand player state so playback survives navigation.
 * Silently no-ops when the current track has no audio_path (e.g. mock demo tracks).
 */
export function AudioEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const current = usePlayer(s => s.current);
  const isPlaying = usePlayer(s => s.isPlaying);
  const volume = usePlayer(s => s.volume);
  const seekRequest = usePlayer(s => s.seekRequest);
  const repeat = usePlayer(s => s.repeat);
  const next = usePlayer(s => s.next);
  const setTime = usePlayer(s => s._setTime);
  const consumeSeek = usePlayer(s => s._consumeSeek);
  const toggle = usePlayer(s => s.toggle);

  // Load new src when track changes
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const src = current?.audio_path ?? "";
    if (a.src !== src) {
      a.src = src || "";
      a.load();
    }
  }, [current?.id, current?.audio_path]);

  // Play / pause
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    if (isPlaying && a.src) {
      a.play().catch(() => {
        // Autoplay may be blocked; flip state back to paused
        toggle();
      });
    } else {
      a.pause();
    }
  }, [isPlaying, current?.id, toggle]);

  // Volume
  useEffect(() => {
    const a = audioRef.current;
    if (a) a.volume = volume;
  }, [volume]);

  // Seek requests from UI
  useEffect(() => {
    const a = audioRef.current;
    if (a && seekRequest != null) {
      try { a.currentTime = seekRequest; } catch { /* ignore */ }
      consumeSeek();
    }
  }, [seekRequest, consumeSeek]);

  return (
    <audio
      ref={audioRef}
      preload="metadata"
      onTimeUpdate={e => {
        const a = e.currentTarget;
        setTime(a.currentTime, a.duration || 0);
      }}
      onLoadedMetadata={e => {
        const a = e.currentTarget;
        setTime(a.currentTime, a.duration || 0);
      }}
      onEnded={() => {
        if (repeat === "one") {
          const a = audioRef.current;
          if (a) { a.currentTime = 0; a.play().catch(() => {}); }
        } else {
          next();
        }
      }}
    />
  );
}
