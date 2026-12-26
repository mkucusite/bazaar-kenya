import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import { format } from "date-fns";
import FirstListing from "@/components/FirstListing";
import OtherServices from "@/components/OtherServices";
import FilterPills from "@/components/FilterPills";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { timeUntil } from "@/lib/eventTypes";
import { optimizeImageUrl } from "@/lib/image-utils";
import { isPromoted, promotedFirst } from "@/lib/promotion";

type EventRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_image: string | null;
  start_at: string;
  end_at: string | null;
  location: string | null;
  is_virtual: boolean;
  host_name: string | null;
  ticket_price: number;
  is_paid: boolean;
  attendee_count: number;
  views_count?: number;
  category: string | null;
  promoted_until: string | null;
  promotion_amount: number | null;
};

const FILTERS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "today", label: "Today" },
  { key: "week", label: "Next 7 days" },
  { key: "free", label: "Free" },
  { key: "paid", label: "Ticketed" },
  { key: "past", label: "Past" },
];

const EventsPage = () => {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("upcoming");

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const dayStart = new Date();
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart.getTime() + 86_400_000);
      const weekEnd = new Date(dayStart.getTime() + 7 * 86_400_000);
      let q = supabase
        .from("events" as any)
        .select("id,slug,title,description,cover_image,start_at,end_at,location,is_virtual,host_name,ticket_price,is_paid,attendee_count,views_count,category,promoted_until,promotion_amount")
        .eq("is_published", true)
        .eq("is_listed", true)
        .order("promoted_until", { ascending: false, nullsFirst: false })
        .order("start_at", { ascending: filter !== "past" })
        .limit(120);
      q = filter === "past" ? q.lt("start_at", dayStart.toISOString()) : q.gte("start_at", dayStart.toISOString());
      if (filter === "today") q = q.lt("start_at", dayEnd.toISOString());
      if (filter === "week") q = q.lt("start_at", weekEnd.toISOString());
      if (filter === "free") q = q.eq("is_paid", false);
      if (filter === "paid") q = q.eq("is_paid", true);
      const { data } = await q;
      if (!mounted) return;
      setEvents(promotedFirst(((data as any) || []) as EventRow[], (a, b) => (filter === "past" ? -1 : 1) * a.start_at.localeCompare(b.start_at)));
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, [filter]);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Events in Kenya — Discover, Host & Buy Tickets | KenyaAdvert"
        description="Browse and host events across Kenya. Concerts, conferences, meetups, weddings, parties, hikes — book free or paid tickets via M-Pesa."
        canonical="https://www.kenyaadverts.com/events"
        keywords="events Kenya, Nairobi events, concerts Kenya, meetups Nairobi, conferences Kenya, RSVP, buy event tickets Kenya, M-Pesa tickets"
      />
      <Navbar />
      <PageHeader title="Events in Kenya" here="Events" line="Find something to go to, reserve a place, or buy a ticket." action={{ to: "/events/new", label: "Host an event" }}>
        <FilterPills label="Which events" options={FILTERS} value={filter} onChange={setFilter} />
      </PageHeader>

      <main className="container-app py-8 md:py-12">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />)}
          </div>
        ) : events.length === 0 ? (
          <FirstListing
            title={filter === "upcoming" ? "No events coming up yet" : "No events here"}
            line="Hosting something? Put it here free, and people can reserve a place online."
            action={{ to: "/events/new", label: "Host an event" }} points={["Free to list","People reserve or buy a ticket online","See who is coming in My events"]} />
        ) : (
          <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((e) => <EventCard key={e.id} event={e} />)}
          </div>
        )}
      </main>
      <OtherServices title="More on KenyaAdvert" />
      <Footer />
    </div>
  );
};

const EventCard = ({ event }: { event: EventRow }) => {
  const start = new Date(event.start_at);
  const isPast = start.getTime() < Date.now();
  return (
    <Link to={`/events/${event.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-secondary">
        {event.cover_image ? (
          <img src={optimizeImageUrl(event.cover_image, 700)} alt="" loading="lazy" className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${isPast ? "grayscale" : ""}`} />
        ) : (
          <div className="flex h-full items-center justify-center"><CalendarDays className="h-14 w-14 text-primary/40" aria-hidden="true" /></div>
        )}
        <div className="absolute left-3 top-3 flex h-16 w-14 flex-col items-center justify-center rounded-xl bg-white text-center shadow-sm">
          <span className="text-xs font-bold text-primary">{format(start, "MMM")}</span>
          <span className="font-heading text-2xl font-bold leading-none text-neutral-900">{format(start, "d")}</span>
        </div>
      </div>
      <h2 className="mt-3 line-clamp-2 font-heading text-lg font-semibold leading-snug text-foreground group-hover:text-primary">{event.title}</h2>
      <p className="mt-1 text-[15px] text-muted-foreground">{format(start, "EEE, h:mm a")}{isPast ? "" : `, ${timeUntil(event.start_at)}`}</p>
      {isPromoted(event) && <p className="text-sm font-semibold text-muted-foreground">Promoted</p>}
      <p className="line-clamp-1 text-[15px] text-muted-foreground">{event.is_virtual ? "Online" : event.location}</p>
      <p className="mt-1 font-bold text-foreground">{event.is_paid && event.ticket_price > 0 ? `KSh ${Number(event.ticket_price).toLocaleString()}` : "Free"}</p>
    </Link>
  );
};

export default EventsPage;
