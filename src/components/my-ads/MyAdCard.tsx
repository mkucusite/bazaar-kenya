import { Eye, EyeOff, MoreHorizontal, Pencil, Rocket, Share2, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import OptimizedImage from "@/components/OptimizedImage";
import { getAdPath } from "@/lib/ad-links";
import { formatAdDate, formatAdPrice, type ManagedAd } from "./types";

interface MyAdCardProps {
  ad: ManagedAd;
  /** Just posted or just changed. */
  highlight: boolean;
  onShare: (ad: ManagedAd) => void;
  onEdit: (ad: ManagedAd) => void;
  onDelete: (ad: ManagedAd) => void;
  onHide: (ad: ManagedAd, hide: boolean) => void;
  onBoost: (ad: ManagedAd, tier: "bump" | "silver" | "gold") => void;
}

const MyAdCard = ({ ad, highlight, onShare, onEdit, onDelete, onHide, onBoost }: MyAdCardProps) => {
  const live = ad.status === "active";
  const promoted = ad.badge === "gold" ? "Gold" : ad.badge === "silver" ? "Silver" : null;
  const views = ad.views_count || 0;

  return (
    <li className={`flex gap-4 py-5 sm:gap-5 ${highlight ? "-mx-3 rounded-xl bg-primary/5 px-3" : ""}`}>
      <Link to={getAdPath({ id: ad.id, title: ad.title, slug: ad.slug })} state={{ fromMyAds: true }} className="w-[104px] shrink-0 sm:w-44">
        <OptimizedImage src={ad.images?.[0]} alt="" width={352} height={264} className={`aspect-square w-full rounded-xl bg-muted object-cover sm:aspect-[4/3] ${live ? "" : "opacity-50 grayscale"}`} />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="line-clamp-2 text-base font-semibold leading-snug text-foreground sm:text-lg">
          <Link to={getAdPath({ id: ad.id, title: ad.title, slug: ad.slug })} state={{ fromMyAds: true }} className="hover:text-primary">{ad.title}</Link>
        </h2>
        <p className="mt-1 font-heading text-lg font-bold text-foreground">{formatAdPrice(ad.price)}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          <span className={live ? "font-semibold text-primary" : "font-semibold text-foreground"}>{live ? "Live" : ad.status === "pending" ? "Under review" : "Hidden"}</span>
          {`, posted ${formatAdDate(ad.created_at)}`}
          <span className="hidden sm:inline">, {views.toLocaleString()} {views === 1 ? "view" : "views"}</span>
        </p>
        {promoted && <p className="text-sm font-semibold text-amber-800 dark:text-gold">{promoted} until {formatAdDate(ad.expires_at)}</p>}

        <div className="mt-3 flex items-center gap-2">
          {live && ad.badge !== "gold" && (
            <Button className="h-11 gap-2 px-4 font-bold" onClick={() => onBoost(ad, ad.badge === "silver" ? "gold" : "bump")}>
              <Rocket className="hidden h-4 w-4 sm:block" aria-hidden="true" /> Promote
            </Button>
          )}
          {!live && ad.status !== "pending" && <Button className="h-11 px-4 font-bold" onClick={() => onHide(ad, false)}>Show again</Button>}
          <Button variant="outline" className="h-11 gap-2 px-4" onClick={() => onEdit(ad)}>
            <Pencil className="hidden h-4 w-4 sm:block" aria-hidden="true" /> Edit
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-11 w-11" aria-label={`More for ${ad.title}`}><MoreHorizontal className="h-5 w-5" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem className="min-h-11 gap-3" onClick={() => onShare(ad)}><Share2 className="h-4 w-4" /> Share</DropdownMenuItem>
              {ad.status !== "pending" && (
                <DropdownMenuItem className="min-h-11 gap-3" onClick={() => onHide(ad, live)}>
                  {live ? <><EyeOff className="h-4 w-4" /> Hide, sold or paused</> : <><Eye className="h-4 w-4" /> Show again</>}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="min-h-11 gap-3 text-destructive focus:text-destructive" onClick={() => onDelete(ad)}><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </li>
  );
};

export default MyAdCard;
