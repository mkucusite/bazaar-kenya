import { randomInt } from "node:crypto";
import { normalisePhone, palpluss, palplussKeys, serverDb } from "./_payments.js";

const LABELS: Record<string, string> = {
  bump: "Ad bump", silver: "Silver Boost", gold: "Gold Boost", credits: "Credits", event_ticket: "Event Ticket",
  event_boost: "Event Boost", digital_product: "Download", politician_promotion: "Promote", politician_profile_claim: "Profile",
};
const NEEDS: Record<string, string> = {
  bump: "ad_id", silver: "ad_id", gold: "ad_id", event_boost: "event_id", digital_product: "product_id", banner_boost: "banner_id",
  campaign_boost: "banner_id", banner_creation: "banner_id", politician_profile_claim: "banner_id", banner_basic_banner: "banner_id",
  banner_featured_business: "banner_id", banner_category_sponsor: "banner_id",
};
const reference = () => "KA" + Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");
const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ success: false, error: "Method not allowed" });
  const refuse = (error: string, code = 400) => res.status(code).json({ success: false, error });
  try {
    const db = serverDb();
    if (!db) return refuse("Payments are not set up yet. Please try again later.", 503);
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const pack = String(body.package_type || "");

    const token = String(req.headers?.authorization || "").replace(/^Bearer\s+/i, "");
    const user = token ? (await db.auth.getUser(token)).data?.user : null;
    if (!user && !["event_ticket", "politician_promotion", "banner_boost", "campaign_boost"].includes(pack)) return refuse("Please sign in first", 401);
    if (NEEDS[pack] && !body[NEEDS[pack]]) return refuse("Nothing was chosen to pay for");

    const phone = normalisePhone(body.phone);
    if (!phone) return refuse("Enter a Kenyan phone number, like 0712345678");
    const amount = Math.round(Number(body.amount));
    const { data: price, error: priceError } = await db.rpc("payment_price", {
      p_package: pack, p_ad: body.ad_id || null, p_banner: body.banner_id || null, p_event: body.event_id || null, p_product: body.product_id || null,
    });
    if (priceError) throw priceError;
    if (price === null || Number(price) <= 0) return refuse("This cannot be bought");

    let credits = Math.max(0, Math.floor(Number(body.credits_used) || 0));
    if (credits) {
      if (!user || !["bump", "silver", "gold"].includes(pack)) credits = 0;
      else {
        const { data } = await db.from("credits").select("balance").eq("user_id", user.id).maybeSingle();
        if ((data?.balance || 0) < credits) return refuse("You do not have enough credits");
      }
    }
    if (!(amount >= 0) || amount + credits < Number(price)) return refuse(`The price is KSh ${price}`);

    let bannerId = body.banner_id || null;
    if (pack === "politician_promotion" && !bannerId) {
      const c = body.campaign || {};
      const url = text(c.target_url, 300);
      if (!url || !/^https:\/\/www\.kenyaadverts\.com\/politicians\/[a-z0-9-]+$/.test(url) || !text(c.business_name, 120)) return refuse("Choose a politician to promote");
      const { data: found } = await db.from("banner_campaigns").select("id").eq("category", "politician").eq("target_url", url).limit(1).maybeSingle();
      bannerId = found?.id;
      if (!bannerId) {
        if (!user) return refuse("Please sign in first", 401);
        const image = text(c.banner_image, 500) || "/og-image.png";
        const { data: made, error } = await db.from("banner_campaigns").insert({
          user_id: user.id, business_name: text(c.business_name, 120), description: text(c.description, 2000), target_url: url,
          category: "politician", banner_image: image, gallery_images: [image], position: "profile_boost", status: "pending_payment", is_listed: true,
          package_type: "politician_profile_boost", country: "Kenya", county: text(c.county, 60), running_position: text(c.running_position, 80),
          party_name: text(c.party_name, 120), slogan: text(c.slogan, 200),
        }).select("id").single();
        if (error) throw error;
        bannerId = made.id;
      }
    }

    const ref = reference();
    const { data: payment, error } = await db.from("payments").insert({
      user_id: user?.id || null, phone_number: phone, amount, credits_used: credits, payment_status: "pending", transaction_id: ref, package_type: pack,
      ad_id: body.ad_id || null, banner_id: bannerId, event_id: body.event_id || null, product_id: body.product_id || null,
    }).select("id").single();
    if (error) throw error;

    if (pack === "event_ticket" && body.event_id) {
      const guest = body.guest || {};
      const { error: rsvpError } = await db.from("event_rsvps").insert({
        event_id: body.event_id, user_id: user?.id || null, name: text(guest.name, 120) || "Guest", phone, email: text(guest.email, 200),
        ticket_type: "paid", payment_id: payment.id, status: "pending_payment",
      });
      if (rsvpError) throw rsvpError;
    }

    const reply = { success: true, payment_id: payment.id, transaction_id: ref, provider: "palpluss" };
    if (amount === 0) {
      // Fully covered by credits: nothing to charge.
      await db.from("payments").update({ payment_status: "completed" }).eq("id", payment.id);
      const { error: grantError } = await db.rpc("fulfil_payment", { p_id: payment.id });
      if (grantError) throw grantError;
      return res.status(200).json({ ...reply, status: "completed" });
    }

    const { apiKey, channelId } = await palplussKeys(db);
    const fail = async (message: string) => {
      await db.from("payments").update({ payment_status: "failed" }).eq("id", payment.id);
      return refuse(message, 502);
    };
    if (!apiKey) return await fail("M-Pesa payments are not set up yet. Please try again later.");
    try {
      const sent = await palpluss(apiKey, "/payments/stk", {
        amount, phone, accountReference: ref, transactionDesc: (LABELS[pack] || "Banner").slice(0, 13),
        callbackUrl: "https://www.kenyaadverts.com/api/payment-callback", ...(channelId ? { channelId } : {}),
      });
      const json: any = await sent.json().catch(() => ({}));
      if (!sent.ok || json?.success === false) return await fail(json?.error?.message || "M-Pesa did not accept the request");
      await db.from("payments").update({ provider_ref: json?.data?.transactionId || json?.data?.transaction_id || null }).eq("id", payment.id);
    } catch (e) {
      console.error("stk", e);
      return await fail("M-Pesa could not be reached. Please try again.");
    }
    return res.status(200).json(reply);
  } catch (e) {
    console.error("initiate-payment", e);
    return refuse("Payment could not be started. Please try again.", 500);
  }
}
