import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { usePlayer } from "@/lib/player-store";
import { supabase } from "@/integrations/supabase/client";

/** Syncs the signed-in user id and their liked songs into the player store. */
export function DataSync() {
  const { user } = useAuth();
  const setUserId = usePlayer(s => s.setUserId);
  const setLiked = usePlayer(s => s.setLiked);

  useEffect(() => {
    setUserId(user?.id ?? null);
    if (!user) { setLiked([]); return; }
    let active = true;
    supabase.from("favorites").select("song_id").eq("user_id", user.id).then(({ data }) => {
      if (active && data) setLiked(data.map(r => r.song_id));
    });
    return () => { active = false; };
  }, [user?.id, setUserId, setLiked]);

  return null;
}
