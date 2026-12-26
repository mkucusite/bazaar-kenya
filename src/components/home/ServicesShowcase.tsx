import { Link } from "react-router-dom";
import OptimizedImage from "@/components/OptimizedImage";
import SectionHeading from "@/components/home/SectionHeading";
import { SERVICE_TOPICS } from "@/lib/services";

const PHOTOS = [
  { slug: "safari-packages", label: "Safaris and park trips", big: true },
  { slug: "hotel-rooms-and-short-stay", label: "Hotels and short stays" },
  { slug: "room-massage", label: "Massage and spa" },
  { slug: "car-hire", label: "Car hire" },
  { slug: "plumbers-and-electricians", label: "Plumbers and electricians" },
];

/** The rest of the directories, as plain links. */
const REST = [
  { to: "/doctors", label: "Doctors" },
  { to: "/salons", label: "Salons and barbers" },
  { to: "/restaurants", label: "Restaurants" },
  { to: "/schools", label: "Schools" },
  { to: "/gyms", label: "Gyms" },
  { to: "/developers", label: "Developers" },
  { to: "/event-services", label: "Photographers and DJs" },
];

const ServicesShowcase = () => (
  <section className="bg-card">
    <div className="container-app py-10 md:py-16">
      <SectionHeading title="Book someone good" to="/services" linkLabel="All services" />
      <div className="grid grid-cols-2 gap-3 md:h-[480px] md:grid-cols-4 md:grid-rows-2 md:gap-4">
        {PHOTOS.map(({ slug, label, big }) => {
          const topic = SERVICE_TOPICS.find((s) => s.slug === slug);
          if (!topic) return null;
          return (
            <Link
              key={slug}
              to={`/services/${slug}`}
              className={`group relative block overflow-hidden rounded-2xl bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring md:aspect-auto ${big ? "col-span-2 aspect-[16/10] md:row-span-2" : "aspect-square"}`}
            >
              <OptimizedImage src={topic.image} alt="" width={big ? 900 : 480} height={big ? 700 : 400} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
              <span className={`absolute inset-x-0 bottom-0 font-heading font-bold leading-tight text-white ${big ? "p-5 text-2xl md:p-7 md:text-3xl" : "p-4 text-base md:p-5 md:text-lg"}`}>{label}</span>
            </Link>
          );
        })}
      </div>
      <ul className="mt-5 flex flex-wrap gap-x-7">
        {REST.map((item) => (
          <li key={item.to}>
            <Link to={item.to} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-foreground underline decoration-border decoration-2 underline-offset-[6px] transition-colors hover:text-primary hover:decoration-primary">{item.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default ServicesShowcase;
