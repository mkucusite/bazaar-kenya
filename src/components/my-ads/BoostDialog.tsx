import { myPhone } from "@/lib/my-phone";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { initiatePayment, waitForPayment } from "@/lib/payments";
import type { ManagedAd } from "./types";
import { useSiteConfig, getPrice } from "@/hooks/use-site-config";

interface BoostDialogProps {
  open: boolean;
  ad: ManagedAd | null;
  tier: "bump" | "silver" | "gold";
  onOpenChange: (open: boolean) => void;
  onBoosted: (ad: ManagedAd) => void;
}

const tierMeta = {
  bump: { label: "Fast bump", text: "Moves back to the top of its category once, as if just posted." },
  silver: { label: "Silver", text: "Promoted label and a higher place in results for 7 days." },
  gold: { label: "Gold", text: "Featured label and the top places for 14 days." },
};

type PayState = "idle" | "paying" | "polling" | "success" | "failed";

const BoostDialog = ({ open, ad, tier, onOpenChange, onBoosted }: BoostDialogProps) => {
  const { user } = useAuth();
  const { data: siteConfig } = useSiteConfig();
  const [creditsBalance, setCreditsBalance] = useState(0);
  const [useCredits, setUseCredits] = useState(false);
  const [phone, setPhone] = useState("");
  const [payState, setPayState] = useState<PayState>("idle");
  const [selectedTier, setSelectedTier] = useState<"bump" | "silver" | "gold">(tier);

  const boostBumpPrice = getPrice(siteConfig, "boost_bump_price", 49);
  const boostSilverPrice = getPrice(siteConfig, "boost_silver_price", 299);
  const boostGoldPrice = getPrice(siteConfig, "boost_gold_price", 599);
  const tierPrice = selectedTier === "gold" ? boostGoldPrice : selectedTier === "silver" ? boostSilverPrice : boostBumpPrice;
  const meta = tierMeta[selectedTier];
  const discount = useCredits ? Math.min(creditsBalance, tierPrice) : 0;
  const finalPrice = tierPrice - discount;

  useEffect(() => {
    setSelectedTier(tier);
  }, [tier]);

  useEffect(() => {
    if (!open) {
      setPayState("idle");
      setUseCredits(false);
      return;
    }
    if (!user) return;

    // Fetch credits
    supabase
      .from("credits")
      .select("balance")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setCreditsBalance(data?.balance ?? 0));

    // Fetch phone from profile
    myPhone().then((saved) => { if (saved) setPhone(saved); });
  }, [open, user]);

  const handleBoost = async () => {
    if (!ad || !user) return;

    if (finalPrice > 0 && phone.trim().length < 9) {
      toast({ title: "Enter a valid M-Pesa phone number", variant: "destructive" });
      return;
    }

    setPayState("paying");

    try {
      const result = await initiatePayment({
        phone: phone.trim() || "0700000000",
        amount: finalPrice,
        credits_used: discount,
        package_type: selectedTier,
        ad_id: ad.id,
        user_id: user.id,
      });

      if (!result?.success) {
        throw new Error(result?.error || "Payment initiation failed");
      }

      if (result.status !== "completed") {
        toast({ title: "Check your phone", description: "Enter your M-Pesa PIN to finish." });
        setPayState("polling");
        const status = await waitForPayment(result.transaction_id);
        if (status !== "completed") {
          setPayState("failed");
          toast({
            title: status === "failed" ? "Payment failed" : "Still waiting for M-Pesa",
            description: status === "failed" ? "You were not charged." : "If you paid, the boost starts by itself once M-Pesa confirms.",
            variant: "destructive",
          });
          return;
        }
      }

      setPayState("success");
      toast({ title: `${meta.label} is on` });
      const { data: updatedAd } = await supabase.from("ads").select("*").eq("id", ad.id).single();
      if (updatedAd) onBoosted(updatedAd as ManagedAd);
      onOpenChange(false);
    } catch (err: any) {
      setPayState("failed");
      toast({ title: "Payment error", description: err?.message || "Something went wrong", variant: "destructive" });
    }
  };

  const isProcessing = payState === "paying" || payState === "polling";

  const tiers = [
    { id: "bump" as const, price: boostBumpPrice },
    { id: "silver" as const, price: boostSilverPrice },
    { id: "gold" as const, price: boostGoldPrice },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Promote this ad</DialogTitle>
          <DialogDescription className="line-clamp-1 text-base">{ad?.title}</DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5" role="radiogroup" aria-label="Kind of promotion">
          {tiers.map(({ id, price }) => {
            const taken = id !== "bump" && (ad?.badge === "gold" || ad?.badge === id);
            const on = selectedTier === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={taken || isProcessing}
                onClick={() => setSelectedTier(id)}
                className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-colors disabled:opacity-50 ${on ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
              >
                <span className={`mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 ${on ? "border-[6px] border-primary" : "border-muted-foreground/50"}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3 font-heading text-lg font-bold leading-tight text-foreground">{tierMeta[id].label} <span className="shrink-0 text-base">KSh {price}</span></span>
                  <span className="mt-1 block text-[15px] leading-relaxed text-muted-foreground">{taken ? "Already on for this ad." : tierMeta[id].text}</span>
                </span>
              </button>
            );
          })}
        </div>

        {creditsBalance > 0 && (
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-base text-foreground">
            Use {Math.min(creditsBalance, tierPrice)} of your {creditsBalance} credits
            <Switch checked={useCredits} onCheckedChange={setUseCredits} disabled={isProcessing} />
          </label>
        )}

        {finalPrice > 0 && (
          <div>
            <Label htmlFor="boost-phone">M-Pesa number</Label>
            <Input id="boost-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678" className="mt-1.5 h-12 text-base" disabled={isProcessing} />
          </div>
        )}

        <p role="status" className={`text-[15px] empty:hidden ${payState === "failed" ? "text-destructive" : "text-muted-foreground"}`}>
          {payState === "polling" ? "Enter your M-Pesa PIN on your phone. We are waiting for the payment." : payState === "failed" ? "The payment did not go through. You can try again." : ""}
        </p>

        <Button onClick={handleBoost} disabled={isProcessing || payState === "success"} className="h-12 w-full text-base font-bold">
          {isProcessing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> {payState === "polling" ? "Waiting for M-Pesa" : "Starting"}</> : finalPrice > 0 ? `Pay KSh ${finalPrice}` : "Use credits"}
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default BoostDialog;
