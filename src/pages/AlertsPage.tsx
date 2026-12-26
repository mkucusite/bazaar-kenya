import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Trash2 } from "lucide-react";
import AccountLayout from "@/components/account/AccountLayout";
import Loading from "@/components/account/Loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { CATEGORIES, KENYA_COUNTIES } from "@/data/mockData";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { toast } from "sonner";

const selectClass = "mt-1.5 h-12 w-full rounded-lg border border-input bg-background px-3 text-base";

const AlertsPage = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<Tables<"alerts">[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [county, setCounty] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.from("alerts").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).then(({ data, error }) => {
      if (error) toast.error("Your alerts could not load. Please refresh.");
      setAlerts(data || []);
      setLoading(false);
    });
  }, [user]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !keyword.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from("alerts").insert({ user_id: user.id, keyword: keyword.trim(), category: category || null, county: county || null }).select().single();
    setSaving(false);
    if (error) { toast.error("The alert was not saved", { description: error.message }); return; }
    setAlerts((list) => [data, ...list]);
    setKeyword(""); setCategory(""); setCounty("");
    toast.success("Alert is on");
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("alerts").delete().eq("id", id);
    if (error) { toast.error("The alert was not removed"); return; }
    setAlerts((list) => list.filter((a) => a.id !== id));
  };

  const setOn = async (id: string, on: boolean) => {
    const { error } = await supabase.from("alerts").update({ is_active: on }).eq("id", id);
    if (error) { toast.error("The alert was not changed"); return; }
    setAlerts((list) => list.map((a) => (a.id === id ? { ...a, is_active: on } : a)));
  };

  return (
    <AccountLayout title="Search alerts" line="Tell us what you want. When someone posts it, you get a notification here on the site.">
      <form onSubmit={create} className="rounded-2xl border border-border bg-card p-5 md:p-7">
        <div className="grid gap-4 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Label htmlFor="alert-word">What are you looking for?</Label>
            <Input id="alert-word" placeholder="Toyota Vitz" value={keyword} maxLength={80} onChange={(e) => setKeyword(e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
          <div>
            <Label htmlFor="alert-category">Category</Label>
            <select id="alert-category" value={category} onChange={(e) => setCategory(e.target.value)} className={selectClass}>
              <option value="">Any category</option>
              {CATEGORIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <Label htmlFor="alert-county">County</Label>
            <select id="alert-county" value={county} onChange={(e) => setCounty(e.target.value)} className={selectClass}>
              <option value="">All of Kenya</option>
              {KENYA_COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <Button type="submit" disabled={!keyword.trim() || saving} className="mt-5 h-12 px-6 font-bold">
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create alert
        </Button>
      </form>

      <h2 className="mt-9 font-heading text-xl font-bold text-foreground">Your alerts</h2>
      {loading ? <Loading /> : alerts.length === 0 ? (
        <p className="mt-2 text-base text-muted-foreground">None yet. Keep the words short: "iPhone 13" finds more than a full sentence.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {alerts.map((a) => (
            <li key={a.id} className="flex items-center gap-4 py-3.5">
              <div className={`min-w-0 flex-1 ${a.is_active === false ? "opacity-55" : ""}`}>
                <p className="truncate font-semibold text-foreground">{a.keyword}</p>
                <p className="text-sm text-muted-foreground">{[a.category || "Any category", a.county || "All of Kenya"].join(", ")}</p>
              </div>
              <Switch checked={a.is_active !== false} onCheckedChange={(on) => setOn(a.id, on)} aria-label={`Alert for ${a.keyword}`} />
              <button type="button" onClick={() => remove(a.id)} aria-label={`Delete alert for ${a.keyword}`} className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                <Trash2 className="h-[18px] w-[18px]" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </AccountLayout>
  );
};

export default AlertsPage;
