import Footer from "@/components/Footer";
import InfoSections from "@/components/InfoSections";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { INFO_PAGES } from "@/data/info-pages";

const TermsPage = () => (
  <div className="min-h-screen bg-background">
    <SEOHead title="Terms of Service — KenyaAdvert" description="Read the terms of service for KenyaAdvert. Understand the rules and guidelines for buying and selling on Kenya's trusted classifieds marketplace." canonical="https://www.kenyaadverts.com/terms" ogImage="https://www.kenyaadverts.com/og/og-terms.png" keywords="terms of service KenyaAdvert, user agreement Kenya classifieds, rules classifieds Kenya, KenyaAdvert terms, platform guidelines, buying rules Kenya, selling terms Kenya" />
    <Navbar />
    <PageHeader title="Terms of service" here="Terms of service" line="Last updated March 2026." />
    <main><InfoSections items={INFO_PAGES["terms"]} /></main>
    <Footer />
  </div>
);

export default TermsPage;
