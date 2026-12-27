import Footer from "@/components/Footer";
import InfoSections from "@/components/InfoSections";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { INFO_PAGES } from "@/data/info-pages";

const PrivacyPage = () => (
  <div className="min-h-screen bg-background">
    <SEOHead title="Privacy Policy — KenyaAdvert" description="Read KenyaAdvert's privacy policy. Learn how we collect, use, and protect your personal information on Kenya's trusted classifieds marketplace." canonical="https://www.kenyaadverts.com/privacy" ogImage="https://www.kenyaadverts.com/og/og-privacy.png" keywords="privacy policy KenyaAdvert, data protection Kenya, personal information classifieds, user privacy Kenya, GDPR Kenya, data security, KenyaAdvert privacy, how we use your data" />
    <Navbar />
    <PageHeader title="Privacy policy" here="Privacy policy" line="Last updated March 2026." />
    <main><InfoSections items={INFO_PAGES["privacy"]} /></main>
    <Footer />
  </div>
);

export default PrivacyPage;
