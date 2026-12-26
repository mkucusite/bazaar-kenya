import { Heart, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import OptimizedImage from "@/components/OptimizedImage";
import { useFavourite } from "@/hooks/use-favourite";
import { getAdPath } from "@/lib/ad-links";
import { cleanTitle, priceLabel, type HomeAdRow } from "@/lib/distinct-ads";

const MONTH = 30 * 24 * 60 * 60 * 1000;

/** Only recent ads show their age. */
const postedLabel = (date: string | null) => {
  if (!date) return "";
  const age = Date.now() - new Date(date).getTime();
  if (age > MONTH) return "";
  const days = Math.floor(age / 86_400_000);
  return days < 1 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`;
};

/** "New" means something on goods, not on land, jobs or livestock. */
const GOODS = ["Electronics", "Home, Garden & Kids", "Vehicles", "Car Parts & Accessories", "Deals", "Fashion, Health & Beauty", "Building Supplies"];

const whatsAppLink = (ad: HomeAdRow) => {
  const digits = (ad.whatsapp || ad.phone || "").replace(/\D/g, "").replace(/^0/, "254");
  if (!digits) return null;
  const number = digits.startsWith("254") ? digits : `254${digits}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(`Hi, I'm interested in "${cleanTitle(ad.title)}" on KenyaAdvert`)}`;
};

const ListingCard = ({ ad, onMissing }: { ad: HomeAdRow; onMissing?: (id: string) => void }) => {
  const { saved, toggle } = useFavourite(ad.id);
  const title = cleanTitle(ad.title);
  const posted = postedLabel(ad.created_at);
  const chat = whatsAppLink(ad);
  const premium = ad.badge === "gold";
  const promoted = ad.badge === "silver";
  const isNew = ad.condition === "New" && GOODS.includes(ad.categories?.name || "");

  return (
    <article className="group relative flex h-full flex-col">
      <div className={`relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted ${premium ? "ring-2 ring-gold" : ""}`}>
        <OptimizedImage
          src={ad.images?.[0]}
          alt={title}
          width={480}
          height={360}
          onMissing={() => onMissing?.(ad.id)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {(premium || promoted || isNew) && (
          <span
            className={`absolute left-2 top-2 rounded-md px-2 py-1 text-[11px] font-bold leading-none ${
              premium ? "bg-gold text-amber-950" : "bg-card text-foreground"
            }`}
          >
            {premium ? "Featured" : promoted ? "Promoted" : "New"}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <p className="font-heading text-[17px] font-bold leading-none tracking-tight text-foreground">
          {priceLabel(ad.price)}
        </p>
        <h3 className="mt-2 line-clamp-2 text-sm font-medium leading-snug tracking-normal text-foreground/90">
          <Link
            to={getAdPath({ id: ad.id, title: ad.title, slug: ad.slug || undefined })}
            className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 group-hover:text-primary"
          >
            {title}
          </Link>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
          <p className="flex min-w-0 items-center gap-1 text-[13px] text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {ad.town || ad.county || "Kenya"}
              {posted && ` · ${posted}`}
            </span>
          </p>
          {chat && (
            <a
              href={chat}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`WhatsApp the seller of ${title}`}
              className="relative z-10 -mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#128C4A] transition-colors hover:bg-[#25D366]/15 dark:text-[#25D366]"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2Zm0 1.8a8.12 8.12 0 1 1-4.3 15.02l-.32-.2-2.86.83.85-2.78-.21-.33A8.12 8.12 0 0 1 12.04 3.8ZM8.6 7.32c-.17 0-.44.06-.67.32-.23.25-.88.86-.88 2.1s.9 2.43 1.03 2.6c.12.17 1.75 2.8 4.32 3.81 2.14.84 2.57.67 3.03.63.47-.04 1.5-.61 1.71-1.2.21-.6.21-1.1.15-1.2-.06-.11-.23-.17-.48-.3-.25-.12-1.5-.74-1.73-.82-.23-.08-.4-.13-.56.12-.17.26-.65.83-.8 1-.15.16-.3.18-.55.06a6.9 6.9 0 0 1-2.04-1.26 7.6 7.6 0 0 1-1.4-1.75c-.15-.25-.02-.39.1-.51.12-.11.26-.3.38-.44.13-.15.17-.26.25-.43.09-.17.05-.31-.02-.44-.06-.12-.55-1.36-.77-1.86-.2-.48-.4-.42-.56-.42l-.5-.01Z" />
              </svg>
            </a>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => toast.success(toggle() ? "Saved to favourites" : "Removed from favourites")}
        aria-label={saved ? `Remove ${title} from favourites` : `Save ${title}`}
        aria-pressed={saved}
        className="absolute right-0 top-0 z-10 flex h-12 w-12 items-center justify-center"
      >
        <span className={`flex h-8 w-8 items-center justify-center rounded-full bg-card shadow-sm transition-colors ${saved ? "text-destructive" : "text-foreground/70 hover:text-destructive"}`}>
          <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
        </span>
      </button>
    </article>
  );
};

export default ListingCard;
