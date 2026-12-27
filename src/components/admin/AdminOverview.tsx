import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Empty, ksh, Loading, Panel, Row, Rows, when } from "./kit";
import { paymentName, paymentPill } from "./AdminPayments";
import { loadReports } from "./AdminReports";

const db = supabase as any;
const count = async (table: string, narrow = (q: any) => q) => {
  const { count: n, error } = await narrow(db.from(table).select("id", { count: "exact", head: true }));
  return error ? null : n || 0;
};

const AdminOverview = ({ go }: { go: (tab: string) => void }) => {
  const [data, setData] = useState<any | null>(null);
  useEffect(() => {
    (async () => {
      const [ads, events, listings, campaigns, people, reports, products, unpaid, payments, newest] = await Promise.all([
        count("ads", (q) => q.eq("status", "active").eq("is_listed", true).eq("is_hidden_by_report", false)),
        count("events", (q) => q.eq("is_published", true).eq("is_hidden_by_report", false)),
        count("directory_profiles", (q) => q.eq("is_published", true)),
        count("banner_campaigns", (q) => q.eq("status", "active")),
        count("profiles"),
        loadReports().then((r) => r.length, () => null),
        db.rpc("admin_digital_products").then(({ data: d, error }: any) => (error ? null : (d || []).filter((p: any) => p.approval_status === "pending").length)),
        count("banner_campaigns", (q) => q.in("status", ["pending_payment", "payment_failed"])),
        db.from("payments").select("id,amount,package_type,payment_status,phone_number,created_at").order("created_at", { ascending: false }).limit(5),
        db.from("ads").select("id,slug,title,county,price,images,created_at").order("created_at", { ascending: false }).limit(5),
      ]);
      setData({
        live: [["Live ads", ads, "listings"], ["Events", events, "listings"], ["Jobs and services", listings, "listings"], ["Campaigns", campaigns, "campaigns"], ["People", people, "people"]],
        todo: [[reports, "reported item to decide", "reported items to decide", "reports"], [products, "digital product to approve", "digital products to approve", "digital"], [unpaid, "campaign not paid for", "campaigns not paid for", "campaigns"]].filter(([n]) => n !== 0),
        payments: payments.data || [], newest: newest.data || [],
      });
    })();
  }, []);
  if (!data) return <Loading />;

  return (
    <div className="space-y-5">
      <Panel title="Needs you">
        {!data.todo.length ? <p className="px-5 py-5 text-[15px] text-muted-foreground">Nothing is waiting. You are up to date.</p> : (
          <ul className="divide-y divide-border">
            {data.todo.map(([n, one, many, tab]: any[]) => (
              <li key={tab + one}><button type="button" onClick={() => go(tab)} className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left text-[15px] font-semibold text-foreground hover:bg-muted/50 md:px-5">
                {n === null ? `Could not check: ${many}` : `${n} ${n === 1 ? one : many}`}<ChevronRight className="h-5 w-5 text-muted-foreground" />
              </button></li>
            ))}
          </ul>
        )}
      </Panel>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3 lg:grid-cols-5">
        {data.live.map(([label, n, tab]: any[]) => (
          <button key={label} type="button" onClick={() => go(tab)} className="bg-card p-4 text-left last:col-span-2 hover:bg-muted/60 sm:last:col-span-1 md:p-5">
            <dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 font-heading text-2xl font-bold text-foreground">{n === null ? "?" : Number(n).toLocaleString("en-KE")}</dd>
          </button>
        ))}
      </dl>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel title="Newest ads">
          {!data.newest.length ? <Empty>No ads yet.</Empty> : <Rows>{data.newest.map((a: any) => (
            <Row key={a.id} image={a.images?.[0] || null} title={a.title} facts={[Number(a.price) > 0 && ksh(a.price), a.county, when(a.created_at)]} />
          ))}</Rows>}
        </Panel>
        <Panel title="Latest payments">
          {!data.payments.length ? <Empty>No payments yet.</Empty> : <Rows>{data.payments.map((p: any) => (
            <Row key={p.id} title={`${ksh(p.amount)} for ${paymentName(p.package_type).toLowerCase()}`} pills={paymentPill(p.payment_status)} facts={[p.phone_number, when(p.created_at)]} />
          ))}</Rows>}
        </Panel>
      </div>
    </div>
  );
};

export default AdminOverview;
