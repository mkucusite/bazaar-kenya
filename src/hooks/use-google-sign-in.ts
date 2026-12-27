import { useEffect, useState } from "react";

let asked: Promise<boolean> | null = null;
const isOn = () =>
  (asked ||= fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY } })
    .then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      return !!(await r.json())?.external?.google;
    })
    .catch(() => {
      asked = null; // ask again next time
      return false;
    }));

/** True once the database says Google sign-in is switched on, so the button appears by itself when it works. */
export const useGoogleSignIn = () => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let here = true;
    isOn().then((v) => here && setOn(v));
    return () => { here = false; };
  }, []);
  return on;
};
