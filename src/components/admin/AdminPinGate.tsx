import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const OPEN_KEY = "ka_admin_open";
const ERRORS: Record<string, string> = {
  wrong: "That PIN is not right.",
  locked: "Too many wrong tries. Wait 15 minutes, then try again.",
};
const db = supabase as any;

/** The PIN is checked by the database. It is never written in the site's code. */
const AdminPinGate = ({ userId, children }: { userId: string; children: ReactNode }) => {
  const [open, setOpen] = useState(() => sessionStorage.getItem(OPEN_KEY) === userId);
  const [ready, setReady] = useState<boolean | null>(null);
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) return;
    db.rpc("admin_pin_ready").then(({ data, error: e }: any) => {
      if (e) setError("The PIN check could not be reached. Reload the page.");
      setReady(e ? true : Boolean(data));
    });
  }, [open]);

  if (open) return <>{children}</>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready && pin !== again) { setError("The two PINs are different."); return; }
    setBusy(true);
    const { data, error: e2 } = ready ? await db.rpc("check_admin_pin", { p_pin: pin }) : await db.rpc("set_admin_pin", { p_new: pin });
    setBusy(false);
    if (data === "ok") { sessionStorage.setItem(OPEN_KEY, userId); setOpen(true); return; }
    setPin(""); setAgain("");
    setError(e2?.message || ERRORS[data] || "Try again.");
  };

  const field = (label: string, value: string, set: (v: string) => void, focus = false) => (
    <label className="block text-left text-sm font-semibold text-foreground">
      {label}
      <Input type="password" inputMode="numeric" autoComplete="off" autoFocus={focus} maxLength={10} value={value}
        onChange={(e) => { set(e.target.value.replace(/\D/g, "")); setError(""); }}
        className="mt-1.5 h-12 text-center text-xl tracking-[0.3em]" />
    </label>
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-6 text-center">
        <LockKeyhole className="mx-auto h-9 w-9 text-primary" />
        <div>
          <h1 className="font-heading text-xl font-bold text-foreground">{ready === false ? "Choose your admin PIN" : "Enter your admin PIN"}</h1>
          {ready === false && <p className="mt-1 text-sm text-muted-foreground">Use 6 to 10 numbers, and not the old PIN: that one was visible in the site's public code.</p>}
        </div>
        {ready === null ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /> : (
          <>
            {field("PIN", pin, setPin, true)}
            {!ready && field("Same PIN again", again, setAgain)}
            {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
            <Button type="submit" disabled={busy || pin.length < (ready ? 1 : 6)} className="h-11 w-full text-[15px]">{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{ready ? "Open admin" : "Save PIN"}</Button>
          </>
        )}
      </form>
    </main>
  );
};

export default AdminPinGate;
