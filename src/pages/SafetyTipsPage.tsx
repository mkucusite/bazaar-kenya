import Footer from "@/components/Footer";
import InfoSections from "@/components/InfoSections";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { INFO_PAGES } from "@/data/info-pages";

const SafetyTipsPage = () => (
  <div className="min-h-screen bg-background">
    <SEOHead title="Safety Tips — Stay Safe Buying & Selling" description="Essential safety tips for buying and selling on KenyaAdvert. Learn how to avoid scams, meet safely, and use M-Pesa for secure transactions in Kenya." canonical="https://www.kenyaadverts.com/safety-tips" ogImage="https://www.kenyaadverts.com/og/og-safety.png" keywords="safety tips Kenya, avoid scams Kenya, safe buying Kenya, safe selling Kenya, M-Pesa safety, online shopping safety, classifieds safety, meet in public Kenya, verify seller Kenya, fraud prevention Kenya, KenyaAdvert safety, secure transactions Kenya, buyer protection tips, seller safety guide" />
    <Navbar />
    <PageHeader title="Buy and sell safely" here="Safety tips" line="Most deals go well. These habits keep the bad ones away." />
    <main><InfoSections items={INFO_PAGES["safety-tips"]} /></main>
    <Footer />
  </div>
);

export default SafetyTipsPage;
