import { supabase } from "@/integrations/supabase/client";

/** Everything a visitor may read. The join link is private and comes from eventLink(). */
export const EVENT_COLUMNS =
  "id,slug,title,description,cover_image,gallery_images,start_at,end_at,location,is_virtual,host_name,ticket_price,is_paid,capacity,attendee_count,views_count,external_tickets_link,created_at,updated_at,user_id,is_published";

export type EventRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_image: string | null;
  gallery_images: string[] | null;
  start_at: string;
  end_at: string | null;
  location: string | null;
  is_virtual: boolean;
  host_name: string | null;
  ticket_price: number;
  is_paid: boolean;
  capacity: number | null;
  attendee_count: number;
  views_count: number | null;
  external_tickets_link: string | null;
  created_at: string;
  updated_at: string;
  user_id: string;
  is_published: boolean;
};

export const eventImages = (e: Pick<EventRow, "gallery_images" | "cover_image">) =>
  e.gallery_images?.length ? e.gallery_images : e.cover_image ? [e.cover_image] : [];

/** An event with no end time counts as over six hours after it starts. */
export const eventState = (e: Pick<EventRow, "start_at" | "end_at">, now = Date.now()): "upcoming" | "live" | "ended" => {
  const start = new Date(e.start_at).getTime();
  const end = e.end_at ? new Date(e.end_at).getTime() : start + 6 * 3_600_000;
  return now >= end ? "ended" : now >= start ? "live" : "upcoming";
};

/** Only http(s) links a host typed are ever opened. */
export const safeLink = (link?: string | null) => {
  const value = link?.trim();
  if (!value) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

/** Null unless the visitor is the host or holds a place. */
export const eventLink = async (eventId: string, place?: string | null) => {
  const { data } = await supabase.rpc("event_link" as any, { p_event: eventId, p_place: place || null } as any);
  return (data as unknown as string | null) || null;
};
