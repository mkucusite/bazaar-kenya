import { useState, useEffect } from "react";
import SEOHead from "@/components/SEOHead";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CATEGORIES, KENYA_COUNTIES } from "@/data/mockData";
import { toast } from "@/hooks/use-toast";
import { Bell, Plus, Trash2, Loader2 } from "lucide-react";

const AlertsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [county, setCounty] = useState("");

  useEffect(() => {
    if (!user) return;
    const fetchAlerts = async () => {
      const { data } = await supabase.from("alerts").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      setAlerts(data || []);
      setLoading(false);
    };
    fetchAlerts();
  }, [user]);

  if (!user) { navigate(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`); return null; }

  const createAlert = async () => {
    if (!keyword.trim()) return;
    const { data, error } = await supabase.from("alerts").insert({ user_id: user.id, keyword: keyword.trim(), category: category || null, county: county || null } as any).select().single();
    if (!error && data) { setAlerts([data, ...alerts]); setKeyword(""); setCategory(""); setCounty(""); toast({ title: "Alert created!" }); }
  };

  const deleteAlert = async (id: string) => {
    await supabase.from("alerts").delete().eq("id", id);
    setAlerts(alerts.filter((a) => a.id !== id));
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Manage Alerts — Get Notified" description="Set up keyword alerts on KenyaAdvert. Get notified when new ads matching your interests are posted across all 47 counties." canonical="https://www.kenyaadverts.com/alerts" keywords="ad alerts Kenya, notifications KenyaAdvert, keyword alerts classifieds, new listing alerts, price alerts Kenya, deal notifications, saved searches Kenya" />
      <Navbar />
      <div className="container-app py-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight text-foreground md:text-[38px] mb-6">Manage Alerts</h1>
          <div className="bg-card rounded-xl border border-border/60 p-5 mb-8">
            <h3 className="font-heading font-semibold text-sm text-foreground mb-4">Create New Alert</h3>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Keyword</Label>
                <Input placeholder='e.g. "Toyota Vitz Nairobi"' value={keyword} onChange={(e) => setKeyword(e.target.value)} className="mt-1.5 h-10" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Category (optional)</Label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-10 mt-1.5 px-3 rounded-lg border border-input bg-background text-sm">
                    <option value="">Any</option>
                    {CATEGORIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-xs">County (optional)</Label>
                  <select value={county} onChange={(e) => setCounty(e.target.value)} className="w-full h-10 mt-1.5 px-3 rounded-lg border border-input bg-background text-sm">
                    <option value="">Any</option>
                    {KENYA_COUNTIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <Button onClick={createAlert} disabled={!keyword.trim()} className="h-9 text-sm"><Plus className="w-4 h-4 mr-1" /> Create Alert</Button>
            </div>
          </div>
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
          ) : alerts.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-sm">No alerts yet. Create one above.</div>
          ) : (
            <div className="space-y-2">
              {alerts.map((alert) => (
                <div key={alert.id} className="bg-card rounded-xl border border-border/60 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
                      <Bell className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">{alert.keyword}</p>
                      <p className="text-xs text-muted-foreground">{[alert.category, alert.county].filter(Boolean).join(" · ") || "All categories & counties"}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => deleteAlert(alert.id)} className="text-destructive h-8 w-8 p-0"><Trash2 className="w-4 h-4" /></Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default AlertsPage;
