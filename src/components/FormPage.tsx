import type { ReactNode } from "react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import SEOHead from "@/components/SEOHead";

/** The frame around every "create something" form. Field sizes come from .form-page in index.css. */
const FormPage = ({ title, line, seoTitle, seoLine, canonical, children }: { title: string; line: string; seoTitle?: string; seoLine?: string; canonical?: string; children: ReactNode }) => (
  <div className="flex min-h-screen flex-col bg-background">
    <SEOHead title={seoTitle || `${title} | KenyaAdvert`} description={seoLine || line} canonical={canonical} robots="noindex, follow" />
    <Navbar />
    <main className="form-page container-app w-full flex-1 py-6 pb-16 md:py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-balance font-heading text-[30px] font-bold leading-tight tracking-tight text-foreground md:text-[40px]">{title}</h1>
        <p className="mt-1.5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground">{line}</p>
        {children}
      </div>
    </main>
    <Footer />
  </div>
);

/** One part of a form. */
export const FormSection = ({ title, line, children }: { title: string; line?: string; children: ReactNode }) => (
  <section className="space-y-5 border-t border-border pt-7">
    <div>
      <h2 className="font-heading text-xl font-bold text-foreground">{title}</h2>
      {line && <p className="mt-0.5 text-[15px] leading-relaxed text-muted-foreground">{line}</p>}
    </div>
    {children}
  </section>
);

export default FormPage;
