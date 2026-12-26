import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { ImagePlus, Loader2, X } from "lucide-react";
import FormPage, { FormSection } from "@/components/FormPage";
import RichDescriptionEditor from "@/components/RichDescriptionEditor";
import { uploadFile } from "@/services/uploadService";
import { EVENT_TYPES } from "@/lib/eventTypes";

const CreateEventPage = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [coverFiles, setCoverFiles] = useState<File[]>([]);
  const [coverPreviews, setCoverPreviews] = useState<string[]>([]);

  const [form, setForm] = useState({
    title: "",
    description: "",
    start_date: "",
    start_time: "11:00",
    end_time: "13:00",
    location: "",
    virtual_link: "",
    is_virtual: false,
    host_name: "",
    is_paid: false,
    ticket_price: "0",
    capacity: "",
    category: "Other",
    external_tickets_link: "",
    is_listed: true,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      toast.error("Please sign in to create an event");
      navigate("/login?redirect=/events/new");
    }
  }, [user, authLoading, navigate]);

  const handleCovers = (files: FileList | null) => {
    const selected = Array.from(files || []).slice(0, 3);
    setCoverFiles(selected);
    setCoverPreviews(selected.map((file) => URL.createObjectURL(file)));
  };

  const removeCover = (index: number) => {
    setCoverFiles((prev) => prev.filter((_, i) => i !== index));
    setCoverPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.title.trim() || !form.start_date) {
      toast.error("Title and start date are required");
      return;
    }
    setSubmitting(true);
    try {
      const uploadedImages: string[] = [];
      for (const file of coverFiles) {
        uploadedImages.push(await uploadFile(file, "events"));
      }
      const coverUrl: string | null = uploadedImages[0] || null;

      const startISO = new Date(`${form.start_date}T${form.start_time || "11:00"}`).toISOString();
      const end = form.end_time ? new Date(`${form.start_date}T${form.end_time}`) : null;
      if (end && end.toISOString() <= startISO) end.setDate(end.getDate() + 1); // Runs past midnight.
      const endISO = end?.toISOString() || null;

      const { data, error } = await supabase
        .from("events" as any)
        .insert({
          user_id: user.id,
          title: form.title.trim(),
          description: form.description.trim() || null,
          cover_image: coverUrl,
          gallery_images: uploadedImages,
          start_at: startISO,
          end_at: endISO,
          location: form.is_virtual ? null : form.location.trim() || null,
          virtual_link: form.is_virtual ? form.virtual_link.trim() || null : null,
          is_virtual: form.is_virtual,
          host_name: form.host_name.trim() || null,
          is_paid: form.is_paid,
          ticket_price: form.is_paid ? Number(form.ticket_price) || 0 : 0,
          capacity: form.capacity ? Number(form.capacity) : null,
          category: form.category,
          external_tickets_link: form.external_tickets_link.trim() || null,
          is_published: true,
          is_listed: form.is_listed,
        } as any)
        .select("slug")
        .single();

      if (error) throw error;
      toast.success("Event created!");
      navigate(`/events/${(data as any).slug}`);
    } catch (err) {
      const m = err instanceof Error ? err.message : "Failed to create event";
      toast.error(m);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormPage title="Create an event" line="One page with your poster, date and place that people can share, reply to and buy tickets on." seoTitle="Create an Event | KenyaAdvert" canonical="https://www.kenyaadverts.com/events/new">
        <form onSubmit={onSubmit} className="mt-8 space-y-8">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <label className="relative block aspect-[16/9] w-full cursor-pointer overflow-hidden bg-card">
              {coverPreviews[0] ? (
                <img src={coverPreviews[0]} alt="Cover" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-foreground">
                  <ImagePlus className="h-7 w-7 text-primary" />
                  <span className="text-sm font-medium">Add your poster, up to 3 pictures</span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleCovers(e.target.files)}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
            {coverPreviews.length > 0 && (
              <div className="flex gap-2 overflow-x-auto border-t border-border bg-card p-3">
                {coverPreviews.map((src, index) => (
                  <div key={src} className="relative h-20 w-24 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                    <img src={src} alt={`Event image ${index + 1}`} className="h-full w-full object-cover" />
                    <button type="button" onClick={() => removeCover(index)} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-foreground shadow">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <FormSection title="The event">
          <div>
            <Label htmlFor="title">Event name</Label>
            <Input
              id="title"
              placeholder="Saturday Gospel Night"
              className="mt-1.5"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="col-span-2 sm:col-span-1">
                <Label className="mb-1.5 block">Date</Label>
                <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
              </div>
              <div>
                <Label className="mb-1.5 block">Start</Label>
                <Input type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
              </div>
              <div>
                <Label className="mb-1.5 block">End</Label>
                <Input type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label className="mb-1.5 block">Location</Label>
                <label className="flex min-h-10 items-center gap-2">
                  <Switch checked={form.is_virtual} onCheckedChange={(v) => setForm({ ...form, is_virtual: v })} />
                  Online event
                </label>
              </div>
              {form.is_virtual ? (
                <Input
                  placeholder="https://meet.google.com/..."
                  value={form.virtual_link}
                  onChange={(e) => setForm({ ...form, virtual_link: e.target.value })}
                />
              ) : (
                <Input
                  placeholder="e.g. KICC, Nairobi"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              )}
            </div>

            <div>
              <Label className="mb-1.5 block">Host name</Label>
              <Input placeholder="Your name or organization" value={form.host_name} onChange={(e) => setForm({ ...form, host_name: e.target.value })} />
            </div>

            <div>
              <Label className="mb-1.5 block">Description</Label>
              <RichDescriptionEditor value={form.description} onChange={(description) => setForm({ ...form, description })} placeholder="What's the event about? Add paragraphs, bullets, schedules, speakers and contact details." />
            </div>
          </FormSection>

          <FormSection title="Tickets and guests">
            <div>
              <Label className="mb-1.5 block">Event type</Label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between">
              <Label >Paid tickets</Label>
              <Switch checked={form.is_paid} onCheckedChange={(v) => setForm({ ...form, is_paid: v })} />
            </div>
            {form.is_paid && (
              <div>
                <Label className="mb-1.5 block">Ticket price (KSh)</Label>
                <Input type="number" min="1" value={form.ticket_price} onChange={(e) => setForm({ ...form, ticket_price: e.target.value })} />
                <p className="mt-1 text-sm text-muted-foreground">Guests pay by M-Pesa when they book.</p>
              </div>
            )}
            <div>
              <Label className="mb-1.5 block">Ticket link, if you sell them elsewhere</Label>
              <Input
                type="url"
                placeholder="https://eventbrite.com/..."
                value={form.external_tickets_link}
                onChange={(e) => setForm({ ...form, external_tickets_link: e.target.value })}
              />
              <p className="mt-1 text-sm text-muted-foreground">Buyers go straight to that site.</p>
            </div>
            <div>
              <Label className="mb-1.5 block">How many people can come</Label>
              <Input type="number" min="1" placeholder="Unlimited" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
            </div>
            <div className="flex items-start justify-between gap-3 rounded-lg border border-border p-4">
              <div>
                <Label>Show on the Events page</Label>
                <p className="mt-0.5 text-sm text-muted-foreground">Turn off to share it only by its link.</p>
              </div>
              <Switch checked={form.is_listed} onCheckedChange={(v) => setForm({ ...form, is_listed: v })} />
            </div>
          </FormSection>

          <Button type="submit" className="h-12 w-full text-base font-bold sm:w-auto sm:px-10" disabled={submitting}>
            {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating</> : "Create event"}
          </Button>
        </form>
    </FormPage>
  );
};

export default CreateEventPage;
