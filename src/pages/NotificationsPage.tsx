import { useEffect, useState } from "react";
import { Bell, BellRing, MessagesSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AccountLayout from "@/components/account/AccountLayout";
import Loading from "@/components/account/Loading";
import FirstListing from "@/components/FirstListing";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { toast } from "sonner";

const when = (date: string | null) => {
  if (!date) return "";
  const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  return new Date(date).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
};

const icons: Record<string, typeof Bell> = { message: MessagesSquare, alert: BellRing };

const NotificationsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Tables<"notifications">[]>([]);
  const [loading, setLoading] = useState(true);
  const unread = items.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!user) return;
    supabase.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100).then(({ data, error }) => {
      if (error) toast.error("Notifications could not load. Please refresh.");
      setItems(data || []);
      setLoading(false);
    });
  }, [user]);

  const markAll = async () => {
    const { error } = await supabase.from("notifications").update({ is_read: true }).eq("user_id", user!.id).eq("is_read", false);
    if (error) { toast.error("Could not mark them as read"); return; }
    setItems((list) => list.map((n) => ({ ...n, is_read: true })));
  };

  const open = async (n: Tables<"notifications">) => {
    if (!n.is_read) {
      setItems((list) => list.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      await supabase.from("notifications").update({ is_read: true }).eq("id", n.id);
    }
    if (n.link) navigate(n.link);
  };

  return (
    <AccountLayout
      title="Notifications"
      line={unread ? `${unread} you have not read.` : undefined}
      extra={unread > 0 && <Button variant="outline" onClick={markAll} className="h-11 self-start sm:self-end">Mark all as read</Button>}
    >
      {loading ? <Loading /> : items.length === 0 ? (
        <FirstListing
          title="Nothing new"
          line="Messages from buyers and sellers show up here, and so do new ads that match your search alerts."
          action={{ to: "/alerts", label: "Set a search alert" }}
          points={["Get told when the item you want is posted", "Choose the county and category, or leave them open"]}
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((n) => {
            const Icon = icons[n.type || ""] || Bell;
            return (
              <li key={n.id}>
                <button type="button" onClick={() => open(n)} className="flex w-full items-start gap-4 py-4 text-left transition-colors hover:bg-muted/50">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${n.is_read ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-base leading-snug text-foreground ${n.is_read ? "" : "font-semibold"}`}>{n.title}</span>
                    {n.body && <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{n.body}</span>}
                    <span className="mt-1 block text-sm text-muted-foreground">{when(n.created_at)}</span>
                  </span>
                  {!n.is_read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary"><span className="sr-only">Not read</span></span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </AccountLayout>
  );
};

export default NotificationsPage;
