import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Empty, ksh, Loading, Panel, Pill, Row, Rows, SearchBox, Tabs, when } from "./kit";

type Filter = "all" | "completed" | "pending" | "failed";
const LABEL: Record<string, [string, "good" | "wait" | "bad"]> = { completed: ["Paid", "good"], failed: ["Not paid", "bad"] };
export const paymentPill = (status: string | null) => { const [label, tone] = LABEL[status || ""] || ["Waiting", "wait"]; return <Pill tone={tone}>{label}</Pill>; };
export const paymentName = (type: string | null) => (type || "payment").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const AdminPayments = () => {
  const [items, setItems] = useState<any[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    (supabase as any).from("payments").select("id,amount,phone_number,package_type,payment_status,mpesa_code,created_at,ads(title)").order("created_at", { ascending: false }).limit(1000)
      .then(({ data, error }: any) => { if (error) toast({ title: "Could not load payments", description: error.message, variant: "destructive" }); setItems(data || []); });
  }, []);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (items || []).filter((p) => (filter === "all" || (p.payment_status || "pending") === filter)
      && (!term || [p.phone_number, p.mpesa_code, p.package_type, p.ads?.title].some((v) => String(v || "").toLowerCase().includes(term))));
  }, [items, filter, search]);
  const paid = shown.filter((p) => p.payment_status === "completed").reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={filter} onChange={(v) => setFilter(v)} items={[{ id: "all", label: "All" }, { id: "completed", label: "Paid" }, { id: "pending", label: "Waiting" }, { id: "failed", label: "Not paid" }]} />
        <SearchBox value={search} onChange={setSearch} label="Search phone or M-Pesa code" />
      </div>
      <Panel title={`${ksh(paid)} received`} note={`${shown.length} payment${shown.length === 1 ? "" : "s"} in this list`}>
        {!items ? <Loading /> : !shown.length ? <Empty>No payments here yet.</Empty> : (
          <Rows>
            {shown.map((p) => (
              <Row key={p.id} title={`${ksh(p.amount)} for ${paymentName(p.package_type).toLowerCase()}`} pills={paymentPill(p.payment_status)}
                facts={[p.phone_number, p.mpesa_code ? `M-Pesa ${p.mpesa_code}` : "No M-Pesa code", p.ads?.title, when(p.created_at)]} />
            ))}
          </Rows>
        )}
      </Panel>
    </div>
  );
};

export default AdminPayments;
