import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ImageOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import AccountLayout from "@/components/account/AccountLayout";
import Loading from "@/components/account/Loading";
import FirstListing from "@/components/FirstListing";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { DIRECTORY_KINDS, directoryPath, type DirectoryKind } from "@/lib/directory";
import { optimizeImageUrl } from "@/lib/image-utils";

type Item = { id: string; table: "directory_profiles" | "digital_products"; name: string; line: string; image?: string; to?: string; edit?: string; created: string };

const MyListingsPage = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[] | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let on = true;
    Promise.all([
      supabase.from("directory_profiles" as any).select("id,kind,slug,name,county,images,views_count,is_published,created_at").eq("user_id", user.id),
      supabase.from("digital_products").select("id,slug,title,images,price,approval_status,is_published,created_at").eq("created_by", user.id),
    ]).then(([services, products]) => {
      if (!on) return;
      if (services.error || products.error) toast.error("Some listings did not load. Refresh the page.");
      const list: Item[] = [
        ...((services.data || []) as any[]).filter((p) => DIRECTORY_KINDS[p.kind as DirectoryKind]).map((p) => ({
          id: p.id, table: "directory_profiles" as const, name: p.name, image: p.images?.[0], created: p.created_at,
          line: [DIRECTORY_KINDS[p.kind as DirectoryKind].singular, p.county, p.is_published ? `${(p.views_count || 0).toLocaleString()} views` : "Hidden by staff"].filter(Boolean).join(", "),
          to: p.is_published ? directoryPath(p.kind, p.slug) : undefined, edit: `${DIRECTORY_KINDS[p.kind as DirectoryKind].path}/new?edit=${p.id}`,
        })),
        ...((products.data || []) as any[]).map((p) => ({
          id: p.id, table: "digital_products" as const, name: p.title, image: p.images?.[0], created: p.created_at,
          line: ["Digital product", Number(p.price) > 0 ? `KSh ${Number(p.price).toLocaleString()}` : "Free", p.approval_status === "rejected" ? "Not approved" : p.approval_status === "approved" && p.is_published ? "Live" : "Waiting for review"].join(", "),
          to: p.approval_status === "approved" && p.is_published ? `/digital-store/${p.slug}` : undefined,
        })),
      ];
      setItems(list.sort((a, b) => b.created.localeCompare(a.created)));
    });
    return () => { on = false; };
  }, [user]);

  const remove = async (item: Item) => {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    setRemoving(item.id);
    const { data, error } = await supabase.from(item.table as any).delete().eq("id", item.id).select("id");
    setRemoving(null);
    if (error || !data?.length) { toast.error("Could not delete it. Try again."); return; }
    setItems((all) => (all || []).filter((x) => x.id !== item.id));
    toast.success("Listing deleted");
  };

  return (
    <AccountLayout title="My listings" line={items?.length ? "Your services, jobs and digital products." : undefined} action={items?.length ? { to: "/post", label: "Add a listing" } : undefined}>
      {!items ? <Loading /> : items.length === 0 ? (
        <FirstListing title="List your service" line="Hotels, clinics, salons, jobs, tours, car hire, downloads and more." action={{ to: "/post", label: "Add a listing" }} points={["Free to list", "People call or WhatsApp you directly", "Change or remove it any time"]} />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((item) => (
            <li key={item.id} className="flex gap-4 py-5 sm:gap-5">
              <div className="w-[104px] shrink-0 sm:w-44">
                {item.image ? <img src={optimizeImageUrl(item.image, 400)} alt="" loading="lazy" className="aspect-square w-full rounded-xl bg-muted object-cover sm:aspect-[4/3]" />
                  : <span className="flex aspect-square w-full items-center justify-center rounded-xl bg-muted text-muted-foreground sm:aspect-[4/3]"><ImageOff className="h-6 w-6" aria-hidden="true" /></span>}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="line-clamp-2 text-base font-semibold leading-snug text-foreground sm:text-lg">{item.to ? <Link to={item.to} className="hover:text-primary">{item.name}</Link> : item.name}</h2>
                <p className="mt-1 text-[15px] text-muted-foreground">{item.line}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {item.edit && <Button asChild className="h-11 px-4 font-bold"><Link to={item.edit}>Edit</Link></Button>}
                  {item.to && <Button asChild variant="outline" className="h-11 px-4"><Link to={item.to}>View</Link></Button>}
                  <Button variant="ghost" size="icon" disabled={removing === item.id} className="h-11 w-11 text-muted-foreground hover:text-destructive" aria-label={`Delete ${item.name}`} onClick={() => remove(item)}><Trash2 className="h-[18px] w-[18px]" /></Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AccountLayout>
  );
};

export default MyListingsPage;
