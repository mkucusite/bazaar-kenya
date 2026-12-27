import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { day, Empty, ksh, Loading, Panel, Pill, Row, Rows, Tabs, useConfirm, type Tone } from "./kit";

const db = supabase as any;
const STATUS: Record<string, [string, Tone]> = {
  active: ["Live", "good"], pending_payment: ["Not paid yet", "wait"], payment_failed: ["Payment failed", "bad"],
  paused: ["Paused", "plain"], expired: ["Ended", "plain"], cancelled: ["Cancelled", "plain"],
};
type Filter = "all" | "business" | "politics" | "unpaid";
const FITS: Record<Filter, (c: any) => boolean> = {
  all: () => true,
  business: (c) => c.category !== "politician",
  politics: (c) => c.category === "politician",
  unpaid: (c) => ["pending_payment", "payment_failed"].includes(c.status),
};

const AdminCampaigns = () => {
  const [items, setItems] = useState<any[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const { ask, dialog } = useConfirm();

  useEffect(() => {
    db.from("banner_campaigns").select("id,slug,business_name,category,package_type,running_position,party_name,county,banner_image,status,amount_paid,impressions,clicks,votes_count,is_hidden_by_report,ends_at,created_at")
      .order("created_at", { ascending: false }).limit(500)
      .then(({ data, error }: any) => { if (error) toast({ title: "Could not load campaigns", description: error.message, variant: "destructive" }); setItems(data || []); });
  }, []);

  const save = async (id: string, patch: Record<string, unknown> | null, done: string) => {
    const query = patch ? db.from("banner_campaigns").update(patch) : db.from("banner_campaigns").delete();
    const { data, error } = await query.eq("id", id).select("id");
    if (error || !data?.length) { toast({ title: "Not saved", description: error?.message || "The database refused the change.", variant: "destructive" }); return; }
    setItems((list) => patch ? (list || []).map((c) => (c.id === id ? { ...c, ...patch } : c)) : (list || []).filter((c) => c.id !== id));
    toast({ title: done });
  };

  const shown = (items || []).filter(FITS[filter]);
  return (
    <div className="space-y-4">
      <Tabs value={filter} onChange={(v) => setFilter(v)} items={[{ id: "all", label: "All" }, { id: "business", label: "Business banners" }, { id: "politics", label: "Politics" }, { id: "unpaid", label: "Not paid", count: (items || []).filter(FITS.unpaid).length }]} />
      <Panel>
        {!items ? <Loading /> : !shown.length ? <Empty>No campaigns here yet.</Empty> : (
          <Rows>
            {shown.map((c) => {
              const [label, tone] = c.is_hidden_by_report ? ["Hidden", "bad"] as [string, Tone] : STATUS[c.status] || [c.status, "plain" as Tone];
              const politics = c.category === "politician";
              return (
                <Row key={c.id} image={c.banner_image || null} title={c.business_name} pills={<><Pill tone={tone}>{label}</Pill>{politics && <Pill>Politics</Pill>}</>}
                  facts={[politics && [c.running_position, c.party_name, c.county].filter(Boolean).join(", "), Number(c.amount_paid) > 0 ? `${ksh(c.amount_paid)} paid` : "Nothing paid", `${c.impressions || 0} views`, politics ? `${c.votes_count || 0} votes` : `${c.clicks || 0} clicks`, c.ends_at ? `Ends ${day(c.ends_at)}` : day(c.created_at)]}>
                  <Button asChild variant="outline" size="sm" className="h-9"><a href={`/${politics ? "politics" : "banners"}/${c.slug || c.id}`} target="_blank" rel="noopener noreferrer">Open</a></Button>
                  {c.status === "active" && <Button variant="outline" size="sm" className="h-9" onClick={() => save(c.id, { status: "paused" }, "Campaign paused")}>Pause</Button>}
                  {c.status === "paused" && <Button variant="outline" size="sm" className="h-9" onClick={() => save(c.id, { status: "active" }, "Campaign is live")}>Resume</Button>}
                  {FITS.unpaid(c) && <Button variant="outline" size="sm" className="h-9" onClick={() => ask({ title: "Put this campaign live without a payment here?", text: `"${c.business_name}" has not been paid for on the site. Do this only if they paid you another way.`, button: "Put live", run: () => save(c.id, { status: "active" }, "Campaign is live") })}>Put live</Button>}
                  <Button variant="outline" size="sm" className="h-9 text-destructive hover:text-destructive" onClick={() => ask({ title: "Delete this campaign?", text: `"${c.business_name}" will be removed for good, with its views and votes. This cannot be undone.`, button: "Delete", run: () => save(c.id, null, "Deleted") })}>Delete</Button>
                </Row>
              );
            })}
          </Rows>
        )}
      </Panel>
      {dialog}
    </div>
  );
};

export default AdminCampaigns;
