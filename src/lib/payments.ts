import { supabase } from "@/integrations/supabase/client";

export interface InitiatePaymentInput {
  phone: string;
  amount: number;
  package_type: string;
  ad_id?: string;
  banner_id?: string;
  event_id?: string;
  product_id?: string;
  user_id?: string;
  /** Credits to spend on an ad boost; the server checks the balance. */
  credits_used?: number;
  /** Who the event ticket is for. */
  guest?: { name: string; email?: string };
  campaign?: {
    business_name: string;
    description?: string;
    target_url: string;
    banner_image?: string;
    county?: string | null;
    running_position?: string | null;
    party_name?: string | null;
    slogan?: string | null;
  };
}

const call = async (path: string, body?: unknown) => {
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  const result = await res?.json().catch(() => null);
  if (!res?.ok || !result?.success) throw new Error(result?.error || "Payments are not available right now. Please try again later.");
  return result;
};

/** Sends the M-Pesa prompt. Prices are checked and purchases handed over by the server. */
export const initiatePayment = (data: InitiatePaymentInput) => call("/api/initiate-payment", data);

export const verifyPayment = (transactionId: string) => call(`/api/verify-payment?transaction_id=${encodeURIComponent(transactionId)}`);

/** Waits up to three minutes for the buyer to enter their PIN. */
export const waitForPayment = async (transactionId: string): Promise<"completed" | "failed" | "pending"> => {
  const end = Date.now() + 180000;
  while (Date.now() < end) {
    await new Promise((resolve) => setTimeout(resolve, 4000));
    const status = (await verifyPayment(transactionId).catch(() => null))?.status;
    if (status === "completed" || status === "failed") return status;
  }
  return "pending";
};

export const testPalplussConnection = (apiKey?: string) => call("/api/palpluss-test", { apiKey });
