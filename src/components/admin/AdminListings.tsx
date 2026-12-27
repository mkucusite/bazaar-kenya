import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { DIRECTORY_KINDS } from "@/lib/directory";
import { day, Empty, ksh, Loading, Panel, Pill, Row, Rows, SearchBox, searchTerm, Tabs, useConfirm } from "./kit";

const db = supabase as any;
type Kind = "ads" | "events" | "directory_profiles" | "business_profiles";

/** What each kind of listing is called, how it is searched, and which column takes it off the site. */
const KINDS: Record<Kind, { label: string; one: string; name: string; select: string; hide?: [column: string, hidden: boolean] }> = {
  ads: { label: "Ads", one: "ad", name: "title", select: "id,slug,title,price,county,images,status,badge,is_listed,is_hidden_by_report,views_count,created_at", hide: ["is_hidden_by_report", true] },
  events: { label: "Events", one: "event", name: "title", select: "id,slug,title,location,cover_image,start_at,is_paid,ticket_price,is_published,is_listed,is_hidden_by_report,attendee_count,created_at", hide: ["is_hidden_by_report", true] },
  directory_profiles: { label: "Jobs & services", one: "listing", name: "name", select: "id,slug,kind,name,county,images,avatar_url,is_published,is_verified,is_featured,created_at", hide: ["is_published", false] },
  business_profiles: { label: "Businesses", one: "business page", name: "business_name", select: "id,user_id,business_name,location,logo_url,is_verified,created_at" },
};

const describe = (kind: Kind, r: any) => {
  if (kind === "ads") return { image: r.images?.[0] || null, path: `/ads/${r.slug}`, facts: [Number(r.price) > 0 && ksh(r.price), r.county, `${r.views_count || 0} views`, day(r.created_at)] };
  if (kind === "events") return { image: r.cover_image || null, path: `/events/${r.slug}`, facts: [day(r.start_at), r.location, r.is_paid ? ksh(r.ticket_price) : "Free", `${r.attendee_count || 0} going`] };
  if (kind === "directory_profiles") { const k = DIRECTORY_KINDS[r.kind]; return { image: r.images?.[0] || r.avatar_url || null, path: `${k?.path || "/services"}/${r.slug}`, facts: [k?.singular || r.kind, r.county, day(r.created_at)] }; }
  return { image: r.logo_url || null, path: `/business-profile?id=${r.id}`, facts: [r.location, day(r.created_at)] };
};
const ownerOff = (r: any) => (r.status && r.status !== "active") || r.is_listed === false || (r.is_published === false && "start_at" in r);

const AdminListings = () => {
  const [kind, setKind] = useState<Kind>("ads");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(50);
  const [items, setItems] = useState<any[] | null>(null);
  const { ask, dialog } = useConfirm();
  const k = KINDS[kind];

  const load = useCallback(async () => {
    let query = db.from(kind).select(KINDS[kind].select).order("created_at", { ascending: false }).limit(limit);
    const term = searchTerm(search);
    if (term) query = query.ilike(KINDS[kind].name, `%${term}%`);
    return query;
  }, [kind, limit, search]);
  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      const { data, error } = await load();
      if (!current) return;
      if (error) toast({ title: "Could not load the list", description: error.message, variant: "destructive" });
      setItems(data || []);
    }, search ? 300 : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [load, search]);

  const change = async (id: string, patch: Record<string, unknown>, done: string) => {
    const { data, error } = await db.from(kind).update(patch).eq("id", id).select("id");
    if (error || !data?.length) { toast({ title: "Not saved", description: error?.message || "The database refused the change.", variant: "destructive" }); return; }
    setItems((list) => (list || []).map((r) => (r.id === id ? { ...r, ...patch } : r)));
    toast({ title: done });
  };
  const remove = async (id: string) => {
    const { data, error } = await db.from(kind).delete().eq("id", id).select("id");
    if (error || !data?.length) { toast({ title: "Not deleted", description: error?.message || "The database refused.", variant: "destructive" }); return; }
    setItems((list) => (list || []).filter((r) => r.id !== id));
    toast({ title: "Deleted" });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={kind} onChange={(v) => { setItems(null); setSearch(""); setLimit(50); setKind(v); }} items={(Object.keys(KINDS) as Kind[]).map((id) => ({ id, label: KINDS[id].label }))} />
        <SearchBox value={search} onChange={setSearch} label={`Search ${k.label.toLowerCase()} by name`} />
      </div>
      <Panel>
        {!items ? <Loading /> : !items.length ? <Empty>{search ? "Nothing matches that name." : `Nobody has posted here yet.`}</Empty> : (
          <Rows>
            {items.map((r) => {
              const d = describe(kind, r);
              const hidden = !!k.hide && r[k.hide[0]] === k.hide[1];
              return (
                <Row key={r.id} image={d.image} title={r[k.name]} facts={d.facts} pills={<>
                  {k.hide && <Pill tone={hidden ? "bad" : ownerOff(r) ? "plain" : "good"}>{hidden ? "Hidden" : ownerOff(r) ? "Off by owner" : "Live"}</Pill>}
                  {r.is_verified && <Pill tone="good">Verified</Pill>}
                  {["gold", "silver"].includes(r.badge) && <Pill tone="wait">{r.badge === "gold" ? "Gold" : "Silver"}</Pill>}
                </>}>
                  <Button asChild variant="outline" size="sm" className="h-9"><a href={d.path} target="_blank" rel="noopener noreferrer">Open</a></Button>
                  {"is_verified" in r && <Button variant="outline" size="sm" className="h-9" onClick={() => change(r.id, { is_verified: !r.is_verified }, r.is_verified ? "Verified mark removed" : "Marked as verified")}>{r.is_verified ? "Unverify" : "Verify"}</Button>}
                  {k.hide && <Button variant="outline" size="sm" className="h-9" onClick={() => change(r.id, { [k.hide![0]]: hidden ? !k.hide![1] : k.hide![1] }, hidden ? "Back on the site" : "Hidden from the site")}>{hidden ? "Show" : "Hide"}</Button>}
                  <Button variant="outline" size="sm" className="h-9 text-destructive hover:text-destructive" onClick={() => ask({ title: `Delete this ${k.one}?`, text: `"${r[k.name]}" will be removed for good. This cannot be undone.${k.hide ? " To take it off the site for now, use Hide." : ""}`, button: "Delete", run: () => remove(r.id) })}>Delete</Button>
                </Row>
              );
            })}
          </Rows>
        )}
        {items && items.length >= limit && <div className="border-t border-border p-3 text-center"><Button variant="ghost" onClick={() => setLimit(limit + 50)}>Show more</Button></div>}
      </Panel>
      {dialog}
    </div>
  );
};

export default AdminListings;
