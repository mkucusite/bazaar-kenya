import { Facebook, Instagram, Twitter, Youtube } from "lucide-react";
import { Link } from "react-router-dom";
import BrandLogo from "@/components/BrandLogo";
import { CATEGORIES } from "@/data/mockData";
import { DIRECTORY_NAV_LINKS } from "@/data/navigation";

const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Every public section of the site, once. */
const COLUMNS: { title: string; links: { to: string; label: string }[] }[] = [
  { title: "Marketplace", links: CATEGORIES.slice(0, 12).map((c) => ({ to: `/category/${toSlug(c.name)}`, label: c.name })) },
  { title: "Services", links: [{ to: "/services", label: "All services" }, ...DIRECTORY_NAV_LINKS] },
  { title: "Politics", links: [
    { to: "/politics", label: "2027 race" },
    { to: "/politicians", label: "Politicians" },
    { to: "/politics/new", label: "Post your campaign" },
  ] },
  { title: "More", links: [
    { to: "/digital-store", label: "Digital store" },
    { to: "/events", label: "Events" },
    { to: "/banners", label: "Banner adverts" },
    { to: "/blog", label: "Guides and tips" },
  ] },
  { title: "Your account", links: [
    { to: "/post", label: "Publish something" },
    { to: "/my-ads", label: "My ads" },
    { to: "/business-profile", label: "Business page" },
    { to: "/credits", label: "Credits and payments" },
    { to: "/advertise", label: "Advertise with us" },
  ] },
  { title: "Help", links: [
    { to: "/about", label: "About us" },
    { to: "/faqs", label: "Common questions" },
    { to: "/safety-tips", label: "Safety tips" },
    { to: "/terms", label: "Terms" },
    { to: "/privacy", label: "Privacy" },
  ] },
];

const SOCIAL = [
  { Icon: Facebook, href: "https://www.facebook.com/kenyaadvert", label: "Facebook" },
  { Icon: Twitter, href: "https://x.com/kenyaadvert", label: "X" },
  { Icon: Instagram, href: "https://www.instagram.com/kenyaadvert", label: "Instagram" },
  { Icon: Youtube, href: "https://www.youtube.com/@kenyaadvert", label: "YouTube" },
];

const Column = ({ title, links }: (typeof COLUMNS)[number]) => (
  <div>
    <h2 className="font-heading text-base font-bold text-foreground">{title}</h2>
    <ul className="mt-2">
      {links.map((l) => (
        <li key={l.to}><Link to={l.to} className="flex min-h-10 items-center text-[15px] leading-tight text-muted-foreground transition-colors hover:text-primary md:min-h-9">{l.label}</Link></li>
      ))}
    </ul>
  </div>
);

const Footer = () => (
  <footer className="border-t border-border/70 bg-card pb-20 md:pb-0">
    <div className="container-app py-10 md:py-14">
      <div className="grid grid-cols-2 gap-x-6 gap-y-9 md:grid-cols-4 lg:gap-x-10">
        <Column {...COLUMNS[0]} />
        <Column {...COLUMNS[1]} />
        <div className="space-y-9"><Column {...COLUMNS[2]} /><Column {...COLUMNS[3]} /></div>
        <div className="space-y-9"><Column {...COLUMNS[4]} /><Column {...COLUMNS[5]} /></div>
      </div>
      <div className="mt-10 flex flex-col gap-5 border-t border-border/70 pt-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <BrandLogo />
          <a href="mailto:support&#64;kenyaadverts.com" className="inline-flex min-h-11 items-center text-[15px] font-semibold text-foreground hover:text-primary">support@kenyaadverts.com</a>
        </div>
        <div className="-ml-3 flex items-center md:ml-0">
          {SOCIAL.map(({ Icon, href, label }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-primary"><Icon className="h-5 w-5" /></a>
          ))}
        </div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">&copy; {new Date().getFullYear()} KenyaAdvert. Website by <a href="https://www.kenyaadverts.co.ke/" target="_blank" rel="noopener" className="font-semibold text-foreground underline underline-offset-2 hover:text-primary">KenyaAdverts Web Studio</a></p>
    </div>
  </footer>
);

export default Footer;
