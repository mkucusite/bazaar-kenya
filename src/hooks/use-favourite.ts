import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const KEY = "ka_favourites_v1";

const readSet = (): Set<string> => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
};

const writeSet = (set: Set<string>) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(Array.from(set)));
    window.dispatchEvent(new CustomEvent("ka:favourites:changed"));
  } catch {}
};

/** Keeps the account's saved ads in step, so they are there on every device. */
const saveToAccount = async (adId: string, save: boolean) => {
  const userId = (await supabase.auth.getSession()).data.session?.user.id;
  if (!userId) return;
  if (save) await supabase.from("favourites").upsert({ user_id: userId, ad_id: adId }, { onConflict: "user_id,ad_id", ignoreDuplicates: true });
  else await supabase.from("favourites").delete().eq("user_id", userId).eq("ad_id", adId);
};

/** Ads saved before signing in join the account; returns every saved ad id, newest first. */
export const syncFavourites = async (userId: string): Promise<string[]> => {
  const { data, error } = await supabase.from("favourites").select("ad_id").eq("user_id", userId).order("created_at", { ascending: false });
  if (error) throw error;
  const inAccount = (data || []).map((f) => f.ad_id);
  const extra = [...readSet()].filter((id) => !inAccount.includes(id));
  // One at a time: an ad that no longer exists must not block the others.
  const added = (await Promise.all(extra.map(async (id) => {
    const { error: failed } = await supabase.from("favourites").upsert({ user_id: userId, ad_id: id }, { onConflict: "user_id,ad_id", ignoreDuplicates: true });
    return failed ? null : id;
  }))).filter((id): id is string => Boolean(id));
  const all = [...added, ...inAccount];
  writeSet(new Set(all));
  return all;
};

export const clearFavourites = () => writeSet(new Set());

export const useFavourite = (id?: string) => {
  const [saved, setSaved] = useState<boolean>(() => (id ? readSet().has(id) : false));

  useEffect(() => {
    const sync = () => setSaved(id ? readSet().has(id) : false);
    window.addEventListener("ka:favourites:changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("ka:favourites:changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, [id]);

  const toggle = useCallback(() => {
    if (!id) return false;
    const set = readSet();
    if (set.has(id)) {
      set.delete(id);
      writeSet(set);
      setSaved(false);
      void saveToAccount(id, false);
      return false;
    }
    set.add(id);
    writeSet(set);
    setSaved(true);
    void saveToAccount(id, true);
    return true;
  }, [id]);

  return { saved, toggle };
};

export const getFavouriteIds = (): string[] => Array.from(readSet());
