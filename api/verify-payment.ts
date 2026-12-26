import { serverDb, settle } from "./_payments.js";

export default async function handler(req: any, res: any) {
  try {
    const db = serverDb();
    if (!db) return res.status(503).json({ success: false, error: "Payments are not set up yet." });
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const id = String(req.query?.transaction_id || body.transaction_id || "");
    if (!/^KA[A-Z0-9]{10}$/.test(id)) return res.status(400).json({ success: false, error: "Transaction ID required" });
    const { data: payment, error } = await db.from("payments").select("*").eq("transaction_id", id).maybeSingle();
    if (error) throw error;
    if (!payment) return res.status(404).json({ success: false, status: "not_found", error: "Payment not found" });
    const status = await settle(db, payment);
    return res.status(200).json({ success: true, status, payment_id: payment.id });
  } catch (e) {
    console.error("verify-payment", e);
    return res.status(500).json({ success: false, error: "Could not check the payment" });
  }
}
