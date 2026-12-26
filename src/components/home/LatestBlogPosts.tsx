import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import OptimizedImage from "@/components/OptimizedImage";
import SectionHeading from "@/components/home/SectionHeading";
import { supabase } from "@/integrations/supabase/client";

const LatestBlogPosts = () => {
  const { data: posts = [] } = useQuery({
    queryKey: ["home-guides"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("slug,title,excerpt,image")
        .eq("is_published", true)
        .order("updated_at", { ascending: false })
        .limit(3);
      if (error) throw error;
      return data || [];
    },
    staleTime: 5 * 60 * 1000,
  });
  if (posts.length === 0) return null;

  return (
    <section className="container-app py-9 md:py-14">
      <SectionHeading title="Guides and tips" to="/blog" linkLabel="All guides" />
      <div className="grid gap-5 md:grid-cols-3">
        {posts.map((post) => (
          <Link key={post.slug} to={`/blog/${post.slug}`} className="group flex items-center gap-4 md:block">
            <span className="block h-24 w-32 shrink-0 overflow-hidden rounded-2xl bg-muted md:aspect-[16/9] md:h-auto md:w-full">
              <OptimizedImage src={post.image} alt="" width={640} height={360} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            </span>
            <span className="line-clamp-3 min-w-0 font-heading text-base font-bold leading-snug text-foreground group-hover:text-primary md:mt-3 md:text-lg">{post.title}</span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default LatestBlogPosts;
