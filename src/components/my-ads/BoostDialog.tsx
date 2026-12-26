import { useState, useEffect } from "react";
import { Crown, Loader2, Coins, Phone, Sparkles, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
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
  bump: {
    label: "Fast Bump",
    icon: "⚡",
    perks: ["Instant top-of-category bump", "Fresh timestamp", "Fast buyer inquiries"],
  },
  silver: {
    label: "Silver",
    icon: "🥈",
    perks: ["Priority listing", "Silver badge", "7-day boost"],
  },
  gold: {
    label: "Gold",
    icon: "🥇",
    perks: ["Top placement", "Gold badge", "14-day boost", "Featured section"],
  },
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
    supabase
      .from("profiles")
      .select("phone")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.phone) setPhone(data.phone);
      });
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

  return (
    <Sheet open={open} onOpenChange={(v) => {
      
      onOpenChange(v);
    }}>
      <SheetContent side="bottom" className="rounded-t-3xl max-h-[90vh] overflow-y-auto pb-8 px-4">
        <SheetHeader className="text-left pb-2">
          <SheetTitle className="flex items-center gap-2 text-base sm:text-lg break-words">
            <Crown className={`w-5 h-5 ${selectedTier === "gold" ? "text-yellow-500" : "text-muted-foreground"}`} />
            Boost Your Ad
          </SheetTitle>
          <SheetDescription className="text-sm">
            Upgrade <span className="font-medium text-foreground">"{ad?.title}"</span> for more visibility
          </SheetDescription>
        </SheetHeader>

        {/* Tier selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
          {(["bump", "silver", "gold"] as const).map((t) => {
            const tc = tierMeta[t];
            const tcPrice = t === "gold" ? boostGoldPrice : t === "silver" ? boostSilverPrice : boostBumpPrice;
            const isSelected = selectedTier === t;
            const isDisabled = (ad?.badge === "gold" && t !== "bump") || (ad?.badge === "silver" && t === "silver");
            return (
              <button
                key={t}
                onClick={() => {
                  if (isProcessing) return;
                  setSelectedTier(t);
                }}
                disabled={isDisabled}
                className={`relative rounded-2xl border-2 p-3 text-left transition-all ${
                  isDisabled
                    ? "opacity-40 cursor-not-allowed border-border/40 bg-muted/30"
                    : isSelected
                      ? t === "gold"
                        ? "border-yellow-400 bg-yellow-50/50 dark:bg-yellow-950/20 shadow-sm"
                        : t === "silver"
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-amber-500 bg-amber-500/5 shadow-sm"
                      : "border-border/60 bg-card hover:border-border"
                }`}
              >
                {isSelected && (
                  <div className="absolute -top-2 -right-2">
                    <CheckCircle2 className={`w-5 h-5 ${t === "gold" ? "text-yellow-500" : t === "bump" ? "text-amber-500" : "text-primary"}`} />
                  </div>
                )}
                <span className="text-2xl">{tc.icon}</span>
                <p className="font-heading font-bold text-foreground mt-1 text-sm">{tc.label}</p>
                <p className="text-base font-bold text-primary">KSh {tcPrice}</p>
                <ul className="mt-2 space-y-1">
                  {tc.perks.map((p) => (
                    <li key={p} className="text-xs text-muted-foreground flex items-center gap-1 leading-tight">
                      <Sparkles className="w-2.5 h-2.5 text-primary/60 flex-shrink-0" /> {p}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        {/* Credits section - always visible */}
        <div className="mt-5 rounded-xl border border-border/60 bg-muted/30 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Credits Balance</span>
            </div>
            <span className="text-sm font-bold text-foreground">{creditsBalance}</span>
          </div>

          {creditsBalance > 0 ? (
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/40">
              <span className="text-sm text-muted-foreground">
                Apply {discount} credit{discount !== 1 ? "s" : ""} (−KSh {discount})
              </span>
              <Switch checked={useCredits} onCheckedChange={setUseCredits} disabled={isProcessing} />
            </div>
          ) : (
            <p className="text-xs text-muted-foreground mt-2">No credits available. You can buy credits from the Credits page.</p>
          )}
        </div>

        {/* Price summary */}
        <div className="mt-4 flex items-center justify-between px-1">
          <span className="text-sm text-muted-foreground">Total to pay</span>
          <div className="text-right">
            {discount > 0 && (
              <span className="text-xs text-muted-foreground line-through mr-2">KSh {tierPrice}</span>
            )}
            <span className="text-xl font-bold text-foreground">
              {finalPrice > 0 ? `KSh ${finalPrice}` : "Free"}
            </span>
          </div>
        </div>

        {/* Phone input for M-Pesa (only if payment needed) */}
        {finalPrice > 0 && (
          <div className="mt-4">
            <label className="text-sm font-medium text-foreground mb-1.5 block">M-Pesa Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0712345678"
                className="pl-10 h-12"
                disabled={isProcessing}
              />
            </div>
          </div>
        )}

        {/* Status indicators */}
        {payState === "polling" && (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-primary/5 border border-primary/20 p-3">
            <Loader2 className="w-5 h-5 animate-spin text-primary flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">Waiting for M-Pesa confirmation…</p>
              <p className="text-xs text-muted-foreground">Enter your PIN on your phone</p>
            </div>
          </div>
        )}

        {payState === "success" && (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 p-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
            <p className="text-sm font-medium text-green-700 dark:text-green-400">Payment confirmed! Boosting your ad…</p>
          </div>
        )}

        {payState === "failed" && (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-destructive/5 border border-destructive/20 p-3">
            <XCircle className="w-5 h-5 text-destructive flex-shrink-0" />
            <p className="text-sm font-medium text-destructive">Payment was not completed. Try again.</p>
          </div>
        )}

        {/* Action button */}
        <Button
          onClick={handleBoost}
          disabled={isProcessing || payState === "success"}
          className={`w-full h-12 mt-5 text-base font-semibold ${
            selectedTier === "gold"
              ? "bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-white"
              : ""
          }`}
          size="lg"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              {payState === "polling" ? "Waiting for payment…" : "Processing…"}
            </>
          ) : payState === "failed" ? (
            "Try Again"
          ) : (
            <>
              <Crown className="w-4 h-4 mr-2" />
              {finalPrice > 0 ? `Pay KSh ${finalPrice} via M-Pesa` : `Boost to ${meta.label}`}
            </>
          )}
        </Button>
      </SheetContent>
    </Sheet>
  );
};

export default BoostDialog;
