import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import AccountLayout from "@/components/account/AccountLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { getPrice, useSiteConfig } from "@/hooks/use-site-config";
import { supabase } from "@/integrations/supabase/client";
import { myPhone } from "@/lib/my-phone";
import { initiatePayment, waitForPayment } from "@/lib/payments";
import { toast } from "sonner";

/** One credit costs one shilling. */
const BUNDLES = [50, 100, 300, 600];

const NAMES: Record<string, string> = {
  credits: "Credits",
  bump: "Fast bump",
  silver: "Silver ad",
  gold: "Gold ad",
  event_ticket: "Event ticket",
  event_boost: "Event boost",
  digital_product: "Digital product",
  politician_profile_claim: "Politician page claim",
};
const nameOf = (type: string | null) => NAMES[type || ""] || (type || "Payment").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const STATUS: Record<string, { label: string; style: string }> = {
  completed: { label: "Paid", style: "text-primary" },
  failed: { label: "Not paid", style: "text-destructive" },
};

interface PaymentRow { id: string; amount: number; package_type: string | null; payment_status: string | null; mpesa_code: string | null; created_at: string | null }

const CreditsPage = () => {
  const { user } = useAuth();
  const { data: config } = useSiteConfig();
  const [balance, setBalance] = useState<number | null>(null);
  const [payments, setPayments] = useState<PaymentRow[] | null>(null);
  const [amount, setAmount] = useState(300);
  const [phone, setPhone] = useState("");
  const [waiting, setWaiting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const [credits, paid] = await Promise.all([
      supabase.from("credits").select("balance").eq("user_id", user.id).maybeSingle(),
      supabase.from("payments").select("id,amount,package_type,payment_status,mpesa_code,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    ]);
    setBalance(credits.data?.balance ?? 0);
    setPayments((paid.data || []) as PaymentRow[]);
  }, [user]);

  useEffect(() => {
    load();
    myPhone().then((saved) => setPhone((typed) => typed || saved));
  }, [load]);

  const buy = async (e: FormEvent) => {
    e.preventDefault();
    if (phone.replace(/\D/g, "").length < 9) { toast.error("Enter the M-Pesa number that will pay"); return; }
    setWaiting(true);
    try {
      const { transaction_id } = await initiatePayment({ phone, amount, package_type: "credits", user_id: user!.id });
      toast("Check your phone", { description: "Enter your M-Pesa PIN to finish." });
      const status = await waitForPayment(transaction_id);
      if (status === "completed") toast.success(`${amount} credits added`);
      else if (status === "failed") toast.error("The payment did not go through", { description: "You were not charged. You can try again." });
      else toast("Still waiting for M-Pesa", { description: "If you paid, your credits will show here shortly." });
      load();
    } catch (err) {
      toast.error("The payment did not start", { description: (err as Error).message });
    }
    setWaiting(false);
  };

  const uses = [
    { name: "Fast bump", price: getPrice(config, "boost_bump_price", 49), text: "Your ad moves back to the top of its category once." },
    { name: "Silver ad", price: getPrice(config, "boost_silver_price", 299), text: "Promoted label and a higher place in results for 7 days." },
    { name: "Gold ad", price: getPrice(config, "boost_gold_price", 599), text: "Featured label and the top places for 14 days." },
  ];

  return (
    <AccountLayout title="Credits and payments" line="One credit is one shilling off a Silver, Gold or bumped ad. Posting an ad is always free.">
      <div className="grid gap-8 xl:grid-cols-[1.15fr_1fr] xl:gap-12">
        <form onSubmit={buy} className="rounded-2xl border border-border bg-card p-5 md:p-7">
          <p className="text-base text-muted-foreground">You have</p>
          <p className="font-heading text-[40px] font-bold leading-tight tracking-tight text-foreground">{balance === null ? "…" : balance.toLocaleString()} <span className="text-xl">credits</span></p>

          <fieldset className="mt-6">
            <legend className="text-sm font-semibold text-foreground">Add credits</legend>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {BUNDLES.map((b) => (
                <button
                  key={b}
                  type="button"
                  aria-pressed={amount === b}
                  onClick={() => setAmount(b)}
                  className={`min-h-[68px] rounded-xl border px-3 text-left transition-colors ${amount === b ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"}`}
                >
                  <span className="block font-heading text-xl font-bold leading-tight text-foreground">{b}</span>
                  <span className="block text-sm text-muted-foreground">KSh {b}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-5">
            <Label htmlFor="credit-phone">M-Pesa number</Label>
            <Input id="credit-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
          <Button type="submit" disabled={waiting} className="mt-5 h-12 w-full text-base font-bold">
            {waiting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Waiting for M-Pesa</> : `Pay KSh ${amount}`}
          </Button>
        </form>

        <section>
          <h2 className="font-heading text-xl font-bold text-foreground">What credits pay for</h2>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {uses.map((u) => (
              <li key={u.name} className="flex items-start justify-between gap-5 py-4">
                <div>
                  <p className="font-semibold text-foreground">{u.name}</p>
                  <p className="mt-0.5 text-[15px] leading-relaxed text-muted-foreground">{u.text}</p>
                </div>
                <p className="shrink-0 font-heading font-bold text-foreground">KSh {u.price}</p>
              </li>
            ))}
          </ul>
          <Link to="/my-ads" className="mt-4 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline">Choose an ad to promote</Link>
        </section>
      </div>

      <h2 className="mt-10 font-heading text-xl font-bold text-foreground">Payment history</h2>
      {payments?.length ? (
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {payments.map((p) => {
            const status = STATUS[p.payment_status || ""] || { label: "Waiting", style: "text-muted-foreground" };
            return (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{nameOf(p.package_type)}</p>
                  <p className="text-sm text-muted-foreground">
                    {p.created_at && new Date(p.created_at).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
                    {p.mpesa_code && `, M-Pesa ${p.mpesa_code}`}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold tabular-nums text-foreground">KSh {Number(p.amount).toLocaleString()}</p>
                  <p className={`text-sm ${status.style}`}>{status.label}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-base text-muted-foreground">{payments ? "Nothing paid yet. Every M-Pesa payment you make on KenyaAdvert is listed here." : "Loading…"}</p>
      )}
    </AccountLayout>
  );
};

export default CreditsPage;
