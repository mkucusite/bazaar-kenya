import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import SEOHead from "@/components/SEOHead";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Loader2 } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import ShareButtons from "@/components/ShareButtons";
import { getBlogShareUrl } from "@/lib/ad-links";
import { supabase } from "@/integrations/supabase/client";

type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  image: string | null;
  category: string | null;
  author: string | null;
  read_time: string | null;
  created_at: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
};

const enrichBlogLinks = (html: string) => {
  const withMarkdownLinks = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
  const withBareLinks = withMarkdownLinks.replace(/(^|[\s>])(https?:\/\/[^\s<]+)/g, '$1<a href="$2">$2</a>');
  return withBareLinks.replace(/<a\s+([^>]*href=["'][^"']+["'][^>]*)>/gi, (match, attrs) => {
    const hasTarget = /\starget=/i.test(attrs);
    const hasRel = /\srel=/i.test(attrs);
    const href = attrs.match(/href=["']([^"']+)["']/i)?.[1] || "";
    const target = href.startsWith("http") && !hasTarget ? ' target="_blank"' : "";
    const rel = href.startsWith("http") && !hasRel ? ' rel="noopener noreferrer"' : "";
    return `<a ${attrs}${target}${rel}>`;
  });
};

const BlogPostPage = () => {
  const { slug } = useParams();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [related, setRelated] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("blog_posts" as any)
        .select("id,slug,title,excerpt,content,image,category,author,read_time,created_at,meta_title,meta_description")
        .eq("slug", slug!)
        .eq("is_published", true)
        .maybeSingle();

      const postData = data as any as BlogPost | null;
      setPost(postData);

      if (postData) {
        // Increment views via server-side function (works for public visitors too)
        void (async () => {
          const { error } = await supabase.rpc("increment_blog_post_views", { target_post_id: postData.id });
          if (error) console.error("increment_blog_post_views failed", error);
        })();

        const { data: rel } = await supabase
          .from("blog_posts" as any)
          .select("id,slug,title,excerpt,content,image,category,author,read_time,created_at")
          .eq("is_published", true)
          .neq("id", postData.id)
          .order("created_at", { ascending: false })
          .limit(3);
        setRelated((rel || []) as any);
      }
      setLoading(false);
    };
    if (slug) fetchData();
  }, [slug]);

  const formatDate = (d: string | null) => {
    if (!d) return "";
    return new Date(d).toLocaleDateString("en-KE", { year: "numeric", month: "long", day: "numeric" });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
        <Footer />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container-app py-16">
          <EmptyState title="We cannot find that article" line="It may have been moved or taken down." action={{ to: "/blog", label: "See all guides" }} />
        </main>
        <Footer />
      </div>
    );
  }

  const shareUrl = getBlogShareUrl(post.slug);

  // Strip -2/-3/-N suffixes for canonical to deduplicate near-identical posts
  const canonicalSlug = (post.slug || "").replace(/-\d+$/, "");
  const isDuplicateVariant = canonicalSlug !== (post.slug || "");
  const politicalKeywords = /\b(campaign|governor|senator|MP|MCA|aspirant|political|2027)\b/i;
  const isPolitical = politicalKeywords.test(`${post.title} ${post.excerpt || ""} ${post.content || ""}`);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "KenyaAdvert",
        url: "https://www.kenyaadverts.com",
        potentialAction: {
          "@type": "SearchAction",
          target: "https://www.kenyaadverts.com/search?q={search_term_string}",
          "query-input": "required name=search_term_string"
        }
      },
      {
        "@type": "Article",
        headline: post.meta_title || post.title,
        description: post.meta_description || post.excerpt || "",
        image: post.image || "https://www.kenyaadverts.com/og/og-blog.png",
        datePublished: post.created_at || new Date().toISOString(),
        dateModified: post.created_at || new Date().toISOString(),
        author: {
          "@type": "Organization",
          name: post.author || "KenyaAdvert Team"
        }
      }
    ]
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={post.meta_title || post.title}
        description={post.meta_description || post.excerpt || ""}
        canonical={`https://www.kenyaadverts.com/blog/${canonicalSlug}`}
        ogImage={post.image || "https://www.kenyaadverts.com/og/og-blog.png"}
        keywords={`${post.category || "blog"}, KenyaAdvert, ${post.title}, Kenya marketplace tips, buying selling guide, classifieds advice, online trading Kenya`}
        robots={isDuplicateVariant ? "noindex, follow" : undefined}
        structuredData={structuredData}
      />


      <Navbar />

      <PageHeader
        title={post.title}
        line={post.excerpt}
        crumbs={[{ to: "/blog", label: "Blog" }]}
        image={post.image || undefined}
      >
        <p className="text-sm text-muted-foreground">{[post.author || "KenyaAdvert Team", formatDate(post.created_at), post.read_time].filter(Boolean).join(", ")}</p>
      </PageHeader>

      <main className="container-app py-8 md:py-12">
        <article className="mx-auto max-w-3xl">
          {post.content && (
                <>
                  <style>{`
                    .blog-content table {
                      width: 100%;
                      border-collapse: collapse;
                      margin: 1.5rem 0;
                      font-size: 0.875rem;
                      display: table !important;
                      table-layout: auto;
                    }
                    .blog-content table thead {
                      background-color: hsl(var(--muted) / 0.5);
                    }
                    .blog-content table th {
                      font-weight: 600;
                      color: hsl(var(--foreground));
                      padding: 0.75rem 1rem;
                      text-align: left;
                      border: 1px solid hsl(var(--border) / 0.6);
                      white-space: nowrap;
                    }
                    .blog-content table td {
                      color: hsl(var(--muted-foreground));
                      padding: 0.65rem 1rem;
                      border: 1px solid hsl(var(--border) / 0.4);
                    }
                    .blog-content table tbody tr:nth-child(even) td {
                      background-color: hsl(var(--muted) / 0.2);
                    }
                    .blog-content table tbody tr:hover td {
                      background-color: hsl(var(--muted) / 0.35);
                    }
                    .blog-content a {
                      pointer-events: auto;
                      position: relative;
                      z-index: 1;
                    }
                  `}</style>
                  <div className="overflow-x-auto">
                    <div
                      className="blog-content prose prose-lg max-w-none
                        prose-headings:font-heading prose-headings:text-foreground prose-headings:font-bold prose-headings:tracking-tight
                        prose-h2:text-xl prose-h2:md:text-2xl prose-h2:mt-10 prose-h2:mb-4
                        prose-h3:text-lg prose-h3:md:text-xl prose-h3:mt-8 prose-h3:mb-3
                        prose-p:text-foreground/85 prose-p:leading-[1.8] prose-p:mb-5 prose-p:text-[17px]
                        prose-li:text-foreground/85 prose-li:leading-[1.8] prose-li:text-[17px] prose-li:marker:text-primary
                        prose-ul:my-4 prose-ul:pl-1 prose-ol:my-4 prose-ol:pl-1
                        prose-a:text-primary prose-a:font-medium prose-a:underline
                        prose-strong:text-foreground prose-strong:font-semibold
                        prose-blockquote:border-l-primary prose-blockquote:bg-muted/30 prose-blockquote:rounded-r-xl prose-blockquote:py-1 prose-blockquote:px-4
                        prose-table:w-full prose-table:border-collapse prose-table:text-sm prose-table:my-6
                        prose-thead:bg-muted/40
                        prose-th:text-foreground prose-th:font-semibold prose-th:px-4 prose-th:py-3 prose-th:text-left prose-th:border prose-th:border-border/50
                        prose-td:text-foreground/85 prose-td:px-4 prose-td:py-2.5 prose-td:border prose-td:border-border/30
                        prose-tr:border-b prose-tr:border-border/20 prose-tbody:divide-y prose-tbody:divide-border/20
                        prose-img:rounded-xl prose-img:border prose-img:border-border/40"
                      dangerouslySetInnerHTML={{ __html: enrichBlogLinks(post.content) }}
                    />
                  </div>
                </>
          )}
          {isPolitical && (
            <Link to="/politics/new" className="mt-8 inline-flex h-12 items-center rounded-xl bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90">Post your campaign</Link>
          )}
          <div className="mt-10 border-t border-border/70 pt-6">
            <h2 className="mb-3 font-heading text-lg font-bold text-foreground">Share this guide</h2>
            <ShareButtons url={shareUrl} title={post.title} />
          </div>
        </article>
      </main>

      {related.length > 0 && (
        <section className="border-t border-border/70 bg-card">
          <div className="container-app py-10 md:py-14">
            <h2 className="font-heading text-[24px] font-bold tracking-tight text-foreground md:text-[32px]">Read next</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-3">
              {related.map((p) => (
                <Link key={p.id} to={`/blog/${p.slug}`} className="group flex gap-4 sm:block">
                  {p.image && <img src={p.image} alt="" loading="lazy" className="aspect-[16/10] w-32 shrink-0 self-start rounded-xl bg-secondary object-cover sm:w-full sm:rounded-2xl" />}
                  <h3 className="font-heading text-base font-semibold leading-snug text-foreground group-hover:text-primary sm:mt-3 sm:text-lg">{p.title}</h3>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <Footer />
    </div>
  );
};

export default BlogPostPage;
