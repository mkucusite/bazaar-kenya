import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AccountLayout from "@/components/account/AccountLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { myPhone } from "@/lib/my-phone";
import { toast } from "sonner";

const Section = ({ title, line, children }: { title: string; line: string; children: ReactNode }) => (
  <section className="grid gap-5 border-t border-border py-8 md:grid-cols-[1fr_1.5fr] md:gap-12">
    <div>
      <h2 className="font-heading text-lg font-bold text-foreground">{title}</h2>
      <p className="mt-1 max-w-sm text-pretty text-[15px] leading-relaxed text-muted-foreground">{line}</p>
    </div>
    {children}
  </section>
);

const SettingsPage = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"profile" | "password" | "delete" | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [confirmText, setConfirmText] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle().then(({ data }) => setName(data?.full_name || ""));
    myPhone().then(setPhone);
  }, [user]);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setBusy("profile");
    const { error } = await supabase.from("profiles").update({ full_name: name.trim(), phone: phone.trim() || null }).eq("id", user!.id);
    if (!error) await supabase.auth.updateUser({ data: { full_name: name.trim() } });
    setBusy(null);
    if (error) toast.error("Your details were not saved", { description: error.message });
    else toast.success("Details saved");
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { toast.error("Use at least 8 characters"); return; }
    if (password !== again) { toast.error("The two passwords are not the same"); return; }
    setBusy("password");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(null);
    if (error) { toast.error("The password was not changed", { description: error.message }); return; }
    setPassword(""); setAgain("");
    toast.success("Password changed");
  };

  const deleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (confirmText !== "DELETE") return;
    setBusy("delete");
    const { error } = await supabase.rpc("delete_my_account" as any);
    setBusy(null);
    if (error) { toast.error("Your account was not deleted", { description: error.message }); return; }
    await signOut();
    navigate("/", { replace: true });
    toast.success("Your account is deleted");
  };

  return (
    <AccountLayout title="Settings">
      <Section title="Your details" line="Your name shows on your shop page and in chats. Your phone number here stays private; each ad has its own contact number.">
        <form onSubmit={saveProfile} className="space-y-4">
          <div>
            <Label htmlFor="set-name">Name</Label>
            <Input id="set-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
          <div>
            <Label htmlFor="set-phone">Phone</Label>
            <Input id="set-phone" type="tel" autoComplete="tel" placeholder="0712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Email</p>
            <p className="mt-1.5 break-all text-base text-muted-foreground">{user?.email}</p>
          </div>
          <Button type="submit" disabled={busy === "profile" || !name.trim()} className="h-12 px-6 font-bold">{busy === "profile" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save details</Button>
        </form>
      </Section>

      <Section title="Password" line="At least 8 characters. Use one that you do not use anywhere else.">
        <form onSubmit={savePassword} className="space-y-4">
          <input type="hidden" autoComplete="username" value={user?.email || ""} readOnly />
          <div>
            <Label htmlFor="set-pw">New password</Label>
            <Input id="set-pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
          <div>
            <Label htmlFor="set-pw2">Type it again</Label>
            <Input id="set-pw2" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
          <Button type="submit" variant="outline" disabled={busy === "password" || !password || !again} className="h-12 px-6 font-bold">{busy === "password" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Change password</Button>
        </form>
      </Section>

      <Section title="Delete account" line="This removes your ads, chats, saved ads, events, business page and unused credits. It cannot be undone.">
        <form onSubmit={deleteAccount} className="space-y-4">
          <div>
            <Label htmlFor="set-delete">Type DELETE to confirm</Label>
            <Input id="set-delete" autoComplete="off" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
          <Button type="submit" variant="destructive" disabled={confirmText !== "DELETE" || busy === "delete"} className="h-12 px-6 font-bold">{busy === "delete" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Delete my account</Button>
        </form>
      </Section>
    </AccountLayout>
  );
};

export default SettingsPage;
