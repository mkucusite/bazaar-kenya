import Footer from "@/components/Footer";
import InfoSections from "@/components/InfoSections";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { INFO_PAGES } from "@/data/info-pages";

const AboutPage = () => (
  <div className="min-h-screen bg-background">
    <SEOHead title="About KenyaAdvert — Kenya's Trusted Classifieds" description="Learn about KenyaAdvert, Kenya's trusted classifieds marketplace connecting buyers and sellers across all 47 counties." canonical="https://www.kenyaadverts.com/about" ogImage="https://www.kenyaadverts.com/og/og-about.png" keywords="about KenyaAdvert, Kenya classifieds marketplace, online marketplace Kenya, who is KenyaAdvert, Kenya buy sell platform, trusted classifieds Kenya, Kenyan marketplace, 47 counties classifieds, safe online trading Kenya, KenyaAdvert mission, verified sellers Kenya, AI-powered classifieds, free ad posting Kenya, Nairobi online marketplace" />
    <Navbar />
    <PageHeader title="About KenyaAdvert" here="About" line="One place to sell things, get booked, hire people and reach voters, in all 47 counties." action={{ to: "/post", label: "Publish something" }} />
    <main><InfoSections items={INFO_PAGES["about"]} /></main>
    <Footer />
  </div>
);

export default AboutPage;
