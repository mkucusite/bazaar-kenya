import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import InfoSections from "@/components/InfoSections";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";

const SECTIONS = [
  { title: "See it before you pay", body: <p>Do not send a deposit, a “booking fee” or delivery money for something you have not seen. If the seller will not let you look first, walk away.</p> },
  { title: "Meet somewhere busy", body: <p>Choose a mall, a petrol station or the front of a police station, in daylight. Bring someone with you when the item is valuable.</p> },
  { title: "Check it properly", body: <p>Switch on the phone, drive the car, count the cash. For land and houses, do a search at the lands office before paying anything.</p> },
  { title: "Pay with M-Pesa, not cash", body: <><p>M-Pesa leaves a record, and the name that appears should match the person in front of you.</p><p>Never share your PIN. If someone shows you a payment message, check your own balance before handing over the item, because messages can be faked.</p></> },
  { title: "Scams to know", body: <ul className="list-disc space-y-2 pl-5"><li>A landlord who wants a deposit before you view the house.</li><li>An imported phone at a very low price that needs a “shipping fee”.</li><li>A job that asks you to pay for registration.</li><li>Any investment that promises guaranteed returns.</li></ul> },
  { title: "Something looks wrong?", body: <p>Press Report on the ad, or write to <a href="mailto:support&#64;kenyaadverts.com">support@kenyaadverts.com</a>. You can also read our <Link to="/faqs">common questions</Link>.</p> },
];

const SafetyTipsPage = () => (
  <div className="min-h-screen bg-background">
    <SEOHead title="Safety Tips — Stay Safe Buying & Selling" description="Essential safety tips for buying and selling on KenyaAdvert. Learn how to avoid scams, meet safely, and use M-Pesa for secure transactions in Kenya." canonical="https://www.kenyaadverts.com/safety-tips" ogImage="https://www.kenyaadverts.com/og/og-safety.png" keywords="safety tips Kenya, avoid scams Kenya, safe buying Kenya, safe selling Kenya, M-Pesa safety, online shopping safety, classifieds safety, meet in public Kenya, verify seller Kenya, fraud prevention Kenya, KenyaAdvert safety, secure transactions Kenya, buyer protection tips, seller safety guide" />
    <Navbar />
    <PageHeader title="Buy and sell safely" here="Safety tips" line="Most deals go well. These habits keep the bad ones away." />
    <main><InfoSections items={SECTIONS} /></main>
    <Footer />
  </div>
);

export default SafetyTipsPage;
