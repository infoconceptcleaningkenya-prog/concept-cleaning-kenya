import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import PageHead from "@/components/PageHead";
import { Button } from "@/components/ui/button";

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    supabase
      .from("blog_posts")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle()
      .then(({ data }) => {
        setPost(data);
        setLoading(false);
      });
  }, [slug]);

  if (loading) {
    return <div className="section-padding pt-32 text-center text-muted-foreground">Loading...</div>;
  }

  if (!post) {
    return (
      <div className="section-padding pt-32 text-center">
        <h1 className="text-2xl font-bold mb-4">Post not found</h1>
        <Button asChild>
          <Link to="/blog">Back to Blog</Link>
        </Button>
      </div>
    );
  }

  const date = new Date(post.publish_date).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div>
      <PageHead
        title={post.meta_title || `${post.title} | Concept Cleaning Blog`}
        description={
          String(post.meta_description ?? "").trim().length >= 70
            ? post.meta_description
            : String(post.excerpt ?? "").trim().length >= 70
              ? post.excerpt
              : post.slug === "car-detailing-service-in-lavington-nairobi"
                ? "Learn about interior car detailing in Lavington, what vehicle details to share and how to request a tailored cleaning quotation."
                : `Read practical cleaning guidance from Concept Cleaning Services in Nairobi: ${post.title}. Contact our team for service advice.`
        }
        keywords={post.keywords}
        canonical={`https://www.conceptcleaningservices.co.ke/blog/${post.slug}`}
      />

      <article className="section-padding pt-24 sm:pt-32">
        <div className="max-w-3xl mx-auto">
          <Link to="/blog" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Blog
          </Link>

          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
            <Calendar className="w-4 h-4" /> {date}
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight mb-6">{post.title}</h1>

          {post.featured_image_url && (
            <img
              src={post.featured_image_url}
              alt={post.title}
              loading="eager"
              className="w-full rounded-2xl mb-8 aspect-[16/9] object-cover"
            />
          )}

          {post.excerpt && (
            <p className="text-lg text-muted-foreground leading-relaxed mb-6 italic">{post.excerpt}</p>
          )}

          <div className="prose prose-lg max-w-none whitespace-pre-wrap text-foreground leading-relaxed">
            {post.content}
          </div>
          {post.slug === "car-detailing-service-in-lavington-nairobi" && String(post.content ?? "").trim().split(/\s+/).filter(Boolean).length < 80 && (
            <section className="mt-8 space-y-5 text-foreground leading-relaxed">
              <h2 className="text-2xl font-bold">Interior-focused car detailing in Lavington</h2>
              <p>
                A vehicle interior collects dust, everyday spills and debris in places that are easy to overlook during a routine clean. A focused interior detail gives attention to the cabin, helping refresh the areas you and your passengers use most.
              </p>
              <h2 className="text-xl font-bold">What to consider before booking</h2>
              <p>
                The right service depends on the vehicle class, the condition of the interior and the areas that need attention. When requesting a quotation, share your vehicle type, where it is located in Lavington and any particular concerns such as fabric seats, floor mats or accumulated dirt.
              </p>
              <p>
                Concept Cleaning Services can confirm the suitable interior-cleaning scope, appointment availability and quotation before the service is scheduled. Vehicle size and condition may affect the time and work required, so the final details should be agreed with the team in advance.
              </p>
              <h2 className="text-xl font-bold">Request a vehicle interior cleaning quotation</h2>
              <p>
                If you are in Lavington or a nearby Nairobi neighbourhood, use the contact page to tell us about your vehicle and preferred appointment. We will confirm service availability for your location and explain the next steps.
              </p>
              <p><Link to="/contact" className="text-primary underline">Contact Concept Cleaning Services</Link> or explore our <Link to="/services/category/car-interior-cleaning" className="text-primary underline">car interior cleaning options</Link>.</p>
            </section>
          )}
        </div>
      </article>
    </div>
  );
};

export default BlogPost;
