import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { day, Empty, Loading, Panel, Pill, Row, Rows, SearchBox } from "./kit";

const db = supabase as any;

const AdminUsers = () => {
  const [items, setItems] = useState<any[] | null>(null);
  const [credits, setCredits] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<any | null>(null);
  const [amount, setAmount] = useState("");

  useEffect(() => {
    Promise.all([db.rpc("admin_profiles"), db.from("credits").select("user_id,balance").limit(1000)]).then(([people, balances]: any[]) => {
      if (people.error) toast({ title: "Could not load people", description: people.error.message, variant: "destructive" });
      setItems(people.data || []);
      setCredits(Object.fromEntries((balances.data || []).map((c: any) => [c.user_id, Number(c.balance)])));
    });
  }, []);

  const verify = async (u: any) => {
    const { data, error } = await db.from("profiles").update({ is_verified: !u.is_verified }).eq("id", u.id).select("id");
    if (error || !data?.length) { toast({ title: "Not saved", description: error?.message || "The database refused the change.", variant: "destructive" }); return; }
    setItems((list) => (list || []).map((x) => (x.id === u.id ? { ...x, is_verified: !u.is_verified } : x)));
    toast({ title: u.is_verified ? "Verified mark removed" : "Marked as verified" });
  };
  const saveCredits = async () => {
    const balance = Number(amount);
    if (!amount.trim() || !Number.isInteger(balance) || balance < 0) { toast({ title: "Enter a whole number, 0 or more", variant: "destructive" }); return; }
    const id = editing.id;
    const { error } = id in credits
      ? await db.from("credits").update({ balance, updated_at: new Date().toISOString() }).eq("user_id", id)
      : await db.from("credits").insert({ user_id: id, balance });
    if (error) { toast({ title: "Not saved", description: error.message, variant: "destructive" }); return; }
    setCredits((c) => ({ ...c, [id]: balance }));
    setEditing(null);
    toast({ title: "Credits saved" });
  };

  const term = search.trim().toLowerCase();
  const shown = (items || []).filter((u) => !term || `${u.full_name || ""} ${u.phone || ""}`.toLowerCase().includes(term));
  return (
    <div className="space-y-4">
      <SearchBox value={search} onChange={setSearch} label="Search name or phone" />
      <Panel title="People" note="The newest 200 accounts.">
        {!items ? <Loading /> : !shown.length ? <Empty>Nobody matches.</Empty> : (
          <Rows>
            {shown.map((u) => (
              <Row key={u.id} title={u.full_name || "No name yet"} pills={u.is_verified && <Pill tone="good">Verified</Pill>} facts={[u.phone || "No phone", `Joined ${day(u.created_at)}`, `${credits[u.id] || 0} credits`]}>
                <Button asChild variant="outline" size="sm" className="h-9"><a href={`/market/${u.id}`} target="_blank" rel="noopener noreferrer">See shop</a></Button>
                <Button variant="outline" size="sm" className="h-9" onClick={() => verify(u)}>{u.is_verified ? "Unverify" : "Verify"}</Button>
                <Button variant="outline" size="sm" className="h-9" onClick={() => { setEditing(u); setAmount(String(credits[u.id] || 0)); }}>Credits</Button>
              </Row>
            ))}
          </Rows>
        )}
      </Panel>
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Credits for {editing?.full_name || "this person"}</DialogTitle><DialogDescription>Set the total they should have.</DialogDescription></DialogHeader>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); saveCredits(); }}>
            <Input type="number" inputMode="numeric" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Credits" className="h-11" />
            <Button type="submit" className="h-11 w-full">Save credits</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUsers;
