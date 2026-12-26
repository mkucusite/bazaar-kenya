import { useEffect, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import RichDescriptionEditor from "@/components/RichDescriptionEditor";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { EVENT_COLUMNS, eventImages, eventLink, type EventRow } from "@/lib/events";
import { uploadFile } from "@/services/uploadService";

interface Props {
  event: EventRow | null;
  onClose: () => void;
  onSaved: (event: EventRow) => void;
}

type Photo = { src: string; file?: File };

const localTime = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const EditEventDialog = ({ event, onClose, onSaved }: Props) => {
  const [form, setForm] = useState<Record<string, any>>({});
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [saving, setSaving] = useState(false);
  const [linkReady, setLinkReady] = useState(false);

  useEffect(() => {
    if (!event) return;
    setForm({
      title: event.title, description: event.description || "", location: event.location || "", host_name: event.host_name || "",
      start_at: localTime(event.start_at), end_at: localTime(event.end_at), is_paid: event.is_paid, ticket_price: event.ticket_price || "",
      is_virtual: event.is_virtual, virtual_link: "", capacity: event.capacity ?? "", external_tickets_link: event.external_tickets_link || "",
    });
    setPhotos(eventImages(event).slice(0, 3).map((src) => ({ src })));
    setLinkReady(false);
    let on = true;
    eventLink(event.id).then((link) => {
      if (!on) return;
      setForm((f) => ({ ...f, virtual_link: link || "" }));
      setLinkReady(true);
    });
    return () => { on = false; };
  }, [event]);

  const set = (key: string) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    if (!event) return;
    if (!form.title.trim() || !form.start_at) { toast.error("Add a name and a start time"); return; }
    if (form.end_at && form.end_at <= form.start_at) { toast.error("The event must end after it starts"); return; }
    if (form.is_paid && !(Number(form.ticket_price) > 0)) { toast.error("Add the ticket price"); return; }
    setSaving(true);
    try {
      const images = await Promise.all(photos.map((p) => (p.file ? uploadFile(p.file, "events") : p.src)));
      const payload = {
        title: form.title.trim(), description: form.description.trim() || null, host_name: form.host_name.trim() || null,
        location: form.is_virtual ? null : form.location.trim() || null, is_virtual: form.is_virtual,
        start_at: new Date(form.start_at).toISOString(), end_at: form.end_at ? new Date(form.end_at).toISOString() : null,
        is_paid: form.is_paid, ticket_price: form.is_paid ? Number(form.ticket_price) : 0,
        capacity: Number(form.capacity) > 0 ? Number(form.capacity) : null,
        external_tickets_link: form.external_tickets_link.trim() || null,
        cover_image: images[0] || null, gallery_images: images,
        ...(linkReady ? { virtual_link: form.is_virtual ? form.virtual_link.trim() || null : null } : {}),
      };
      const { data, error } = await supabase.from("events" as any).update(payload as any).eq("id", event.id).select(EVENT_COLUMNS).single();
      if (error) throw error;
      onSaved(data as unknown as EventRow);
      toast.success("Event updated");
      onClose();
    } catch (e) {
      toast.error((e as Error)?.message || "Could not save the event");
    } finally {
      setSaving(false);
    }
  };

  const field = (key: string, label: string, props: Record<string, unknown> = {}) => (
    <div>
      <Label htmlFor={`ev-${key}`}>{label}</Label>
      <Input id={`ev-${key}`} value={form[key] ?? ""} onChange={set(key)} className="mt-1.5 h-12 text-base" {...props} />
    </div>
  );
  const tick = (key: string, label: string) => (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
      <input type="checkbox" checked={!!form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))} className="h-5 w-5 accent-primary" /> {label}
    </label>
  );

  return (
    <Dialog open={!!event} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>Edit event</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {photos.map((p, i) => (
              <div key={p.src} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                <img src={p.src} alt={`Poster ${i + 1}`} className="h-full w-full object-cover" />
                <button type="button" aria-label={`Remove poster ${i + 1}`} onClick={() => setPhotos((all) => all.filter((x) => x !== p))} className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-background/95 text-foreground"><X className="h-4 w-4" /></button>
              </div>
            ))}
            {photos.length < 3 && (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-sm text-muted-foreground hover:border-primary hover:text-primary">
                <ImagePlus className="h-6 w-6" aria-hidden="true" /> Add poster
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => {
                  const added = Array.from(e.target.files || []).map((file) => ({ file, src: URL.createObjectURL(file) }));
                  setPhotos((all) => [...all, ...added].slice(0, 3));
                  e.target.value = "";
                }} />
              </label>
            )}
          </div>
          {field("title", "Event name")}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("start_at", "Starts", { type: "datetime-local" })}
            {field("end_at", "Ends (optional)", { type: "datetime-local" })}
          </div>
          {tick("is_virtual", "This event is online")}
          {form.is_virtual
            ? field("virtual_link", "Join link. Only people who reserve or buy a place see it.", { placeholder: "https://meet.google.com/...", disabled: !linkReady })
            : field("location", "Place")}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("host_name", "Host")}
            {field("capacity", "Places available (optional)", { type: "number", min: 1 })}
          </div>
          {tick("is_paid", "Sell tickets by M-Pesa")}
          {form.is_paid && field("ticket_price", "Ticket price in KSh", { type: "number", min: 1 })}
          {field("external_tickets_link", "Tickets or form on another website (optional)", { placeholder: "https://" })}
          <div>
            <Label>About the event</Label>
            <div className="mt-1.5"><RichDescriptionEditor value={form.description || ""} onChange={(description) => setForm((f) => ({ ...f, description }))} /></div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="h-12" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button className="h-12 px-6 font-bold" onClick={save} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditEventDialog;
