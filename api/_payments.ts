import { createClient } from "@supabase/supabase-js";
import { pickDatabase } from "../src/lib/database-settings.js";

const { url: SUPABASE_URL } = pickDatabase(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY,
);
const PALPLUSS = "https://api.palpluss.com/v1";

/** Payments are written by the server only, so the service key is required. */
export function serverDb(): any {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  return key ? createClient(SUPABASE_URL, key, { auth: { persistSession: false } }) : null;
}

export async function palplussKeys(db: any) {
  let apiKey = process.env.PALPLUSS_API_KEY || "";
  let channelId = process.env.PALPLUSS_CHANNEL_ID || "";
  if (!apiKey || !channelId) {
    const { data } = await db.from("admin_settings").select("key, value").in("key", ["palpluss_api_key", "palpluss_channel_id"]);
    const saved = Object.fromEntries((data || []).map((r: any) => [r.key, String(r.value || "").trim()]));
    apiKey ||= saved.palpluss_api_key || "";
    channelId ||= saved.palpluss_channel_id || "";
  }
  return { apiKey, channelId };
}

export const palpluss = (apiKey: string, path: string, body?: unknown) =>
  fetch(PALPLUSS + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${apiKey}:`).toString("base64") },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });

export function normalisePhone(phone: unknown): string | null {
  const digits = String(phone || "").replace(/\D/g, "");
  const full = /^0[17]\d{8}$/.test(digits) ? "254" + digits.slice(1) : /^[17]\d{8}$/.test(digits) ? "254" + digits : digits;
  return /^254[17]\d{8}$/.test(full) ? full : null;
}

/**
 * Asks the provider what really happened to a pending payment, records it,
 * and hands over what was bought. Safe to call any number of times.
 */
export async function settle(db: any, payment: any, now = false): Promise<string> {
  let status: string = payment.payment_status;
  // Browsers ask every few seconds; the provider allows 60 questions a minute.
  const due = now || Date.now() - new Date(payment.updated_at || 0).getTime() > 8000;
  if (status === "pending" && payment.provider_ref && due) {
    await db.from("payments").update({ updated_at: new Date().toISOString() }).eq("id", payment.id);
    const { apiKey } = await palplussKeys(db);
    const reply = apiKey ? await palpluss(apiKey, `/transactions/${encodeURIComponent(payment.provider_ref)}`) : null;
    if (reply?.ok) {
      const json: any = await reply.json();
      const tx = json?.data?.transaction || json?.data || json;
      const remote = String(tx?.status || "").toUpperCase();
      const paidEnough = Number(tx?.amount) >= Number(payment.amount);
      if (remote === "SUCCESS" && paidEnough) status = "completed";
      else if (["FAILED", "CANCELLED", "EXPIRED", "REVERSED"].includes(remote)) status = "failed";
      if (status !== "pending") {
        const { error } = await db
          .from("payments")
          .update({ payment_status: status, mpesa_code: tx?.mpesa_receipt || payment.mpesa_code || null, updated_at: new Date().toISOString() })
          .eq("id", payment.id)
          .eq("payment_status", "pending");
        if (error) throw error;
      }
    }
  }
  if (status === "completed" && !payment.fulfilled_at) {
    const { error } = await db.rpc("fulfil_payment", { p_id: payment.id });
    if (error) throw error;
  }
  return status;
}
