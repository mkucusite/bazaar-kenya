import { useEffect, useState } from "react";
import { Menu, Search, Plus, MapPin, ChevronDown, Clock, TrendingUp } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import UserSidebar from "./UserSidebar";
import NotificationBell from "./NotificationBell";
import BrandLogo from "./BrandLogo";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { getAdPath } from "@/lib/ad-links";
import { CATEGORIES } from "@/data/mockData";
import { headerActionFor } from "@/lib/intent";
import type { Tables } from "@/integrations/supabase/types";
import { DIRECTORY_NAV_LINKS, MORE_NAV_LINKS } from "@/data/navigation";

const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const POPULAR_SEARCHES = [
  "Toyota", "iPhone", "Bedsitter", "Motorbike", "Laptops", "Land for sale", "Nairobi rentals"
];

type SearchSuggestion = Pick<Tables<"ads">, "id" | "title" | "county" | "town" | "price" | "images"> & {slug?: string;};

type NavItem = { to: string; label: string; mega?: "categories" | "more" | "politics" | "directory" };

const desktopNavLinks: NavItem[] = [
  { to: "/search", label: "Marketplace", mega: "categories" },
  { to: "/services", label: "Services", mega: "directory" },
  { to: "/politics", label: "Politics", mega: "politics" },
  { to: "/digital-store", label: "Digital store" },
  { to: "/about", label: "More", mega: "more" },
];

const politicsLinks = [
  { to: "/politics", label: "Politics home", desc: "Seats, campaigns, counties and parties" },
  { to: "/politicians", label: "All politicians", desc: "Search every profile" },
  { to: "/politicians?position=Governor", label: "Governors", desc: "47 county races" },
  { to: "/politicians?position=Senator", label: "Senators", desc: "Senate seats by county" },
  { to: "/politicians?position=Woman%20Rep", label: "Woman reps", desc: "One seat per county" },
  { to: "/politicians?position=MP", label: "MPs", desc: "Constituency seats" },
  { to: "/politicians?position=MCA", label: "MCAs", desc: "Ward seats" },
  { to: "/politics/new", label: "Post your campaign", desc: "Your photo, promises and contacts" },
];

const Navbar = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  // The homepage has its own large search box; the header one appears once that scrolls away.
  const isHome = location.pathname === "/";
  const [pastHero, setPastHero] = useState(false);
  const searchVisible = !isHome || pastHero;
  const headerAction = headerActionFor(location.pathname, location.search);

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setPastHero(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("ka_recent_searches");
      if (raw) setRecentSearches(JSON.parse(raw));
    } catch {}
  }, []);

  // The header box always shows what the results page is showing.
  useEffect(() => {
    setSearchQuery(location.pathname === "/search" ? new URLSearchParams(location.search).get("q") || "" : "");
    setShowSuggestions(false);
  }, [location.pathname, location.search]);

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    try {
      const raw = localStorage.getItem("ka_recent_searches");
      const list: string[] = raw ? JSON.parse(raw) : [];
      const filtered = [clean, ...list.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      localStorage.setItem("ka_recent_searches", JSON.stringify(filtered));
      setRecentSearches(filtered);
    } catch {}
  };

  const clearRecentSearches = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      localStorage.removeItem("ka_recent_searches");
    } catch {}
    setRecentSearches([]);
  };

  const handleQuickSearch = (term: string) => {
    saveRecentSearch(term);
    setSearchQuery(term);
    navigate(`/search?q=${encodeURIComponent(term)}`);
    setShowSuggestions(false);
  };

  useEffect(() => {
    const term = searchQuery.trim();
    if (term.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      const escaped = term.replace(/,/g, " ");
      const { data } = await supabase.
      from("ads").
      select("id,title,county,town,price,images,slug").
      eq("status", "active").
      or(`title.ilike.%${escaped}%,description.ilike.%${escaped}%`).
      order("created_at", { ascending: false }).
      limit(5);

      setSuggestions(data as SearchSuggestion[] || []);
    }, 180);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = searchQuery.trim();
    if (!term) {
      navigate("/search");
      setShowSuggestions(false);
      return;
    }
    saveRecentSearch(term);
    navigate(`/search?q=${encodeURIComponent(term)}`);
    setShowSuggestions(false);
  };

  const handleSelectSuggestion = (ad: SearchSuggestion) => {
    if (ad.title) saveRecentSearch(ad.title);
    navigate(getAdPath({ id: ad.id, title: ad.title, slug: (ad as any).slug }));
    setSearchQuery("");
    setShowSuggestions(false);
  };

  const navLinks = (
            <div className="hidden lg:flex items-center gap-0.5">
              {desktopNavLinks.map((item) => (
                <div key={item.to} className="group/nav relative">
                  <Link
                    to={item.to}
                    className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {item.label}
                    {item.mega && <ChevronDown className="w-3.5 h-3.5 opacity-60" />}
                  </Link>
                  {item.mega === "categories" && (
                    <div className="invisible opacity-0 group-hover/nav:visible group-hover/nav:opacity-100 group-focus-within/nav:visible group-focus-within/nav:opacity-100 transition-all duration-150 absolute left-0 top-full pt-2 z-50">
                      <div className="w-[680px] bg-card border border-border/60 rounded-2xl shadow-2xl p-4 grid grid-cols-3 gap-1">
                        {CATEGORIES.slice(0, 12).map((c) => (
                          <Link
                            key={c.name}
                            to={`/category/${toSlug(c.name)}`}
                            className="rounded-lg px-3 py-2 text-sm text-foreground hover:bg-primary/5 hover:text-primary transition-colors"
                          >
                            <span className="font-medium">{c.name}</span>
                            <span className="block text-[13px] text-muted-foreground truncate">{c.subcategories.slice(0, 2).join(" • ")}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  {item.mega === "politics" && (
                    <div className="invisible opacity-0 group-hover/nav:visible group-hover/nav:opacity-100 group-focus-within/nav:visible group-focus-within/nav:opacity-100 transition-all duration-150 absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50">
                      <div className="w-[560px] bg-card border border-border/60 rounded-2xl shadow-2xl p-3 grid grid-cols-2 gap-1">
                        {politicsLinks.map((p) => (
                          <Link
                            key={p.to}
                            to={p.to}
                            className="rounded-lg px-3 py-2 text-sm text-foreground hover:bg-primary/5 hover:text-primary transition-colors"
                          >
                            <span className="font-medium block">{p.label}</span>
                            <span className="block text-[13px] text-muted-foreground truncate">{p.desc}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  {item.mega === "directory" && (
                    <div className="invisible opacity-0 group-hover/nav:visible group-hover/nav:opacity-100 group-focus-within/nav:visible group-focus-within/nav:opacity-100 transition-all duration-150 absolute left-0 top-full pt-2 z-50">
                       <div className="w-[680px] bg-card border border-border/60 rounded-md shadow-2xl p-3 grid grid-cols-3 gap-1">
                         {DIRECTORY_NAV_LINKS.map((d) => (
                          <Link
                            key={d.to}
                            to={d.to}
                            className="rounded-lg px-3 py-2 text-sm text-foreground hover:bg-primary/5 hover:text-primary transition-colors"
                          >
                            <span className="font-medium block">{d.label}</span>
                            <span className="block text-[13px] text-muted-foreground truncate">{d.desc}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {item.mega === "more" && (
                    <div className="invisible opacity-0 group-hover/nav:visible group-hover/nav:opacity-100 group-focus-within/nav:visible group-focus-within/nav:opacity-100 transition-all duration-150 absolute right-0 top-full pt-2 z-50">
                      <div className="w-60 bg-card border border-border/60 rounded-2xl shadow-2xl py-2">
                        {MORE_NAV_LINKS.map((m) => (
                          <Link key={m.to} to={m.to} className="block px-4 py-2 text-sm text-foreground hover:bg-primary/5 hover:text-primary transition-colors">
                            {m.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              ))}
            </div>
  );

  return (
    <>
      <nav className="sticky top-0 z-50 border-b border-border bg-card">
        <div className="container-app hidden h-[72px] items-center gap-5 md:flex">
          <div className="flex min-w-0 items-center gap-4 xl:gap-6">
            <button onClick={() => setSidebarOpen(true)} className="rounded-lg p-2.5 hover:bg-muted transition-colors" aria-label="Open menu">
              <Menu className="w-5 h-5 text-foreground" />
            </button>
            <BrandLogo className="shrink-0" />
          </div>

          {!searchVisible && <div className="flex flex-1 justify-center">{navLinks}</div>}

          {searchVisible && (
          <form onSubmit={handleSearch} className="relative mx-auto flex-1 max-w-3xl">
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder="Search for anything..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="h-11 w-full rounded-md border border-input bg-muted/40 pl-4 pr-40 text-sm text-foreground placeholder:text-muted-foreground transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              
              <div className="absolute right-2 flex items-center gap-1">
                <button type="submit" className="flex h-8 items-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
                  <Search className="w-4 h-4" />
                  <span>Search</span>
                </button>
              </div>
            </div>

            {showSuggestions && (
              <div className="absolute top-12 left-0 right-0 bg-card border border-border/60 rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in-0 duration-150">
                {searchQuery.trim().length >= 2 ? (
                  suggestions.length > 0 ? (
                    <div>
                      {suggestions.map((ad) => (
                        <button
                          key={ad.id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSelectSuggestion(ad)}
                          className="w-full flex items-center gap-3 p-3 hover:bg-muted/60 transition-colors text-left border-b border-border/40 last:border-b-0"
                        >
                          <img src={ad.images?.[0] || "/placeholder.svg"} alt={ad.title} className="w-12 h-10 rounded-md object-cover flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-foreground truncate">{ad.title}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {ad.town ? `${ad.town}, ${ad.county}` : ad.county}
                            </p>
                          </div>
                          <p className="text-xs font-semibold text-primary">KSh {Number(ad.price || 0).toLocaleString()}</p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 text-xs text-center text-muted-foreground">
                      No matching listings found for "{searchQuery}"
                    </div>
                  )
                ) : (
                  <div className="p-3.5 space-y-3">
                    {recentSearches.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5 px-0.5">
                          <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Recent Searches
                          </span>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={clearRecentSearches}
                            className="text-xs text-muted-foreground hover:text-foreground"
                          >
                            Clear
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {recentSearches.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => handleQuickSearch(term)}
                              className="inline-flex items-center gap-1 rounded-lg bg-muted/60 px-2.5 py-1 text-xs text-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            >
                              <Clock className="w-2.5 h-2.5 opacity-60" />
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1.5 px-0.5 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3 text-primary" /> Popular Searches
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {POPULAR_SEARCHES.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleQuickSearch(term)}
                            className="rounded-lg border border-border/60 bg-background px-2.5 py-1 text-xs text-foreground hover:border-primary hover:text-primary transition-colors"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </form>
          )}

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <NotificationBell />
            ) : (
              <Link to="/login" className="inline-flex h-11 items-center whitespace-nowrap rounded-lg px-3 text-[15px] font-semibold text-foreground hover:bg-muted">
                Sign in
              </Link>
            )}
            <Link to={headerAction.href}>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold px-5 rounded-xl shadow-sm h-11 text-base">
                <Plus className="w-4 h-4 mr-1.5" /> {headerAction.label}
              </Button>
            </Link>
          </div>
        </div>

        {!isHome && (
          <div className="hidden border-t border-border/60 lg:block">
            <div className="container-app flex h-11 items-center">{navLinks}</div>
          </div>
        )}

        <div className="md:hidden">
          <div className="flex items-center justify-between px-4 h-14">
            <div className="flex items-center gap-2">
              <button onClick={() => setSidebarOpen(true)} className="-ml-2 flex h-11 w-11 items-center justify-center" aria-label="Open menu">
                <Menu className="w-5 h-5 text-foreground" />
              </button>
              <BrandLogo />
            </div>
            <div className="flex items-center gap-2">
              <NotificationBell />
              <Link to={headerAction.href}>
                <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold rounded-lg text-sm px-3.5 h-10">
                  <Plus className="w-3.5 h-3.5 mr-0.5" /> {headerAction.label.length > 9 ? "Publish" : headerAction.label}
                </Button>
              </Link>
            </div>
          </div>
          {searchVisible && (
          <form onSubmit={handleSearch} className={isHome ? "absolute inset-x-0 top-full border-b border-border bg-card px-4 pb-3" : "relative px-4 pb-3"}>
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder="Search for anything..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="w-full h-11 pl-4 pr-24 rounded-xl border border-input bg-muted/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-base"
              />
              
              <div className="absolute right-1.5 flex items-center gap-0.5">
                <button type="submit" className="p-2 bg-primary text-primary-foreground rounded-lg" aria-label="Search">
                  <Search className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {showSuggestions && (
              <div className="absolute top-12 left-4 right-4 bg-card border border-border/60 rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in-0 duration-150">
                {searchQuery.trim().length >= 2 ? (
                  suggestions.length > 0 ? (
                    <div>
                      {suggestions.map((ad) => (
                        <button
                          key={ad.id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSelectSuggestion(ad)}
                          className="w-full flex items-center gap-2 p-2.5 hover:bg-muted/60 transition-colors text-left border-b border-border/40 last:border-b-0"
                        >
                          <img src={ad.images?.[0] || "/placeholder.svg"} alt={ad.title} className="w-10 h-9 rounded-md object-cover flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-foreground truncate">{ad.title}</p>
                            <p className="text-[13px] text-muted-foreground truncate">{ad.town ? `${ad.town}, ${ad.county}` : ad.county}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 text-xs text-center text-muted-foreground">
                      No matching listings
                    </div>
                  )
                ) : (
                  <div className="p-3 space-y-2.5">
                    {recentSearches.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-1 px-0.5">
                          <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" /> Recent
                          </span>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={clearRecentSearches}
                            className="text-xs text-muted-foreground hover:text-foreground"
                          >
                            Clear
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {recentSearches.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => handleQuickSearch(term)}
                              className="rounded-md bg-muted/60 px-2 py-0.5 text-xs text-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1 px-0.5 flex items-center gap-1">
                        <TrendingUp className="w-2.5 h-2.5 text-primary" /> Popular
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {POPULAR_SEARCHES.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleQuickSearch(term)}
                            className="rounded-md border border-border/60 bg-background px-2 py-0.5 text-xs text-foreground hover:border-primary hover:text-primary transition-colors"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </form>
          )}
        </div>
      </nav>

      <UserSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </>);

};

export default Navbar;