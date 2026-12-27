import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Empty, Loading, Panel, Pill, Row, Rows, when } from "./kit";

const db = supabase as any;
type Kind = "ad" | "event" | "campaign";
interface Report { reason: string; status: string; created_at: string; item: any }
export interface ReportedItem { kind: Kind; id: string; name: string; path: string; hidden: boolean; reasons: string[]; last: string }

/** Several people can report one item. Staff decide once per item. */
export const groupReports = (kind: Kind, reports: Report[]): ReportedItem[] => {
  const items = new Map<string, ReportedItem>();
  for (const r of reports) {
    if (!r.item || r.status === "resolved") continue;
    const found = items.get(r.item.id);
    if (found) { found.reasons.push(r.reason); if (r.created_at > found.last) found.last = r.created_at; continue; }
    const area = kind === "ad" ? "ads" : kind === "event" ? "events" : r.item.category === "politician" ? "politics" : "banners";
    items.set(r.item.id, { kind, id: r.item.id, name: r.item.title || r.item.business_name, path: `/${area}/${r.item.slug || r.item.id}`, hidden: !!r.item.is_hidden_by_report, reasons: [r.reason], last: r.created_at });
  }
  return [...items.values()];
};

export const loadReports = async (): Promise<ReportedItem[]> => {
  const open = (table: string, item: string) => db.from(table).select(`reason,status,created_at,item:${item}`).neq("status", "resolved").order("created_at", { ascending: false }).limit(200);
  const answers = await Promise.all([
    open("ad_reports", "ads(id,slug,title,is_hidden_by_report)"),
    open("event_reports", "events(id,slug,title,is_hidden_by_report)"),
    open("banner_reports", "banner_campaigns(id,slug,business_name,category,is_hidden_by_report)"),
  ]);
  const failed = answers.find((a: any) => a.error);
  if (failed) throw new Error(failed.error.message);
  return (["ad", "event", "campaign"] as Kind[]).flatMap((kind, i) => groupReports(kind, answers[i].data || [])).sort((a, b) => b.last.localeCompare(a.last));
};

const AdminReports = () => {
  const [items, setItems] = useState<ReportedItem[] | null>(null);
  const [busy, setBusy] = useState("");
  const load = useCallback(() => loadReports().then(setItems, (e) => { setItems([]); toast({ title: "Could not load reports", description: e.message, variant: "destructive" }); }), []);
  useEffect(() => { load(); }, [load]);

  const decide = async (item: ReportedItem, restore: boolean) => {
    setBusy(item.id);
    const { error } = await db.rpc("admin_decide_report", { p_kind: item.kind, p_item: item.id, p_restore: restore });
    setBusy("");
    if (error) { toast({ title: "Not saved", description: error.message, variant: "destructive" }); return; }
    toast({ title: restore ? "Back on the site" : "Kept off the site" });
    await load();
  };

  return (
    <Panel title="Waiting for your decision" note="The first report takes an item off the site. It stays off until you decide here.">
      {!items ? <Loading /> : !items.length ? <Empty>No open reports.</Empty> : (
        <Rows>
          {items.map((r) => (
            <Row key={r.kind + r.id} title={r.name} pills={<><Pill>{r.kind === "ad" ? "Ad" : r.kind === "event" ? "Event" : "Campaign"}</Pill>{r.reasons.length > 1 && <Pill tone="bad">{r.reasons.length} reports</Pill>}</>}
              facts={[[...new Set(r.reasons)].join("; "), when(r.last)]}>
              <Button asChild variant="outline" size="sm" className="h-9"><a href={r.path} target="_blank" rel="noopener noreferrer">Open</a></Button>
              <Button variant="outline" size="sm" className="h-9" disabled={busy === r.id} onClick={() => decide(r, true)}>Put back online</Button>
              <Button variant="outline" size="sm" className="h-9 text-destructive hover:text-destructive" disabled={busy === r.id} onClick={() => decide(r, false)}>Keep off</Button>
            </Row>
          ))}
        </Rows>
      )}
    </Panel>
  );
};

export default AdminReports;
