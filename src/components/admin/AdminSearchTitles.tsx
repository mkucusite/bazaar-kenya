import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { day, Empty, Loading, Panel, Row, Rows } from "./kit";

const db = supabase as any;
const SITE = "https://www.kenyaadverts.com";
const PAGES = ["/", "/search", "/jobs", "/services", "/events", "/politicians", "/politics", "/digital-store", "/blog", "/advertise", "/about", "/faqs"];

/** "https://www.kenyaadverts.com/ads/red-car/?x=1" and "ads/red-car" both mean "/ads/red-car". */
export const cleanAddress = (value: string) => {
  const path = value.trim().replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0].replace(/^\/*/, "/").replace(/\/+$/, "");
  return path || "/";
};

/** What Google is given today. Only the live site can answer; localhost says nothing. */
const current = async (path: string) => {
  try {
    const html = await (await fetch(`/api/render?__path=${encodeURIComponent(path)}`)).text();
    const found = html.match(/__PAGE_SEO__=(\{.*?\});/);
    return found ? (JSON.parse(found[1]) as { title: string; description: string }) : null;
  } catch { return null; }
};

const AdminSearchTitles = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [address, setAddress] = useState("");
  const [path, setPath] = useState("");
  const [now, setNow] = useState<{ title: string; description: string } | null>(null);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await db.from("seo_settings").select("page_slug,meta_title,meta_description,updated_at").not("updated_by", "is", null).order("updated_at", { ascending: false });
    if (error) toast({ title: "Could not load", description: error.message, variant: "destructive" });
    setRows(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const open = async (value: string) => {
    const p = cleanAddress(value);
    const mine = (rows || []).find((r) => r.page_slug === p);
    setPath(p); setAddress(p); setNow(null);
    setTitle(mine?.meta_title || ""); setText(mine?.meta_description || "");
    const live = await current(p);
    setNow(live);
    if (!mine && live) { setTitle((t) => t || live.title); setText((t) => t || live.description); }
  };
  const save = async () => {
    setBusy(true);
    const { error } = await db.from("seo_settings").upsert({ page_slug: path, page_name: path, meta_title: title.trim(), meta_description: text.trim(), updated_by: user?.id, updated_at: new Date().toISOString() }, { onConflict: "page_slug" });
    setBusy(false);
    if (error) { toast({ title: "Not saved", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Saved", description: "Google gets it on its next visit." });
    setPath(""); setAddress("");
    load();
  };
  const reset = async (slug: string) => {
    const { error } = await db.from("seo_settings").delete().eq("page_slug", slug);
    if (error) { toast({ title: "Not changed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Back to the automatic title" });
    if (slug === path) setPath("");
    load();
  };

  return (
    <div className="space-y-4">
      <Panel title="Change how a page looks on Google" note="Every page already gets a title and description from its own details. Use this only to improve one.">
        <div className="space-y-4 p-4 md:p-5">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (address.trim()) open(address); }}>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} aria-label="Page address" placeholder="Paste a page address" className="h-11 text-[15px]" />
            <Button type="submit" variant="outline" className="h-11">Edit</Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {PAGES.map((p) => <button key={p} type="button" onClick={() => open(p)} className={`h-9 rounded-full border px-3.5 text-sm font-semibold ${path === p ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:border-primary"}`}>{p === "/" ? "Home" : p === "/faqs" ? "FAQs" : p.slice(1).replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase())}</button>)}
          </div>
          {path && (
            <div className="grid gap-5 border-t border-border pt-4 lg:grid-cols-2">
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-foreground">Title <span className="font-normal text-muted-foreground">({title.length} of 60)</span>
                  <Input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} className="mt-1.5 h-11 text-[15px]" /></label>
                <label className="block text-sm font-semibold text-foreground">Description <span className="font-normal text-muted-foreground">({text.length} of 155)</span>
                  <Textarea value={text} maxLength={155} rows={3} onChange={(e) => setText(e.target.value)} className="mt-1.5 text-[15px]" /></label>
                <Button onClick={save} disabled={busy || title.trim().length < 10 || text.trim().length < 50} className="h-11 px-6">{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
                <p className="text-sm text-muted-foreground">Title: at least 10 letters. Description: at least 50.</p>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-foreground">On Google</p>
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="truncate text-sm text-muted-foreground">{SITE.replace("https://", "")}{path === "/" ? "" : path}</p>
                  <p className="mt-1 text-lg leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{title || "Your title"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{text || "Your description"}</p>
                </div>
                {now && <p className="mt-2 text-sm text-muted-foreground">Google is given this today: {now.title}</p>}
              </div>
            </div>
          )}
        </div>
      </Panel>
      <Panel title="Pages you changed">
        {!rows ? <Loading /> : !rows.length ? <Empty>None. Every page uses its automatic title.</Empty> : (
          <Rows>
            {rows.map((r) => (
              <Row key={r.page_slug} title={r.meta_title} facts={[r.page_slug, day(r.updated_at)]}>
                <Button variant="outline" size="sm" className="h-9" onClick={() => open(r.page_slug)}>Edit</Button>
                <Button variant="outline" size="sm" className="h-9" onClick={() => reset(r.page_slug)}>Use automatic</Button>
              </Row>
            ))}
          </Rows>
        )}
      </Panel>
    </div>
  );
};

export default AdminSearchTitles;
