import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { format } from "date-fns";
import { CalendarDays, CheckCircle2, ChevronRight, ExternalLink, Flag, Loader2, MapPin, Pencil, Share2, Users, Video } from "lucide-react";
import { toast } from "sonner";
import BoostEventDialog from "@/components/events/BoostEventDialog";
import EditEventDialog from "@/components/events/EditEventDialog";
import Footer from "@/components/Footer";
import FormattedDescription from "@/components/FormattedDescription";
import Navbar from "@/components/Navbar";
import ReportDialog from "@/components/ReportDialog";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { EVENT_COLUMNS, eventImages, eventLink, eventState, safeLink, type EventRow } from "@/lib/events";
import { timeUntil } from "@/lib/eventTypes";
import { optimizeImageUrl } from "@/lib/image-utils";
import { myPhone } from "@/lib/my-phone";
import { initiatePayment, waitForPayment } from "@/lib/payments";

type Attendee = { id: string; name: string; phone: string; ticket_type: string; created_at: string };
type Nearby = Pick<EventRow, "slug" | "title" | "cover_image" | "start_at" | "is_virtual" | "location">;

const placeKey = (id: string) => `event-place-${id}`;
const readPlace = (id: string) => { try { return localStorage.getItem(placeKey(id)); } catch { return null; } };
const savePlace = (id: string, ref: string) => { try { localStorage.setItem(placeKey(id), ref); } catch { /* private window */ } };

const EventDetailsPage = () => {
  const { slug } = useParams();
  const { user } = useAuth();
  const [event, setEvent] = useState<EventRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [going, setGoing] = useState(false);
  const [joinLink, setJoinLink] = useState<string | null>(null);
  const [photo, setPhoto] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [booking, setBooking] = useState(false);
  const [step, setStep] = useState<"form" | "sending" | "waiting">("form");
  const [guest, setGuest] = useState({ name: "", phone: "", email: "" });
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [more, setMore] = useState<Nearby[]>([]);
  const [editing, setEditing] = useState(false);
  const [boosting, setBoosting] = useState(false);
  const [reporting, setReporting] = useState(false);

  const id = event?.id;
  const isHost = !!user && user.id === event?.user_id;

  useEffect(() => {
    let on = true;
    setLoading(true);
    setEvent(null); setGoing(false); setJoinLink(null); setPhoto(0); setAttendees([]);
    supabase.from("events" as any).select(EVENT_COLUMNS).eq("slug", slug).maybeSingle().then(({ data }) => {
      if (!on) return;
      setEvent(data as unknown as EventRow | null);
      setLoading(false);
    });
    return () => { on = false; };
  }, [slug]);

  useEffect(() => {
    if (!id) return;
    const key = `event-viewed-${id}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      supabase.rpc("increment_event_views" as any, { target_event_id: id } as any).then(() => {});
    }
    supabase.from("events" as any).select("slug,title,cover_image,start_at,is_virtual,location")
      .eq("is_published", true).eq("is_listed", true).neq("id", id).gte("start_at", new Date().toISOString())
      .order("start_at", { ascending: true }).limit(4)
      .then(({ data }) => setMore((data as unknown as Nearby[]) || []));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    if (readPlace(id)) setGoing(true);
    if (!user) return;
    let on = true;
    supabase.from("event_rsvps" as any).select("id").eq("event_id", id).eq("user_id", user.id).eq("status", "confirmed").limit(1)
      .then(({ data }) => { if (on && data?.length) setGoing(true); });
    return () => { on = false; };
  }, [id, user]);

  useEffect(() => {
    if (!id || !(going || isHost)) return;
    let on = true;
    eventLink(id, readPlace(id)).then((link) => { if (on) setJoinLink(safeLink(link)); });
    return () => { on = false; };
  }, [id, going, isHost, event?.updated_at]);

  useEffect(() => {
    if (!id || !isHost) return;
    const load = () => supabase.from("event_rsvps" as any).select("id,name,phone,ticket_type,created_at")
      .eq("event_id", id).eq("status", "confirmed").order("created_at", { ascending: false })
      .then(({ data }) => setAttendees((data as unknown as Attendee[]) || []));
    load();
    const channel = supabase.channel(`rsvp-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "event_rsvps", filter: `event_id=eq.${id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [id, isHost]);

  if (loading || !event) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        {loading ? (
          <main className="flex flex-1 items-center justify-center" aria-busy="true"><Loader2 className="h-8 w-8 animate-spin text-primary" /></main>
        ) : (
          <main className="container-app flex-1 py-20 text-center">
            <SEOHead title="Event not found | KenyaAdvert" description="This event is not on KenyaAdvert." robots="noindex, follow" />
            <h1 className="font-heading text-[30px] font-bold tracking-tight text-foreground md:text-[44px]">This event is not here</h1>
            <p className="mt-3 text-muted-foreground">The host may have removed it, or the link is wrong.</p>
            <Button asChild className="mt-6 h-12 px-6 font-bold"><Link to="/events">See other events</Link></Button>
          </main>
        )}
        <Footer />
      </div>
    );
  }

  const start = new Date(event.start_at);
  const end = event.end_at ? new Date(event.end_at) : null;
  const state = eventState(event);
  const images = eventImages(event);
  const price = event.is_paid ? Number(event.ticket_price) || 0 : 0;
  const full = !!event.capacity && event.attendee_count >= event.capacity;
  const outside = safeLink(event.external_tickets_link);
  const url = `https://www.kenyaadverts.com/events/${event.slug}`;

  const share = async () => {
    const link = `${window.location.origin}/share/event/${event.slug}`;
    if (navigator.share) { await navigator.share({ title: event.title, url: link }).catch(() => {}); return; }
    await navigator.clipboard.writeText(link).then(() => toast.success("Link copied"), () => toast.error("Could not copy the link"));
  };

  const openBooking = () => {
    setStep("form");
    setBooking(true);
    if (!user) return;
    myPhone().then((phone) => setGuest((g) => ({
      name: g.name || String(user.user_metadata?.full_name || ""), phone: g.phone || phone || "", email: g.email,
    })));
  };

  const book = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = guest.name.trim();
    const phone = guest.phone.trim();
    if (!name || phone.replace(/\D/g, "").length < 9) { toast.error("Add your name and phone number"); return; }
    setStep("sending");
    try {
      let place: string;
      if (price > 0) {
        const sent = await initiatePayment({
          phone, amount: price, package_type: "event_ticket", event_id: event.id, user_id: user?.id,
          guest: { name, email: guest.email.trim() || undefined },
        });
        setStep("waiting");
        const status = await waitForPayment(sent.transaction_id);
        if (status !== "completed") {
          if (status === "pending") savePlace(event.id, sent.payment_id);
          throw new Error(status === "failed" ? "The payment did not go through. You were not charged." : "M-Pesa has not confirmed yet. Open this page again in a few minutes.");
        }
        place = sent.payment_id;
      } else {
        place = crypto.randomUUID();
        const { error } = await supabase.from("event_rsvps" as any).insert({
          id: place, event_id: event.id, user_id: user?.id || null, name, phone, email: guest.email.trim() || null, ticket_type: "free", status: "confirmed",
        } as any);
        if (error) throw error;
      }
      savePlace(event.id, place);
      setGoing(true);
      setEvent({ ...event, attendee_count: event.attendee_count + 1 });
      setBooking(false);
      toast.success(price > 0 ? "Your ticket is confirmed" : "Your place is reserved");
    } catch (err) {
      setStep("form");
      toast.error((err as Error)?.message || "Could not reserve your place");
    }
  };

  const plain = (event.description || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const where = event.is_virtual ? "Online" : event.location || "Place to be announced";
  const seo = [`${event.title}, ${format(start, "EEEE d MMMM yyyy, h:mm a")}.`, `${where}.`, price ? `Tickets KSh ${price.toLocaleString()}.` : "Free entry.", plain].filter(Boolean).join(" ");
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Event", name: event.title, url,
    startDate: event.start_at, endDate: event.end_at || undefined,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: `https://schema.org/${event.is_virtual ? "Online" : "Offline"}EventAttendanceMode`,
    location: event.is_virtual ? { "@type": "VirtualLocation", url } : { "@type": "Place", name: event.location || "Kenya", address: { "@type": "PostalAddress", addressLocality: event.location || undefined, addressCountry: "KE" } },
    image: images.length ? images : undefined, description: plain || seo,
    organizer: event.host_name ? { "@type": "Organization", name: event.host_name, url } : undefined,
    offers: { "@type": "Offer", price, priceCurrency: "KES", availability: `https://schema.org/${full ? "SoldOut" : "InStock"}`, validFrom: event.created_at, url },
  };

  const main = "inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90";
  const side = "inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-[15px] font-semibold text-foreground hover:border-primary hover:text-primary";

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={`${event.title}, ${format(start, "d MMM yyyy")} | KenyaAdvert`}
        description={seo.length > 300 ? `${seo.slice(0, 297).trim()}...` : seo}
        canonical={url} ogImage={images[0] || undefined} structuredData={jsonLd}
      />
      <Navbar />
      <main className="container-app py-5 md:py-8">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1 text-sm text-muted-foreground">
            {[["/", "Home"], ["/events", "Events"]].map(([to, label]) => (
              <li key={to} className="flex shrink-0 items-center gap-1"><Link to={to} className="inline-flex min-h-9 items-center hover:text-primary hover:underline">{label}</Link><ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" /></li>
            ))}
            <li aria-current="page" className="truncate text-foreground">{event.title}</li>
          </ol>
        </nav>

        <div className="mt-3 grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          <div>
            {images.length ? (
              <button type="button" onClick={() => setZoomed(true)} aria-label="See the full poster" className="block w-full overflow-hidden rounded-2xl bg-secondary">
                <img src={optimizeImageUrl(images[photo], 1200)} alt={`${event.title} poster`} className="mx-auto max-h-[72vh] w-full object-contain" />
              </button>
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-secondary"><CalendarDays className="h-16 w-16 text-primary/40" aria-hidden="true" /></div>
            )}
            {images.length > 1 && (
              <div className="mt-3 flex gap-3">
                {images.map((src, i) => (
                  <button key={src} type="button" aria-label={`Show poster ${i + 1}`} aria-pressed={i === photo} onClick={() => setPhoto(i)} className={`h-20 w-20 overflow-hidden rounded-xl border-2 ${i === photo ? "border-primary" : "border-transparent"}`}>
                    <img src={optimizeImageUrl(src, 200)} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className={`text-[15px] font-semibold ${state === "ended" ? "text-muted-foreground" : "text-primary"}`}>{state === "ended" ? "This event is over" : state === "live" ? "Happening now" : timeUntil(event.start_at)}</p>
            <h1 className="mt-1.5 text-balance break-words font-heading text-[30px] font-bold leading-[1.1] tracking-tight text-foreground md:text-[44px]">{event.title}</h1>
            {event.host_name && <p className="mt-3 text-base text-muted-foreground">Hosted by <span className="font-semibold text-foreground">{event.host_name}</span></p>}

            <dl className="mt-6 divide-y divide-border border-y border-border">
              <div className="flex gap-4 py-4">
                <dt className="sr-only">When</dt><CalendarDays className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
                <dd><p className="text-base font-semibold text-foreground">{format(start, "EEEE d MMMM yyyy")}</p>
                  <p className="text-[15px] text-muted-foreground">{format(start, "h:mm a")}{end && ` to ${format(end, end.getTime() - start.getTime() > 86_400_000 ? "EEE d MMM, h:mm a" : "h:mm a")}`}</p></dd>
              </div>
              <div className="flex gap-4 py-4">
                <dt className="sr-only">Where</dt>{event.is_virtual ? <Video className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" /> : <MapPin className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />}
                <dd className="min-w-0"><p className="break-words text-base font-semibold text-foreground">{where}</p>
                  {event.is_virtual ? (!joinLink && <p className="text-[15px] text-muted-foreground">You get the join link when you {price ? "buy a ticket" : "reserve a place"}.</p>)
                    : event.location && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.location}, Kenya`)}`} target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold text-primary hover:underline">Open in Google Maps</a>}</dd>
              </div>
              {(event.attendee_count > 0 || !!event.capacity) && (
                <div className="flex gap-4 py-4">
                  <dt className="sr-only">Places</dt><Users className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
                  <dd className="text-base text-foreground">{[event.attendee_count > 0 && `${event.attendee_count.toLocaleString()} going`, event.capacity && (full ? "Full" : event.capacity - event.attendee_count === 1 ? "1 place left" : `${(event.capacity - event.attendee_count).toLocaleString()} places left`)].filter(Boolean).join(", ")}</dd>
                </div>
              )}
            </dl>

            <p className="mt-6 font-heading text-[28px] font-bold text-foreground">{price ? `KSh ${price.toLocaleString()}` : outside ? "Tickets on the host's site" : "Free"}</p>
            <div className="mt-4 space-y-3">
              {going && <p className="flex items-center gap-2 rounded-xl bg-secondary px-4 py-4 font-semibold text-foreground"><CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />{state === "ended" ? "You had a place at this event" : "You have a place. See you there."}</p>}
              {joinLink && state !== "ended" && <a href={joinLink} target="_blank" rel="noopener noreferrer" className={main}>Join online <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>}
              {!going && state !== "ended" && (full ? <p className="rounded-xl bg-secondary px-4 py-4 font-semibold text-foreground">All places are taken</p>
                : outside && !price ? <a href={outside} target="_blank" rel="noopener noreferrer nofollow" className={main}>Get tickets <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
                  : <button type="button" onClick={openBooking} className={main}>{price ? "Buy a ticket" : "Reserve my place"}</button>)}
            </div>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button type="button" onClick={share} className={side}><Share2 className="h-4 w-4" aria-hidden="true" /> Share</button>
              {isHost && <button type="button" onClick={() => setEditing(true)} className={side}><Pencil className="h-4 w-4" aria-hidden="true" /> Edit</button>}
              {isHost && state !== "ended" && <button type="button" onClick={() => setBoosting(true)} className={side}>Promote</button>}
              {!isHost && <button type="button" onClick={() => setReporting(true)} className="inline-flex h-11 items-center gap-2 px-3 text-[15px] text-muted-foreground hover:text-destructive"><Flag className="h-4 w-4" aria-hidden="true" /> Report</button>}
            </div>
          </div>
        </div>

        {event.description && (
          <section className="mt-12 max-w-3xl md:mt-16">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground md:text-[28px]">About this event</h2>
            <FormattedDescription text={event.description} className="mt-4 text-base leading-relaxed text-foreground/85" />
          </section>
        )}

        {isHost && (
          <section id="attendees" className="mt-12 max-w-3xl md:mt-16">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground md:text-[28px]">Who is coming</h2>
            <p className="mt-1.5 text-muted-foreground">{attendees.length ? `${attendees.length} ${attendees.length === 1 ? "person" : "people"}. Only you can see this list.` : "Nobody yet. Share the event to invite people. Only you will see this list."}</p>
            {attendees.length > 0 && (
              <ul className="mt-4 divide-y divide-border border-y border-border">
                {attendees.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="min-w-0"><p className="truncate font-semibold text-foreground">{a.name}</p><p className="text-sm text-muted-foreground">{a.ticket_type === "paid" ? "Paid" : "Free"}, {format(new Date(a.created_at), "d MMM, h:mm a")}</p></div>
                    <a href={`tel:${a.phone}`} className="inline-flex min-h-11 shrink-0 items-center font-semibold text-primary hover:underline">{a.phone}</a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {more.length > 0 && (
          <section className="mt-14 border-t border-border pt-10 md:mt-20">
            <div className="flex items-end justify-between gap-4"><h2 className="font-heading text-2xl font-bold tracking-tight text-foreground md:text-[28px]">Coming up next</h2><Link to="/events" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">All events</Link></div>
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-4 lg:gap-x-5">
              {more.map((m) => (
                <Link key={m.slug} to={`/events/${m.slug}`} className="group block min-w-0">
                  <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-secondary">{m.cover_image && <img src={optimizeImageUrl(m.cover_image, 500)} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
                  <h3 className="mt-3 line-clamp-2 font-semibold leading-snug text-foreground group-hover:text-primary">{m.title}</h3>
                  <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{[format(new Date(m.start_at), "d MMM"), m.is_virtual ? "Online" : m.location].filter(Boolean).join(", ")}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />

      <Dialog open={zoomed} onOpenChange={setZoomed}>
        <DialogContent className="max-w-5xl border-0 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">{event.title} poster</DialogTitle>
          <img src={images[photo]} alt={`${event.title} poster`} className="max-h-[88vh] w-full rounded-xl object-contain" />
        </DialogContent>
      </Dialog>

      <Dialog open={booking} onOpenChange={(open) => step === "form" && setBooking(open)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{price ? "Buy a ticket" : "Reserve your place"}</DialogTitle>
            <DialogDescription>{event.title}, {format(start, "d MMMM")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={book} className="space-y-4">
            <div><Label htmlFor="g-name">Your name</Label><Input id="g-name" autoComplete="name" required className="mt-1.5 h-12 text-base" value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} /></div>
            <div><Label htmlFor="g-phone">{price ? "M-Pesa number" : "Phone number"}</Label><Input id="g-phone" type="tel" autoComplete="tel" required placeholder="0712 345 678" className="mt-1.5 h-12 text-base" value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} /></div>
            <div><Label htmlFor="g-email">Email (optional)</Label><Input id="g-email" type="email" autoComplete="email" className="mt-1.5 h-12 text-base" value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} /></div>
            <p className="text-sm text-muted-foreground">{step === "waiting" ? "Check your phone and enter your M-Pesa PIN. Keep this page open." : `The host sees your name and phone number.${price ? " We send the payment request to your phone." : ""}`}</p>
            <Button type="submit" disabled={step !== "form"} className="h-14 w-full text-base font-bold">{step !== "form" && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}{step === "waiting" ? "Waiting for M-Pesa" : price ? `Pay KSh ${price.toLocaleString()}` : "Reserve my place"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <EditEventDialog event={editing ? event : null} onClose={() => setEditing(false)} onSaved={setEvent} />
      <BoostEventDialog open={boosting} onOpenChange={setBoosting} event={boosting ? { id: event.id, title: event.title } : null} />
      <ReportDialog open={reporting} onOpenChange={setReporting} kind="event" targetId={event.id} targetName={event.title} />
    </div>
  );
};

export default EventDetailsPage;
