import { useEffect, useRef, type ReactNode } from "react";
import { Bell, BellRing, BarChart3, Briefcase, Calendar, Coins, FileText, Heart, MessagesSquare, Plus, Settings, ShieldCheck, Store } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import SEOHead from "@/components/SEOHead";
import { useAdmin } from "@/hooks/use-admin";

const GROUPS = [
  { title: "Selling", links: [
    { to: "/my-ads", label: "My ads", Icon: FileText },
    { to: "/my-listings", label: "My listings", Icon: Briefcase },
    { to: "/my-events", label: "My events", Icon: Calendar },
    { to: "/my-campaigns", label: "My campaigns", Icon: BarChart3 },
    { to: "/business-profile", label: "Business page", Icon: Store },
    { to: "/credits", label: "Credits and payments", Icon: Coins },
  ] },
  { title: "Buying", links: [
    { to: "/chats", label: "Chats", Icon: MessagesSquare },
    { to: "/favourites", label: "Saved ads", Icon: Heart },
    { to: "/alerts", label: "Search alerts", Icon: BellRing },
  ] },
  { title: "Account", links: [
    { to: "/notifications", label: "Notifications", Icon: Bell },
    { to: "/settings", label: "Settings", Icon: Settings },
  ] },
];

interface Props {
  title: string;
  line?: string;
  /** The one main thing to do here. */
  action?: { to: string; label: string };
  /** A button that is not a link, for example "Mark all read". */
  extra?: ReactNode;
  children: ReactNode;
}

/** Every signed-in page: the same menu, so no page is a dead end. */
const AccountLayout = ({ title, line, action, extra, children }: Props) => {
  const { pathname } = useLocation();
  const { isAdmin } = useAdmin();
  const strip = useRef<HTMLDivElement>(null);
  const groups = isAdmin ? [...GROUPS, { title: "Staff", links: [{ to: "/admin", label: "Admin", Icon: ShieldCheck }] }] : GROUPS;

  // On a phone the current page may be off the edge of the strip.
  useEffect(() => {
    const row = strip.current;
    const here = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && here) row.scrollLeft = here.offsetLeft - 16;
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SEOHead title={`${title} | KenyaAdvert`} description={line || title} canonical={`https://www.kenyaadverts.com${pathname}`} robots="noindex, follow" />
      <Navbar />

      <nav aria-label="Your account" className="border-b border-border/70 bg-card lg:hidden">
        <div ref={strip} className="relative flex gap-2 overflow-x-auto px-4 py-2.5 scrollbar-hide">
          {groups.flatMap((g) => g.links).map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              aria-current={pathname === to ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors ${pathname === to ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </nav>

      <div className="container-app w-full flex-1 py-6 md:py-9 lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:items-start lg:gap-14">
        <nav aria-label="Your account" className="sticky top-36 hidden space-y-6 lg:block">
          {groups.map((g) => (
            <div key={g.title}>
              <h2 className="px-3 text-sm font-bold text-foreground">{g.title}</h2>
              <ul className="mt-1.5">
                {g.links.map(({ to, label, Icon }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      aria-current={pathname === to ? "page" : undefined}
                      className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors ${pathname === to ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" /> {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <main className="min-w-0">
          <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:mb-8">
            <div className="min-w-0">
              <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight text-foreground md:text-[36px]">{title}</h1>
              {line && <p className="mt-1.5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground">{line}</p>}
            </div>
            {extra}
            {action && (
              <Link to={action.to} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-primary px-5 font-bold text-primary-foreground transition-colors hover:bg-primary/90 sm:self-end">
                <Plus className="h-5 w-5" aria-hidden="true" /> {action.label}
              </Link>
            )}
          </header>
          {children}
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default AccountLayout;
