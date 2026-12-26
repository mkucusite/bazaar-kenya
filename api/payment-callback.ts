import { serverDb, settle } from "./_payments.js";

/** The provider says "something changed". The message is never trusted: settle() asks the provider itself. */
export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ success: false, error: "Method not allowed" });
  try {
    const db = serverDb();
    if (!db) return res.status(503).json({ success: false, error: "Payments are not set up" });
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const tx = body.transaction || body.data || body;
    const refs = [tx.external_reference, tx.accountReference, tx.id, tx.transaction_id, tx.transactionId]
      .filter((v) => typeof v === "string" && /^[A-Za-z0-9-]{6,64}$/.test(v));
    if (!refs.length) return res.status(200).json({ success: false, message: "No reference" });
    const list = refs.join(",");
    const { data: rows, error } = await db.from("payments").select("*").or(`transaction_id.in.(${list}),provider_ref.in.(${list})`).limit(1);
    if (error) throw error;
    if (!rows?.length) return res.status(200).json({ success: false, message: "Payment not found" });
    return res.status(200).json({ success: true, status: await settle(db, rows[0], true) });
  } catch (e) {
    console.error("payment-callback", e);
    // A failed answer makes the provider try again.
    return res.status(500).json({ success: false, error: "Could not process" });
  }
}
