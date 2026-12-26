import { Link } from "react-router-dom";
import OptimizedImage from "@/components/OptimizedImage";
import SectionHeading from "@/components/home/SectionHeading";
import { KENYA_COUNTIES } from "@/data/mockData";

const locations = [
  { name: "Nairobi", countySlug: "nairobi", image: "https://images.unsplash.com/photo-1611348524140-53c9a25263d6?w=400&h=300&fit=crop" },
  { name: "Mombasa", countySlug: "mombasa", image: "https://images.unsplash.com/photo-1596005554384-d293674c91d7?w=400&h=300&fit=crop" },
  { name: "Kisumu", countySlug: "kisumu", image: "https://images.unsplash.com/photo-1489392191049-fc10c97e64b6?w=400&h=300&fit=crop" },
  { name: "Nakuru", countySlug: "nakuru", image: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=400&h=300&fit=crop" },
  { name: "Eldoret", countySlug: "uasin-gishu", image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop" },
  { name: "Kiambu", countySlug: "kiambu", image: "https://images.unsplash.com/photo-1518709766631-a6a7f45921c3?w=400&h=300&fit=crop" },
];

const countySlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const PopularLocations = () => {
  return (
    <section className="border-y border-border/70 bg-card">
      <div className="container-app py-9 md:py-14">
        <SectionHeading title="Popular locations" />
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {locations.map((loc) => (
            <Link
              key={loc.name}
              to={`/county/${loc.countySlug}`}
              className="group relative rounded-2xl overflow-hidden aspect-[4/3]"
            >
              <OptimizedImage 
                src={loc.image} 
                alt={loc.name} 
                width={400}
                height={300}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3">
                <h3 className="font-heading text-base font-bold text-white">{loc.name}</h3>
              </div>
            </Link>
          ))}
        </div>

        <details className="group mt-5">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center font-bold text-primary hover:underline">All 47 counties</summary>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 sm:grid-cols-4 lg:grid-cols-6">
            {KENYA_COUNTIES.map((c) => (
              <li key={c}>
                <Link to={`/county/${countySlug(c)}`} className="inline-flex min-h-10 items-center text-[15px] text-foreground/85 hover:text-primary hover:underline">{c}</Link>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
};

export default PopularLocations;
