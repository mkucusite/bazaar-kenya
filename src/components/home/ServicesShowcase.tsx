import { Link } from "react-router-dom";
import OptimizedImage from "@/components/OptimizedImage";
import SectionHeading from "@/components/home/SectionHeading";
import { SERVICE_TOPICS } from "@/lib/services";

const FEATURED = [
  { slug: "room-massage", label: "Room massage" },
  { slug: "hotel-rooms-and-short-stay", label: "Hotel rooms and short stays" },
  { slug: "car-hire", label: "Car hire" },
  { slug: "safari-packages", label: "Safaris and park trips" },
  { slug: "plumbers-and-electricians", label: "Plumbers and electricians" },
  { slug: "salons-and-braiding", label: "Salons and braiding" },
  { slug: "photographers-and-events", label: "Photographers and DJs" },
  { slug: "spa-day-packages", label: "Spa days" },
];

/** The most-requested services, each with its own landing page. */
const ServicesShowcase = () => (
  <section className="border-y border-border/70 bg-card">
    <div className="container-app py-9 md:py-14">
      <SectionHeading title="Services Kenyans are looking for" to="/services" linkLabel="All services" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {FEATURED.map(({ slug, label }) => {
          const topic = SERVICE_TOPICS.find((s) => s.slug === slug);
          if (!topic) return null;
          return (
            <Link key={slug} to={`/services/${slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
              <OptimizedImage src={topic.image} alt="" width={560} height={420} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-3.5 font-heading text-[15px] font-bold leading-snug text-white md:p-5 md:text-lg">{label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  </section>
);

export default ServicesShowcase;
