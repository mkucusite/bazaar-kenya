import { useEffect, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import RichDescriptionEditor from "@/components/RichDescriptionEditor";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KENYA_COUNTIES } from "@/data/mockData";
import { uploadAdPhoto } from "@/services/uploadService";
import { toast } from "sonner";
import type { ManagedAd, ManagedAdUpdate } from "./types";

interface EditAdDialogProps {
  open: boolean;
  ad: ManagedAd | null;
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, payload: ManagedAdUpdate) => Promise<void>;
}

const MAX_PHOTOS = 5;
const selectClass = "h-12 w-full rounded-lg border border-input bg-background px-3 text-base";

const EditAdDialog = ({ open, ad, saving, onOpenChange, onSave }: EditAdDialogProps) => {
  const [form, setForm] = useState<ManagedAdUpdate>({});
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!ad) return;
    setForm({
      title: ad.title, description: ad.description, price: ad.price, condition: ad.condition, is_negotiable: ad.is_negotiable,
      county: ad.county, town: ad.town, phone: ad.phone, whatsapp: ad.whatsapp, images: ad.images,
    });
  }, [ad]);

  if (!ad) return null;

  const set = <K extends keyof ManagedAdUpdate>(key: K, value: ManagedAdUpdate[K]) => setForm((prev) => ({ ...prev, [key]: value }));
  const photos = form.images || [];

  const addPhotos = async (files: File[]) => {
    const room = files.filter((f) => f.type.startsWith("image/")).slice(0, MAX_PHOTOS - photos.length);
    if (!room.length) return;
    setUploading(true);
    try {
      const added = await Promise.all(room.map((file) => uploadAdPhoto(file)));
      setForm((prev) => ({ ...prev, images: [...(prev.images || []), ...added] }));
    } catch {
      toast.error("The photo did not upload. Check your connection and try again.");
    }
    setUploading(false);
  };

  const text = (key: "title" | "town" | "phone" | "whatsapp", label: string, type = "text") => (
    <div className="grid gap-1.5">
      <Label htmlFor={`edit-${key}`}>{label}</Label>
      <Input id={`edit-${key}`} type={type} value={form[key] || ""} onChange={(e) => set(key, e.target.value)} className="h-12 text-base" />
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit ad</DialogTitle>
          <DialogDescription>Buyers see the changes as soon as you save.</DialogDescription>
        </DialogHeader>

        <div className="grid max-h-[65vh] gap-5 overflow-y-auto px-1">
          <div>
            <p className="text-sm font-medium text-foreground">Photos. The first one is the cover.</p>
            <ul className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {photos.map((src, i) => (
                <li key={src} className="relative">
                  <button type="button" onClick={() => set("images", [src, ...photos.filter((p) => p !== src)])} aria-label={i ? `Make photo ${i + 1} the cover` : "Cover photo"} className={`block w-full overflow-hidden rounded-lg ${i ? "" : "ring-2 ring-primary ring-offset-2 ring-offset-background"}`}>
                    <img src={src} alt="" className="aspect-square w-full bg-muted object-cover" />
                  </button>
                  {photos.length > 1 && (
                    <button type="button" onClick={() => set("images", photos.filter((p) => p !== src))} aria-label={`Remove photo ${i + 1}`} className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-card text-foreground shadow">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </li>
              ))}
              {photos.length < MAX_PHOTOS && (
                <li>
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-sm text-muted-foreground hover:border-primary">
                    {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />} Add
                    <input type="file" accept="image/*" multiple disabled={uploading} className="sr-only" onChange={(e) => { addPhotos(Array.from(e.target.files || [])); e.target.value = ""; }} />
                  </label>
                </li>
              )}
            </ul>
          </div>

          {text("title", "Title")}
          <div className="grid gap-1.5">
            <Label>Description</Label>
            <RichDescriptionEditor value={form.description || ""} onChange={(description) => set("description", description)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="edit-price">Price in KSh</Label>
              <Input id="edit-price" type="number" inputMode="numeric" min={0} value={form.price ?? ""} onChange={(e) => set("price", e.target.value === "" ? null : Number(e.target.value))} className="h-12 text-base" />
              <label className="flex min-h-10 items-center gap-2.5 text-sm text-foreground">
                <input type="checkbox" className="h-5 w-5" checked={!!form.is_negotiable} onChange={(e) => set("is_negotiable", e.target.checked)} /> Price can be negotiated
              </label>
            </div>
            <div className="grid content-start gap-1.5">
              <Label htmlFor="edit-condition">Condition</Label>
              <select id="edit-condition" value={form.condition || ""} onChange={(e) => set("condition", e.target.value || null)} className={selectClass}>
                <option value="">Does not apply</option>
                {["New", "Slightly Used", "Used", "Refurbished"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="edit-county">County</Label>
              <select id="edit-county" value={form.county || ""} onChange={(e) => set("county", e.target.value)} className={selectClass}>
                <option value="">Select</option>
                {KENYA_COUNTIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            {text("town", "Town or area")}
            {text("phone", "Phone", "tel")}
            {text("whatsapp", "WhatsApp", "tel")}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" className="h-12" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button className="h-12 font-bold" onClick={() => onSave(ad.id, { ...form, price: Number(form.price ?? 0), updated_at: new Date().toISOString() })} disabled={saving || uploading || !form.title?.trim() || !form.county || !form.phone}>
            {saving ? "Saving" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditAdDialog;
