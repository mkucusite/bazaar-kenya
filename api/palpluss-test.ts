import { palpluss, palplussKeys, serverDb } from "./_payments.js";

/** Admin only: checks that the saved payment key works. */
export default async function handler(req: any, res: any) {
  const db = serverDb();
  if (!db) return res.status(503).json({ success: false, error: "The server database key is missing" });
  const token = String(req.headers?.authorization || "").replace(/^Bearer\s+/i, "");
  const user = token ? (await db.auth.getUser(token)).data?.user : null;
  const { data: admin } = user ? await db.rpc("has_role", { _user_id: user.id, _role: "admin" }) : { data: false };
  if (!admin) return res.status(403).json({ success: false, error: "Admins only" });
  const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
  const apiKey = String(body.apiKey || "").trim() || (await palplussKeys(db)).apiKey;
  if (!apiKey) return res.status(400).json({ success: false, error: "No payment key saved" });
  const reply = await palpluss(apiKey, "/transactions?limit=1").catch(() => null);
  return reply?.ok
    ? res.status(200).json({ success: true, message: "The payment key works" })
    : res.status(400).json({ success: false, error: `The provider refused the key (${reply?.status || "no answer"})` });
}
