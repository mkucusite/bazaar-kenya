import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import OptimizedImage from "@/components/OptimizedImage";
import SectionHeading from "@/components/home/SectionHeading";
import { supabase } from "@/integrations/supabase/client";

const DigitalProductsRail = () => {
  const { data: items = [] } = useQuery({
    queryKey: ["home-digital-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("digital_products")
        .select("id,slug,title,price,images")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data || [];
    },
    staleTime: 5 * 60 * 1000,
  });
  if (items.length === 0) return null;

  return (
    <section className="border-y border-border/70 bg-card">
      <div className="container-app py-9 md:py-14">
        <SectionHeading title="Digital store" note="eBooks, templates, courses and software you download" to="/digital-store" />
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 scrollbar-hide sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-5 lg:px-0">
          {items.map((item) => (
            <Link key={item.id} to={`/digital-store/${item.slug || item.id}`} className="group flex w-[58vw] shrink-0 snap-start scroll-ml-4 flex-col sm:w-60 lg:w-auto">
              <span className="block aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
                <OptimizedImage src={item.images?.[0]} alt="" width={480} height={360} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </span>
              <span className="mt-3 line-clamp-3 font-heading text-[15px] font-bold leading-snug text-foreground group-hover:text-primary">{item.title}</span>
              <span className="mt-auto pt-2 text-[15px] font-bold text-primary">{item.price ? `KSh ${Number(item.price).toLocaleString()}` : "Free"}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default DigitalProductsRail;
