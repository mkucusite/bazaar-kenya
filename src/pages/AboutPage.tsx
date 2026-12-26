import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import InfoSections from "@/components/InfoSections";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";

const SECTIONS = [
  { title: "What you can do here", body: <ul className="list-disc space-y-2 pl-5"><li>Buy and sell in the <Link to="/search">marketplace</Link>.</li><li>Find a <Link to="/services">service</Link>: fundis, salons, car hire, hotels, doctors and more.</li><li>Look for work or post a <Link to="/jobs">job</Link>.</li><li>Host an <Link to="/events">event</Link> or sell a <Link to="/digital-store">digital product</Link>.</li><li>Follow or run a 2027 <Link to="/politics">campaign</Link>.</li></ul> },
  { title: "How it works", body: <p>People publish, and buyers call, WhatsApp or chat with them directly. KenyaAdvert does not own or deliver what is listed, so please read the <Link to="/safety-tips">safety tips</Link> before you pay anyone.</p> },
  { title: "What it costs", body: <p>A standard ad is free. You pay only for extra visibility, such as <Link to="/subscriptions">Silver and Gold ads</Link> or <Link to="/advertise">banner placements</Link>. Payments are by M-Pesa.</p> },
  { title: "Talk to us", body: <p>Write to <a href="mailto:support&#64;kenyaadverts.com">support@kenyaadverts.com</a> about anything: a problem, a partnership or help with your first ad.</p> },
];

const AboutPage = () => (
  <div className="min-h-screen bg-background">
    <SEOHead title="About KenyaAdvert — Kenya's Trusted Classifieds" description="Learn about KenyaAdvert, Kenya's trusted classifieds marketplace connecting buyers and sellers across all 47 counties." canonical="https://www.kenyaadverts.com/about" ogImage="https://www.kenyaadverts.com/og/og-about.png" keywords="about KenyaAdvert, Kenya classifieds marketplace, online marketplace Kenya, who is KenyaAdvert, Kenya buy sell platform, trusted classifieds Kenya, Kenyan marketplace, 47 counties classifieds, safe online trading Kenya, KenyaAdvert mission, verified sellers Kenya, AI-powered classifieds, free ad posting Kenya, Nairobi online marketplace" />
    <Navbar />
    <PageHeader title="About KenyaAdvert" here="About" line="One place to sell things, get booked, hire people and reach voters, in all 47 counties." action={{ to: "/post", label: "Publish something" }} />
    <main><InfoSections items={SECTIONS} /></main>
    <Footer />
  </div>
);

export default AboutPage;
