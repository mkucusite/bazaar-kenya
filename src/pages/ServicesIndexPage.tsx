import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import OptimizedImage from "@/components/OptimizedImage";
import OtherServices from "@/components/OtherServices";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { SERVICE_GROUPS, SERVICE_TOPICS } from "@/lib/services";

const ServicesIndexPage = () => (
  <div className="min-h-screen overflow-x-hidden bg-background">
    <SEOHead
      title="Services in Kenya — Massage, Car Hire, Fundis & More"
      description="Browse services in Kenya: room massage, spa days, car hire, safaris, plumbers, salons, photographers, gyms and doctors. Prices, providers and direct contacts."
      canonical="https://www.kenyaadverts.com/services"
      keywords="services in Kenya, room massage Nairobi, car hire Kenya, plumber near me Kenya, salon Nairobi, safari packages Kenya, photographers Kenya, gyms Nairobi"
    />
    <Navbar />
    <main className="pb-16 md:pb-0">
      <PageHeader
        title="Services in Kenya"
        here="Services"
        line="Pick a service to see typical prices, answers to common questions and people offering it in your county."
        action={{ to: "/post", label: "List your service" }}
      />

      <div className="container-app space-y-10 py-8 md:space-y-14 md:py-12">
        {SERVICE_GROUPS.map((group) => (
          <section key={group}>
            <h2 className="mb-4 font-heading text-[22px] font-bold tracking-tight text-foreground md:text-[28px]">{group}</h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4 lg:gap-x-5">
              {SERVICE_TOPICS.filter((s) => s.group === group).map((s) => (
                <Link key={s.slug} to={`/services/${s.slug}`} className="group block">
                  <span className="block aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
                    <OptimizedImage src={s.image} alt="" width={560} height={420} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  </span>
                  <span className="mt-3 block font-heading text-base font-bold leading-snug text-foreground group-hover:text-primary md:text-lg">{s.name}</span>
                  <span className="mt-1 hidden text-[15px] leading-relaxed text-muted-foreground md:line-clamp-2">{s.intro}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
      <OtherServices title="All directories" />
    </main>
    <Footer />
  </div>
);

export default ServicesIndexPage;
