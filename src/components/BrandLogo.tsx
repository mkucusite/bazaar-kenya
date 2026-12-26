import { Link } from "react-router-dom";
import emblem from "@/assets/kenyaadvert-emblem.png";
import emblemDark from "@/assets/kenyaadvert-emblem-dark.png";

interface Props {
  /** compact = monogram only (mobile header), full = monogram + wordmark */
  variant?: "full" | "compact";
  className?: string;
}

const BrandLogo = ({ variant = "full", className = "" }: Props) => (
  <Link to="/" aria-label="KenyaAdvert home" className={`group inline-flex min-w-0 items-center gap-2 ${className}`}>
    <img src={emblem} alt="" width={44} height={44} className="h-10 w-10 shrink-0 dark:hidden md:h-11 md:w-11" />
    <img src={emblemDark} alt="" width={44} height={44} className="hidden h-10 w-10 shrink-0 dark:block md:h-11 md:w-11" />
    {variant === "full" && (
      <span className="truncate font-heading text-[17px] font-extrabold leading-none tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-[20px]">
        Kenya<span className="text-accent">Advert</span>
      </span>
    )}
  </Link>
);

export default BrandLogo;
