import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { myPhone } from "@/lib/my-phone";
import { initiatePayment, waitForPayment, type InitiatePaymentInput } from "@/lib/payments";

export interface PayOption { amount: number; name?: string; text: string }

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What is being paid for. */
  item?: string;
  options: PayOption[];
  /** Everything the server needs besides the phone and the amount. */
  purchase: Omit<InitiatePaymentInput, "phone" | "amount">;
  done: string;
  onPaid?: () => void;
  children?: ReactNode;
}

/** Choose an amount, type a number, approve on the phone. Used for everything sold by M-Pesa except ad boosts, which also take credits. */
const PayDialog = ({ open, onOpenChange, title, item, options, purchase, done, onPaid, children }: Props) => {
  const { user } = useAuth();
  const [amount, setAmount] = useState(options[0]?.amount || 0);
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState<"idle" | "sending" | "waiting" | "failed">("idle");
  const alive = useRef(true);
  const busy = step === "sending" || step === "waiting";

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!open) return;
    setStep("idle");
    setAmount(options[0]?.amount || 0);
    if (user) myPhone().then((saved) => { if (saved) setPhone((p) => p || saved); });
    // Options are fixed while the dialog is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user]);

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.replace(/\D/g, "").length < 9) { toast.error("Enter your M-Pesa number"); return; }
    setStep("sending");
    try {
      const sent = await initiatePayment({ ...purchase, phone: phone.trim(), amount, user_id: user?.id });
      if (alive.current) setStep("waiting");
      const status = sent.status === "completed" ? "completed" : await waitForPayment(sent.transaction_id);
      if (status !== "completed") throw new Error(status === "failed" ? "The payment did not go through. You were not charged." : "M-Pesa has not confirmed yet. If you paid, it starts by itself once they do.");
      toast.success(done);
      onPaid?.();
      onOpenChange(false);
    } catch (err) {
      if (alive.current) setStep("failed");
      toast.error((err as Error)?.message || "The payment did not start");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{title}</DialogTitle>
          <DialogDescription className="line-clamp-2 text-base">{item}</DialogDescription>
        </DialogHeader>
        <form onSubmit={pay} className="space-y-4">
          {children}
          <div className="space-y-2.5" role="radiogroup" aria-label="Amount">
            {options.map((o) => {
              const on = o.amount === amount;
              return (
                <button key={o.amount} type="button" role="radio" aria-checked={on} disabled={busy} onClick={() => setAmount(o.amount)} className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-colors disabled:opacity-60 ${on ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}>
                  <span className={`mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 ${on ? "border-[6px] border-primary" : "border-muted-foreground/50"}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-heading text-lg font-bold leading-tight text-foreground">{o.name ? `${o.name}, ` : ""}KSh {o.amount.toLocaleString()}</span>
                    <span className="mt-1 block text-[15px] leading-relaxed text-muted-foreground">{o.text}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div>
            <Label htmlFor="pay-phone">M-Pesa number</Label>
            <Input id="pay-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678" className="mt-1.5 h-12 text-base" disabled={busy} />
          </div>
          {step === "waiting" && <p role="status" className="text-[15px] text-muted-foreground">Enter your M-Pesa PIN on your phone. Keep this page open.</p>}
          <Button type="submit" disabled={busy || !amount} className="h-14 w-full text-base font-bold">{busy && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}{step === "waiting" ? "Waiting for M-Pesa" : `Pay KSh ${amount.toLocaleString()}`}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default PayDialog;
