import { create } from "zustand";
import { supabase } from "@/integrations/supabase/client";
import type { Track } from "./catalog";

function shuffleArray<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type PlayerState = {
  current: Track | null;
  queue: Track[];
  history: Track[];
  isPlaying: boolean;
  progress: number; // 0..1
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: "off" | "all" | "one";
  liked: Set<string>;
  userId: string | null;
  expanded: boolean;
  seekRequest: number | null;
  play: (track: Track, queue?: Track[]) => void;
  playList: (tracks: Track[], startIndex?: number) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (id: string) => void;
  clearQueue: () => void;
  jumpToQueueIndex: (index: number) => void;
  setProgress: (p: number) => void;
  seekTo: (seconds: number) => void;
  _setTime: (currentTime: number, duration: number) => void;
  _consumeSeek: () => void;
  setVolume: (v: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleLike: (id: string) => void;
  isLiked: (id: string) => boolean;
  setLiked: (ids: string[]) => void;
  setUserId: (id: string | null) => void;
  openExpanded: () => void;
  closeExpanded: () => void;
  toggleExpanded: () => void;
};

function logHistory(userId: string | null, songId: string) {
  if (!userId) return;
  void supabase.from("history").insert({ user_id: userId, song_id: songId });
}

export const usePlayer = create<PlayerState>((set, get) => ({
  current: null,
  queue: [],
  history: [],
  isPlaying: false,
  progress: 0,
  currentTime: 0,
  duration: 0,
  volume: 0.7,
  shuffle: false,
  repeat: "off",
  liked: new Set<string>(),
  userId: null,
  expanded: false,
  seekRequest: null,

  play: (track, queue) => {
    const s = get();
    const nextQueue = queue ? (s.shuffle ? shuffleArray(queue) : queue) : s.queue;
    logHistory(s.userId, track.id);
    set({
      current: track,
      queue: nextQueue,
      isPlaying: true,
      progress: 0,
      currentTime: 0,
      duration: track.duration ?? 0,
      seekRequest: 0,
      history: s.current ? [s.current, ...s.history].slice(0, 50) : s.history,
    });
  },

  playList: (tracks, startIndex = 0) => {
    if (!tracks.length) return;
    const s = get();
    const ordered = s.shuffle ? shuffleArray(tracks) : tracks;
    const start = s.shuffle ? 0 : Math.max(0, Math.min(startIndex, ordered.length - 1));
    const track = ordered[start];
    logHistory(s.userId, track.id);
    set({
      current: track,
      queue: ordered.slice(start + 1),
      isPlaying: true,
      progress: 0,
      currentTime: 0,
      duration: track.duration ?? 0,
      seekRequest: 0,
      history: s.current ? [s.current, ...s.history].slice(0, 50) : s.history,
    });
  },

  toggle: () => set(s => (s.current ? { isPlaying: !s.isPlaying } : {})),

  next: () => {
    const { queue, current, history, repeat, userId } = get();
    if (!queue.length) {
      if (repeat === "all" && current) {
        // restart current track when nothing else is queued
        set({ seekRequest: 0, currentTime: 0, progress: 0, isPlaying: true });
      } else {
        set({ isPlaying: false });
      }
      return;
    }
    const [n, ...rest] = queue;
    logHistory(userId, n.id);
    set({
      current: n,
      queue: repeat === "all" && current ? [...rest, current] : rest,
      progress: 0,
      currentTime: 0,
      duration: n.duration ?? 0,
      seekRequest: 0,
      isPlaying: true,
      history: current ? [current, ...history].slice(0, 50) : history,
    });
  },

  prev: () => {
    const { history, current, queue, currentTime } = get();
    if (currentTime > 3 || !history.length) {
      set({ seekRequest: 0, currentTime: 0, progress: 0 });
      return;
    }
    const [p, ...rest] = history;
    set({
      current: p,
      history: rest,
      queue: current ? [current, ...queue] : queue,
      progress: 0,
      currentTime: 0,
      duration: p.duration ?? 0,
      seekRequest: 0,
      isPlaying: true,
    });
  },

  addToQueue: track => set(s => ({ queue: [...s.queue, track] })),
  removeFromQueue: id => set(s => ({ queue: s.queue.filter(t => t.id !== id) })),
  clearQueue: () => set({ queue: [] }),
  jumpToQueueIndex: index => {
    const { queue, current, history, userId } = get();
    const t = queue[index];
    if (!t) return;
    logHistory(userId, t.id);
    set({
      current: t,
      queue: queue.slice(index + 1),
      progress: 0,
      currentTime: 0,
      duration: t.duration ?? 0,
      seekRequest: 0,
      isPlaying: true,
      history: current ? [current, ...history].slice(0, 50) : history,
    });
  },

  setProgress: p => {
    const { duration } = get();
    const secs = p * (duration || 0);
    set({ progress: p, currentTime: secs, seekRequest: secs });
  },
  seekTo: seconds => {
    const { duration } = get();
    set({ currentTime: seconds, progress: duration ? seconds / duration : 0, seekRequest: seconds });
  },
  _setTime: (currentTime, duration) =>
    set(s => ({
      currentTime,
      duration: duration || s.duration,
      progress: duration ? currentTime / duration : s.progress,
    })),
  _consumeSeek: () => set({ seekRequest: null }),
  setVolume: v => set({ volume: v }),

  toggleShuffle: () =>
    set(s => ({ shuffle: !s.shuffle, queue: !s.shuffle ? shuffleArray(s.queue) : s.queue })),
  cycleRepeat: () =>
    set(s => ({ repeat: s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off" })),

  // toggleLike: id => {
  //   const { liked, userId } = get();
  //   const n = new Set(liked);
  //   const wasLiked = n.has(id);
  //   if (wasLiked) n.delete(id); else n.add(id);
  //   set({ liked: n });
  //   if (!userId) return;
  //   if (wasLiked) {
  //     void supabase.from("favorites").delete().eq("user_id", userId).eq("song_id", id);
  //   } else {
  //     void supabase.from("favorites").insert({ user_id: userId, song_id: id });
  //   }
  // },

  toggleLike: async (id) => {
  const { liked, userId } = get();

  const n = new Set(liked);
  const wasLiked = n.has(id);

  if (wasLiked) {
    n.delete(id);
  } else {
    n.add(id);
  }

  set({ liked: n });

  if (!userId) {
    console.log("No user logged in");
    return;
  }

  if (wasLiked) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", userId)
      .eq("song_id", id);

    console.log("DELETE ERROR:", error);
  } else {
    const { data, error } = await supabase
      .from("favorites")
      .insert({
        user_id: userId,
        song_id: id,
      });

    console.log("INSERT DATA:", data);
    console.log("INSERT ERROR:", error);
  }
},

  isLiked: id => get().liked.has(id),
  setLiked: ids => set({ liked: new Set(ids) }),
  setUserId: id => set({ userId: id }),

  openExpanded: () => set({ expanded: true }),
  closeExpanded: () => set({ expanded: false }),
  toggleExpanded: () => set(s => ({ expanded: !s.expanded })),
}));
