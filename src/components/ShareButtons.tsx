import { Link2, Share2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

/** WhatsApp, Facebook, X and copy link. The phone's own share menu is used when there is one. */
const ShareButtons = ({ url, title }: { url: string; title: string }) => {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const cls = "inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied" });
    } catch {
      toast({ title: "Could not copy the link", description: url });
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      {[
        ["WhatsApp", `https://wa.me/?text=${t}%20${u}`],
        ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
        ["X", `https://twitter.com/intent/tweet?text=${t}&url=${u}`],
      ].map(([label, href]) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={cls}>{label}</a>
      ))}
      <button type="button" onClick={copy} className={cls}><Link2 className="h-4 w-4" aria-hidden="true" /> Copy link</button>
      {typeof navigator !== "undefined" && "share" in navigator && (
        <button type="button" onClick={() => navigator.share({ title, url }).catch(() => {})} className={cls}><Share2 className="h-4 w-4" aria-hidden="true" /> More</button>
      )}
    </div>
  );
};

export default ShareButtons;
