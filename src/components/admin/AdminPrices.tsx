import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { Loading, Panel } from "./kit";

const db = supabase as any;

/** Only prices the payment system really charges. The standard price is what it uses when a box is empty. */
const PRICES = [
  { title: "Ad boosts", items: [
    { key: "boost_bump_price", label: "Bump", standard: 49 },
    { key: "boost_silver_price", label: "Silver", standard: 299 },
    { key: "boost_gold_price", label: "Gold", standard: 599 },
  ] },
  { title: "Advertising packages", items: [
    { key: "campaign_basic_banner_price", label: "Basic banner", standard: 500 },
    { key: "campaign_featured_business_price", label: "Featured business", standard: 1000 },
    { key: "campaign_category_sponsor_price", label: "Category sponsor", standard: 2000 },
  ] },
  { title: "Posting", items: [
    { key: "post_banner_fee", label: "Business banner", standard: 500 },
    { key: "post_politics_fee", label: "Politics campaign", standard: 1000 },
  ] },
];
const SWITCHES = [
  { key: "require_payment_banner", label: "Charge for the first business banner", note: "When this is off, each person's first banner is free.", standard: false },
  { key: "politician_show_website_offer", label: "Offer campaign websites on politician pages", note: "Shows your email under every profile.", standard: true },
  { key: "politician_show_whatsapp", label: "Show your WhatsApp in that offer", note: "", standard: true },
];
const CONTACTS = [
  { key: "politician_contact_email", label: "Email for campaign websites", type: "email" },
  { key: "politician_contact_whatsapp", label: "WhatsApp for campaign websites", type: "tel" },
];
const PRICE_KEYS = PRICES.flatMap((g) => g.items.map((i) => i.key));

export const priceError = (values: Record<string, string>) => {
  const bad = PRICES.flatMap((g) => g.items).find((i) => values[i.key] && !(Number.isInteger(Number(values[i.key])) && Number(values[i.key]) >= 1));
  return bad ? `${bad.label}: enter a whole number, 1 or more, or leave it empty.` : null;
};

const AdminPrices = () => {
  const [saved, setSaved] = useState<Record<string, string> | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const queries = useQueryClient();

  useEffect(() => {
    db.from("site_config").select("key,value").then(({ data, error }: any) => {
      if (error) { toast({ title: "Could not load prices", description: error.message, variant: "destructive" }); return; }
      const map = Object.fromEntries((data || []).map((r: any) => [r.key, PRICE_KEYS.includes(r.key) && r.value === "0" ? "" : r.value]));
      setSaved(map); setValues(map);
    });
  }, []);
  if (!saved) return <Loading />;

  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));
  const changed = Object.keys(values).filter((k) => values[k] !== saved[k]);
  const save = async () => {
    const wrong = priceError(values);
    if (wrong) { toast({ title: "Check the prices", description: wrong, variant: "destructive" }); return; }
    setBusy(true);
    const now = new Date().toISOString();
    const { error } = await db.from("site_config").upsert(changed.map((key) => ({ key, value: values[key].trim(), updated_at: now })), { onConflict: "key" });
    setBusy(false);
    if (error) { toast({ title: "Not saved", description: error.message, variant: "destructive" }); return; }
    setSaved(values);
    queries.invalidateQueries({ queryKey: ["site-config"] });
    toast({ title: "Saved", description: "New prices apply from now." });
  };

  return (
    <div className="space-y-4">
      {PRICES.map((group) => (
        <Panel key={group.title} title={group.title}>
          <div className="grid gap-4 p-4 sm:grid-cols-2 md:p-5 lg:grid-cols-3">
            {group.items.map((i) => (
              <label key={i.key} className="block text-sm font-semibold text-foreground">
                {i.label} (KSh)
                <Input type="number" inputMode="numeric" min={1} value={values[i.key] || ""} placeholder={String(i.standard)} onChange={(e) => set(i.key, e.target.value)} className="mt-1.5 h-11 text-[15px]" />
              </label>
            ))}
          </div>
        </Panel>
      ))}
      <Panel title="Options">
        <ul className="divide-y divide-border">
          {SWITCHES.map((s) => (
            <li key={s.key} className="flex items-center justify-between gap-4 px-4 py-3.5 md:px-5">
              <label htmlFor={s.key} className="text-[15px] font-semibold text-foreground">{s.label}{s.note && <span className="block text-sm font-normal text-muted-foreground">{s.note}</span>}</label>
              <Switch id={s.key} checked={(values[s.key] ?? String(s.standard)) === "true"} onCheckedChange={(on) => set(s.key, String(on))} />
            </li>
          ))}
        </ul>
        <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-2 md:p-5">
          {CONTACTS.map((c) => (
            <label key={c.key} className="block text-sm font-semibold text-foreground">{c.label}
              <Input type={c.type} value={values[c.key] || ""} placeholder="Not changed yet" onChange={(e) => set(c.key, e.target.value)} className="mt-1.5 h-11 text-[15px]" />
            </label>
          ))}
        </div>
      </Panel>
      <Button onClick={save} disabled={busy || !changed.length} className="h-11 px-8 text-[15px]">{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save changes</Button>
    </div>
  );
};

export default AdminPrices;
