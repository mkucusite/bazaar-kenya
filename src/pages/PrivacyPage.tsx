import Footer from "@/components/Footer";
import InfoSections from "@/components/InfoSections";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";

const SECTIONS = [
  { title: "Information We Collect", body: <p>We collect information you provide when registering (name, email, phone number), listing ads (photos, descriptions, location), and using the platform (search queries, page views). We also collect device information and IP addresses for security purposes.</p> },
  { title: "How We Use Your Information", body: <p>We use your data to: provide and improve our services, display your listings to potential buyers, send notifications about your ads and account, prevent fraud and abuse, and comply with Kenyan data protection laws.</p> },
  { title: "Information Sharing", body: <p>Your phone number is visible to potential buyers on your listings. We do not sell your personal data to third parties. We may share information with law enforcement when required by Kenyan law.</p> },
  { title: "Data Security", body: <p>We use encryption and secure cloud infrastructure to protect your data. However, no system is 100% secure. We recommend using strong passwords and not sharing your account credentials.</p> },
  { title: "Cookies", body: <p>We use cookies and local storage to remember your preferences (theme, search history) and keep you logged in. You can disable cookies in your browser, but some features may not work properly.</p> },
  { title: "Your Rights", body: <p>Under Kenya's Data Protection Act 2019, you have the right to access, correct, and delete your personal data. <a href="mailto:support&#64;kenyaadverts.com">Contact our support team</a> to exercise these rights.</p> },
];

const PrivacyPage = () => (
  <div className="min-h-screen bg-background">
    <SEOHead title="Privacy Policy — KenyaAdvert" description="Read KenyaAdvert's privacy policy. Learn how we collect, use, and protect your personal information on Kenya's trusted classifieds marketplace." canonical="https://www.kenyaadverts.com/privacy" ogImage="https://www.kenyaadverts.com/og/og-privacy.png" keywords="privacy policy KenyaAdvert, data protection Kenya, personal information classifieds, user privacy Kenya, GDPR Kenya, data security, KenyaAdvert privacy, how we use your data" />
    <Navbar />
    <PageHeader title="Privacy policy" here="Privacy policy" line="Last updated March 2026." />
    <main><InfoSections items={SECTIONS} /></main>
    <Footer />
  </div>
);

export default PrivacyPage;
