import { lazy, Suspense, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CreditCard, Download, FileText, Flag, LayoutDashboard, List, LogOut, Megaphone, Menu, Search, Tag, Users, ExternalLink } from "lucide-react";
import AdminPinGate from "@/components/admin/AdminPinGate";
import { Loading } from "@/components/admin/kit";
import LogoImage from "@/components/LogoImage";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/hooks/use-admin";

const AdminOverview = lazy(() => import("@/components/admin/AdminOverview"));
const AdminReports = lazy(() => import("@/components/admin/AdminReports"));
const AdminListings = lazy(() => import("@/components/admin/AdminListings"));
const AdminCampaigns = lazy(() => import("@/components/admin/AdminCampaigns"));
const AdminDigitalProducts = lazy(() => import("@/components/admin/AdminDigitalProducts"));
const AdminPayments = lazy(() => import("@/components/admin/AdminPayments"));
const AdminPrices = lazy(() => import("@/components/admin/AdminPrices"));
const AdminUsers = lazy(() => import("@/components/admin/AdminUsers"));
const AdminBlogGenerator = lazy(() => import("@/components/admin/AdminBlogGenerator"));
const AdminSearchTitles = lazy(() => import("@/components/admin/AdminSearchTitles"));

const GROUPS = [
  { title: "Today", items: [
    { id: "overview", label: "Overview", Icon: LayoutDashboard },
    { id: "reports", label: "Reports", Icon: Flag },
  ] },
  { title: "On the site", items: [
    { id: "listings", label: "Listings", Icon: List },
    { id: "campaigns", label: "Campaigns", Icon: Megaphone },
    { id: "digital", label: "Digital store", Icon: Download },
    { id: "blog", label: "Blog", Icon: FileText },
    { id: "google", label: "Google titles", Icon: Search },
  ] },
  { title: "Money and people", items: [
    { id: "payments", label: "Payments", Icon: CreditCard },
    { id: "prices", label: "Prices", Icon: Tag },
    { id: "people", label: "People", Icon: Users },
  ] },
];
const ITEMS = GROUPS.flatMap((g) => g.items);

const AdminPage = () => {
  const { user, signOut } = useAuth();
  const { isAdmin, loadingAdmin } = useAdmin();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [menu, setMenu] = useState(false);
  // Links in notifications open a section directly, e.g. /admin?tab=payments.
  const tab = ITEMS.find((t) => t.id === params.get("tab")) || ITEMS[0];
  const go = (id: string) => { setMenu(false); setParams(id === "overview" ? {} : { tab: id }); window.scrollTo(0, 0); };

  const head = <SEOHead title="Admin | KenyaAdvert" description="Staff area of KenyaAdvert, for managing listings, reports and payments." canonical="https://www.kenyaadverts.com/admin" robots="noindex, nofollow" />;
  if (loadingAdmin || !user) return <>{head}<Loading /></>;
  if (!isAdmin) return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      {head}
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-center">
        <h1 className="font-heading text-xl font-bold text-foreground">This area is for staff</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">The account you are signed in with is not a staff account.</p>
        <Button asChild className="mt-5 h-11 w-full"><Link to="/">Go to the home page</Link></Button>
      </div>
    </main>
  );

  const nav = (
    <div className="flex h-full flex-col">
      <Link to="/admin" onClick={() => setMenu(false)} className="flex items-center gap-2.5 px-5 py-3.5"><LogoImage alt="KenyaAdvert" className="h-9" /><span className="font-heading font-bold text-foreground">Admin</span></Link>
      <nav aria-label="Admin" className="flex-1 space-y-3 overflow-y-auto px-3 [scrollbar-width:thin]">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <p className="px-3 pb-1 text-sm text-muted-foreground">{g.title}</p>
            {g.items.map(({ id, label, Icon }) => (
              <button key={id} type="button" onClick={() => go(id)} aria-current={tab.id === id ? "page" : undefined}
                className={`flex h-11 w-full items-center gap-3 rounded-lg px-3 text-[15px] font-semibold transition-colors lg:h-9 ${tab.id === id ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"}`}>
                <Icon className="h-[18px] w-[18px]" />{label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-border px-3 py-2">
        <Link to="/" className="flex h-11 lg:h-9 items-center gap-3 rounded-lg px-3 text-[15px] font-semibold text-foreground hover:bg-muted"><ExternalLink className="h-[18px] w-[18px]" />View site</Link>
        <button type="button" onClick={async () => { sessionStorage.removeItem("ka_admin_open"); await signOut(); navigate("/login"); }} className="flex h-11 lg:h-9 w-full items-center gap-3 rounded-lg px-3 text-[15px] font-semibold text-foreground hover:bg-muted"><LogOut className="h-[18px] w-[18px]" />Sign out</button>
      </div>
    </div>
  );

  return (
    <AdminPinGate userId={user.id}>
      {head}
      <div className="min-h-screen bg-muted/40">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border bg-card lg:block">{nav}</aside>
        <div className="lg:pl-64">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card px-4 md:px-6">
            <Sheet open={menu} onOpenChange={setMenu}>
              <SheetTrigger asChild><Button variant="ghost" size="icon" className="h-11 w-11 lg:hidden" aria-label="Open the admin menu"><Menu className="h-5 w-5" /></Button></SheetTrigger>
              <SheetContent side="left" className="w-72 p-0"><SheetTitle className="sr-only">Admin menu</SheetTitle>{nav}</SheetContent>
            </Sheet>
            <h1 className="font-heading text-xl font-bold text-foreground">{tab.label}</h1>
          </header>
          <main className="mx-auto w-full max-w-6xl p-4 pb-24 md:p-6 lg:pb-10">
            <Suspense fallback={<Loading />}>
              {tab.id === "overview" && <AdminOverview go={go} />}
              {tab.id === "reports" && <AdminReports />}
              {tab.id === "listings" && <AdminListings />}
              {tab.id === "campaigns" && <AdminCampaigns />}
              {tab.id === "digital" && <div className="rounded-2xl border border-border bg-card p-4 md:p-5"><AdminDigitalProducts /></div>}
              {tab.id === "blog" && <AdminBlogGenerator />}
              {tab.id === "google" && <AdminSearchTitles />}
              {tab.id === "payments" && <AdminPayments />}
              {tab.id === "prices" && <AdminPrices />}
              {tab.id === "people" && <AdminUsers />}
            </Suspense>
          </main>
        </div>
      </div>
    </AdminPinGate>
  );
};

export default AdminPage;
