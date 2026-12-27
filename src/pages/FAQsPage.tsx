import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import SEOHead from "@/components/SEOHead";
import { FAQS } from "@/data/info-pages";

const FAQsPage = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="FAQs — KenyaAdverts Buying & Selling Guide" description="Get answers about posting ads, payments, credits, and safety on KenyaAdvert. Everything you need to know about buying and selling in Kenya." canonical="https://www.kenyaadverts.com/faqs" ogImage="https://www.kenyaadverts.com/og/og-faqs.png" keywords="FAQs KenyaAdvert, help center, how to post ad Kenya, M-Pesa payment help, credits explained, classified ad help, seller questions Kenya, buyer FAQ, how to sell on KenyaAdvert, how to buy on KenyaAdvert, ad posting guide, safety questions, report ad, premium packages, boost ad help" />
      <Navbar />
      <PageHeader title="Common questions" here="FAQs" line="Posting, paying, contacting sellers and staying safe." />
      <main className="container-app py-6 md:py-10">
        <Accordion type="single" collapsible className="max-w-3xl">
          {FAQS.map((faq, i) => (
            <AccordionItem key={faq.q} value={`faq-${i}`} className="border-border/70">
              <AccordionTrigger className="py-5 text-left font-heading text-lg font-semibold leading-snug text-foreground hover:text-primary hover:no-underline">{faq.q}</AccordionTrigger>
              <AccordionContent className="pb-6 text-base leading-relaxed text-foreground/85">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="mt-8 text-base text-muted-foreground">Still stuck? Write to <a href="mailto:support&#64;kenyaadverts.com" className="font-bold text-primary hover:underline">support@kenyaadverts.com</a>.</p>
      </main>
      <Footer />
    </div>
  );
};

export default FAQsPage;
