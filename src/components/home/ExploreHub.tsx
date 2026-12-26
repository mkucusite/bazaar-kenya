import {
  ArrowRight, Briefcase, Building2, CalendarDays, Car, Code2, Download, Dumbbell, GraduationCap, Hotel, Landmark, Megaphone,
  Newspaper, Palmtree, PartyPopper, Scissors, ShoppingBag, Sparkles, Stethoscope, UtensilsCrossed, Wrench,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useLocationPref } from "@/contexts/LocationContext";

const withCounty = (path: string, county: string | null) => (county ? `${path}?county=${encodeURIComponent(county)}` : path);

/** The four main parts of the site. */
const PILLARS = [
  { to: "/search", label: "Classifieds", line: "Cars, phones, property, land and furniture. Buy and sell anything.", icon: ShoppingBag },
  { to: "/wellness", label: "Book a service", line: "Massage and spa, salons, hotels, car hire, safaris and fundis.", icon: Sparkles },
  { to: "/politicians", label: "Politics 2027", line: "Governor, senator, MP, MCA and women rep aspirants.", icon: Landmark },
  { to: "/digital-store", label: "Digital store", line: "eBooks, templates, CVs and courses to download.", icon: Download },
];

/** Everything else, one tap away. */
const SECONDARY = [
  { to: "/jobs", label: "Jobs", icon: Briefcase },
  { to: "/doctors", label: "Doctors", icon: Stethoscope },
  { to: "/hotels", label: "Stays", icon: Hotel },
  { to: "/vehicles", label: "Car hire", icon: Car },
  { to: "/tours", label: "Safaris", icon: Palmtree },
  { to: "/restaurants", label: "Food", icon: UtensilsCrossed },
  { to: "/salons", label: "Salons", icon: Scissors },
  { to: "/artisans", label: "Fundis", icon: Wrench },
  { to: "/gyms", label: "Gyms", icon: Dumbbell },
  { to: "/schools", label: "Schools", icon: GraduationCap },
  { to: "/developers", label: "Developers", icon: Code2 },
  { to: "/event-services", label: "Event hire", icon: PartyPopper },
  { to: "/events", label: "Events", icon: CalendarDays },
  { to: "/blog", label: "Guides", icon: Newspaper },
  { to: "/business-profile", label: "Businesses", icon: Building2 },
  { to: "/banners", label: "Banners", icon: Megaphone },
];

const ExploreHub = () => {
  const { county } = useLocationPref();

  return (
    <section aria-label="Everything on KenyaAdvert" className="container-app pb-9 md:pb-14">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.12)]">
        <ul className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
          {PILLARS.map(({ to, label, line, icon: Icon }) => (
            <li key={to} className="bg-card">
              <Link to={withCounty(to, county)} className="group flex h-full flex-col p-4 transition-colors hover:bg-primary/5 sm:p-6">
                <span className="flex items-center justify-between">
                  <Icon className="h-7 w-7 text-primary" strokeWidth={1.6} aria-hidden="true" />
                  <ArrowRight className="h-5 w-5 text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-primary" aria-hidden="true" />
                </span>
                <span className="mt-4 block font-heading text-[17px] font-extrabold leading-tight text-foreground sm:text-xl">{label}</span>
                <span className="mt-1.5 block text-[13px] leading-snug text-muted-foreground sm:text-[15px]">{line}</span>
              </Link>
            </li>
          ))}
        </ul>

        <ul className="grid grid-cols-4 border-t border-border py-2 md:grid-cols-8">
          {SECONDARY.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link to={withCounty(to, county)} className="flex h-20 flex-col items-center justify-center gap-2 text-foreground transition-colors hover:bg-primary/5 hover:text-primary">
                <Icon className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-[13px] font-semibold leading-none">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default ExploreHub;
