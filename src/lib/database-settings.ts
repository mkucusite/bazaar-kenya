// Which database the site talks to. Both values are public (they ship to every browser).
export const DATABASE = {
  id: "nyeztcbergadtwjcldnn",
  url: "https://nyeztcbergadtwjcldnn.supabase.co",
  key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im55ZXp0Y2JlcmdhZHR3amNsZG5uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzMTA5MDgsImV4cCI6MjExMzg4NjkwOH0.SAX1z0pwNHIt38TeV88rUeKtYu_2Mg6IoWisGM_Stjw",
};

const RETIRED = ["ygwtyyitntauqdghykuf"];

/** A host may still hold the old database's settings; those are ignored, so the two are never mixed. */
export function pickDatabase(url?: string, key?: string) {
  if (!url || !key || RETIRED.some((id) => url.includes(id))) return DATABASE;
  const id = /^https:\/\/([a-z0-9]+)\.supabase\.co/.exec(url)?.[1] || "";
  let owner = "";
  try {
    owner = JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).ref || "";
  } catch { /* new-style keys do not name their project */ }
  return owner && owner !== id ? DATABASE : { id, url, key };
}
