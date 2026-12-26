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
    <section className="container-app py-10 md:py-16">
      <SectionHeading title="Guides and tips" to="/blog" linkLabel="All guides" />
      <div className="grid gap-5 md:grid-cols-2 md:gap-8">
        {posts.map((post, i) => (
          <Link key={post.slug} to={`/blog/${post.slug}`} className={`group flex gap-4 md:gap-6 ${i === 0 ? "flex-col md:row-span-2" : "items-center"}`}>
            <span className={`block shrink-0 overflow-hidden rounded-2xl bg-muted ${i === 0 ? "aspect-[16/9] w-full" : "aspect-[4/3] w-32 md:w-52"}`}>
              <OptimizedImage src={post.image} alt="" width={i === 0 ? 800 : 416} height={i === 0 ? 450 : 312} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
            </span>
            <span className="min-w-0">
              <span className={`line-clamp-3 font-heading font-bold leading-snug text-foreground group-hover:text-primary ${i === 0 ? "text-xl md:text-2xl" : "text-base md:text-xl"}`}>{post.title}</span>
              {post.excerpt && <span className={`mt-1.5 text-[15px] leading-relaxed text-muted-foreground ${i === 0 ? "line-clamp-2" : "hidden md:line-clamp-2"}`}>{post.excerpt}</span>}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default LatestBlogPosts;
