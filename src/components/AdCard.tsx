import { BadgeCheck, Clock, Eye, Heart, MapPin, MessageCircle, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import type { Ad } from "@/data/mockData";
import { getAdPath } from "@/lib/ad-links";
import OptimizedImage from "@/components/OptimizedImage";
import ListingCard from "@/components/home/ListingCard";
import { priceLabel } from "@/lib/distinct-ads";
import { useFavourite } from "@/hooks/use-favourite";

interface AdCardProps {
  ad: Ad;
  variant?: "default" | "gold" | "silver";
  layout?: "grid" | "list";
}

const timeAgo = (dateStr?: string) => {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
};

const AdCard = ({ ad, variant = "default", layout = "grid" }: AdCardProps) => {
  const isGold = variant === "gold" || ad.badge === "gold";
  const isSilver = variant === "silver" || ad.badge === "silver";
  const shouldContainImage = /\b(car|vehicle|toyota|premio|vitz|axio|nissan|mazda|subaru|honda|mercedes|bmw|isuzu|truck|pickup|motorcycle|bike)\b/i.test(`${ad.title} ${ad.category}`);
  const isVerified = Boolean((ad as any).verified);
  const { saved, toggle } = useFavourite(ad.id);

  const handleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggle();
    import("sonner").then(({ toast }) => {
      toast.success(nowSaved ? "Saved to favourites" : "Removed from favourites");
    });
  };

  const handleCall = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    window.open(`tel:${ad.phone}`);
  };

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const raw = (ad.whatsapp || ad.phone).replace(/[^0-9]/g, "");
    const phone = raw.startsWith("0") ? "254" + raw.slice(1) : raw.startsWith("254") ? raw : "254" + raw;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(`Hi, I'm interested in "${ad.title}" on KenyaAdvert`)}`);
  };

  const price = priceLabel(ad.price);

  // -------- LIST LAYOUT (horizontal) --------
  if (layout === "list") {
    return (
      <Link
        to={getAdPath({ id: ad.id, title: ad.title, slug: ad.slug })}
        className="group block"
      >
        <div className={`relative flex gap-3 overflow-hidden rounded-xl border bg-card p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:gap-4 sm:p-3 ${
          isGold ? "border-amber-300/70 bg-gradient-to-br from-amber-50/70 to-card dark:from-amber-950/30 dark:to-card"
            : isSilver ? "border-slate-300/70" : "border-border/60"
        }`}>
          {isGold && (
            <span aria-hidden className="ribbon-gold">PREMIUM</span>
          )}
          <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-lg bg-muted sm:h-32 sm:w-40">
            <OptimizedImage
              src={ad.image}
              alt={ad.title}
              width={320}
              height={240}
              className={`h-full w-full ${shouldContainImage ? "object-contain" : "object-cover"} transition-transform duration-500 group-hover:scale-105`}
            />
            {ad.condition && (
              <span className={`absolute top-1.5 left-1.5 ${ad.condition === "New" ? "badge-new" : "badge-used"}`}>
                {ad.condition}
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="mb-1 flex items-start justify-between gap-2">
              <h3 className="line-clamp-2 font-semibold text-sm text-foreground sm:text-base">
                {ad.title}
              </h3>
              <button
                type="button"
                onClick={handleFav}
                aria-label={saved ? "Remove from favourites" : "Save to favourites"}
                aria-pressed={saved}
                className={`shrink-0 rounded-full p-1.5 transition-colors hover:bg-secondary ${saved ? "text-destructive" : "text-muted-foreground hover:text-destructive"}`}
              >
                <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
              </button>
            </div>
            <p className="mb-1.5 text-base font-bold text-primary sm:text-lg">{price}</p>
            <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground sm:text-xs">
              <span className="flex items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0" /> {ad.location}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" /> {timeAgo(ad.date)}
              </span>
              {ad.views > 0 && (
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" /> {ad.views}
                </span>
              )}
              {isVerified && (
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <BadgeCheck className="h-3 w-3" /> Verified
                </span>
              )}
            </div>
            <div className="mt-auto flex items-center gap-1.5">
              <button onClick={handleCall} aria-label={`Call about ${ad.title}`}
                className="flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-2 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90">
                <Phone className="h-3.5 w-3.5" /> <span>Call</span>
              </button>
              <button onClick={handleWhatsApp} aria-label={`WhatsApp about ${ad.title}`}
                className="flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-whatsapp px-2 text-xs font-semibold text-primary-foreground transition-all hover:brightness-110">
                <MessageCircle className="h-3.5 w-3.5" /> <span>WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <ListingCard
      ad={{
        id: ad.id,
        slug: ad.slug || null,
        title: ad.title,
        price: ad.price,
        county: ad.county,
        town: ad.location,
        images: ad.image ? [ad.image] : null,
        badge: isGold ? "gold" : isSilver ? "silver" : null,
        condition: ad.condition || null,
        phone: ad.phone,
        whatsapp: ad.whatsapp || null,
        created_at: ad.date,
        categories: ad.category ? { name: ad.category } : null,
      }}
    />
  );
};

export default AdCard;
