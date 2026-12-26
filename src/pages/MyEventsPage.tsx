import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AccountLayout from "@/components/account/AccountLayout";
import Loading from "@/components/account/Loading";
import FirstListing from "@/components/FirstListing";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import BoostEventDialog from "@/components/events/BoostEventDialog";
import EditEventDialog from "@/components/events/EditEventDialog";
import { EVENT_COLUMNS, type EventRow } from "@/lib/events";

const MyEventsPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [boosting, setBoosting] = useState<EventRow | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate("/login?redirect=/my-events"); return; }
    const load = async () => {
      setLoading(true);
      const { data, error } = await supabase.from("events" as any).select(EVENT_COLUMNS).eq("user_id", user.id).order("created_at", { ascending: false });
      if (error) toast.error(error.message);
      setEvents((data as any) || []);
      setLoading(false);
    };
    load();
  }, [user, authLoading, navigate]);

  const deleteEvent = async (event: EventRow) => {
    if (!confirm(`Delete "${event.title}"?`)) return;
    const { error } = await supabase.from("events" as any).delete().eq("id", event.id).eq("user_id", user?.id);
    if (error) { toast.error(error.message); return; }
    setEvents((prev) => prev.filter((item) => item.id !== event.id));
    toast.success("Event deleted");
  };

  return (
    <AccountLayout title="My events" action={events.length ? { to: "/events/new", label: "Create event" } : undefined}>
      {loading ? <Loading /> : events.length === 0 ? (
        <FirstListing
          title="Host your first event"
          line="A page with the poster, date and place, that people can share and reply to."
          action={{ to: "/events/new", label: "Create event" }}
          points={["Free for events with free entry", "See who is coming", "Sell tickets by M-Pesa"]}
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {events.map((event) => (
            <li key={event.id} className="flex gap-4 py-5 sm:gap-5">
              <Link to={`/events/${event.slug}`} className="w-[104px] shrink-0 sm:w-44"><img src={event.cover_image || "/placeholder.svg"} alt="" className="aspect-square w-full rounded-xl bg-muted object-cover sm:aspect-[4/3]" loading="lazy" /></Link>
              <div className="min-w-0 flex-1">
                <h2 className="line-clamp-2 text-base font-semibold leading-snug text-foreground sm:text-lg"><Link to={`/events/${event.slug}`} className="hover:text-primary">{event.title}</Link></h2>
                <p className="mt-1 text-[15px] text-foreground">{new Date(event.start_at).toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>
                <p className="text-sm text-muted-foreground">{[event.location, `${(event.views_count || 0).toLocaleString()} visits`].filter(Boolean).join(", ")}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button className="h-11 px-4 font-bold" onClick={() => setBoosting(event)}>Promote</Button>
                  <Button variant="outline" className="h-11 px-4" onClick={() => setEditing(event)}>Edit</Button>
                  <Button variant="ghost" size="icon" className="h-11 w-11 text-muted-foreground hover:text-destructive" aria-label={`Delete ${event.title}`} onClick={() => deleteEvent(event)}><Trash2 className="h-[18px] w-[18px]" /></Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <EditEventDialog event={editing} onClose={() => setEditing(null)} onSaved={(saved) => setEvents((all) => all.map((e) => (e.id === saved.id ? saved : e)))} />
      <BoostEventDialog
        open={!!boosting}
        event={boosting ? { id: boosting.id, title: boosting.title } : null}
        onOpenChange={(v) => !v && setBoosting(null)}
      />
    </AccountLayout>
  );
};

export default MyEventsPage;
