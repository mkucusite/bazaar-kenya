import Footer from "@/components/Footer";
import InfoSections from "@/components/InfoSections";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";

const SECTIONS = [
  { title: "Acceptance of Terms", body: <p>By accessing or using KenyaAdvert (kenyaadverts.com), you agree to be bound by these Terms of Service. If you do not agree, do not use the platform.</p> },
  { title: "Platform Description", body: <p>KenyaAdvert is an online classifieds marketplace that connects buyers and sellers across Kenya. We do not own, sell, or buy any items listed on the platform. We serve as an intermediary to facilitate transactions between users.</p> },
  { title: "User Accounts", body: <p>You must provide accurate information when creating an account. You are responsible for maintaining the security of your account credentials. You must be at least 18 years old to use this service.</p> },
  { title: "Listing Guidelines", body: <p>Users must not post illegal items, counterfeit goods, stolen property, weapons, drugs, or any content that violates Kenyan law. KenyaAdvert reserves the right to remove any listing that violates these guidelines without notice.</p> },
  { title: "Payments & Credits", body: <p>Premium listing packages (Gold, Silver) require payment via M-Pesa. All payments are non-refundable once a listing has been published. Credits purchased on the platform have no cash value and cannot be transferred.</p> },
  { title: "Limitation of Liability", body: <p>KenyaAdvert is not responsible for the quality, safety, or legality of items listed. We are not liable for any disputes, losses, or damages arising from transactions between users. Users transact at their own risk.</p> },
  { title: "Contact", body: <p>For questions about these terms, <a href="mailto:support&#64;kenyaadverts.com">contact our support team</a>.</p> },
];

const TermsPage = () => (
  <div className="min-h-screen bg-background">
    <SEOHead title="Terms of Service — KenyaAdvert" description="Read the terms of service for KenyaAdvert. Understand the rules and guidelines for buying and selling on Kenya's trusted classifieds marketplace." canonical="https://www.kenyaadverts.com/terms" ogImage="https://www.kenyaadverts.com/og/og-terms.png" keywords="terms of service KenyaAdvert, user agreement Kenya classifieds, rules classifieds Kenya, KenyaAdvert terms, platform guidelines, buying rules Kenya, selling terms Kenya" />
    <Navbar />
    <PageHeader title="Terms of service" here="Terms of service" line="Last updated March 2026." />
    <main><InfoSections items={SECTIONS} /></main>
    <Footer />
  </div>
);

export default TermsPage;
