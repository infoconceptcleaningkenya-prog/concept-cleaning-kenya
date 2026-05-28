import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, Shield, Clock, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import heroImage from "@/assets/hero-cleaning.jpg";
import { whatsappLink } from "@/lib/whatsapp";
import RewardsSection from "@/components/RewardsSection";
import AreasWeServe from "@/components/AreasWeServe";
import PageHead from "@/components/PageHead";
import BlogCard from "@/components/BlogCard";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.5 },
  }),
};

const formatPrice = (s: any) => {
  if (s.price_type === "custom") return "Get Quote";
  return `From KES ${Number(s.price_value).toLocaleString()}`;
};

const Index = () => {
  const [recentWork, setRecentWork] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [latestPosts, setLatestPosts] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      supabase.from("portfolio_posts").select("*").order("created_at", { ascending: false }).limit(4),
      supabase.from("services").select("*").eq("is_active", true).order("sort_order").limit(6),
      supabase.from("blog_posts").select("*").eq("is_published", true).order("publish_date", { ascending: false }).limit(3),
    ]).then(([work, svc, blog]) => {
      setRecentWork(work.data ?? []);
      setServices(svc.data ?? []);
      setLatestPosts(blog.data ?? []);
    });
  }, []);

  return (
    <div>
      <PageHead
        title="Cleaning Services in Nairobi | Sofa, Carpet, Deep Cleaning & Car Detailing"
        description="Affordable and professional cleaning services in Nairobi, Kiambu, Kajiado and Machakos. Book sofa cleaning, carpet cleaning, deep cleaning, fumigation and car detailing."
        keywords="cleaning services Nairobi, sofa cleaning Nairobi, carpet cleaning Nairobi, house cleaning Nairobi, car detailing Nairobi, cleaning services Kiambu, cleaning services Kitengela, cleaning services Syokimau, cleaning services Ruiru"
        canonical="https://concept-cleaning-kenya.lovable.app"
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-foreground text-background section-padding pt-24 sm:pt-32 lg:pt-36">
        <div className="absolute inset-0">
          <img src={heroImage} alt="Professional cleaning team in Nairobi" className="w-full h-full object-cover opacity-20" width={1920} height={1080} loading="eager" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-foreground via-foreground/90 to-primary/20" />
        <div className="relative max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-terracotta/20 text-gold text-xs font-medium mb-6">
              <Sparkles className="w-3.5 h-3.5" /> Trusted Cleaning Professionals
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight mb-6">
              Professional Cleaning &{" "}
              <span className="text-terracotta">Car Detailing</span> Services
            </h1>

            <p className="text-background/60 text-lg sm:text-xl leading-relaxed mb-8 max-w-lg">
              From homes to cars, we deliver spotless results every time. Serving Nairobi, Kiambu, Kajiado and Machakos.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button asChild size="lg" className="text-base bg-terracotta hover:bg-gold text-primary-foreground">

                <Link to="/booking">Book Now <ArrowRight className="w-4 h-4 ml-2" /></Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-base border-background/20 text-background hover:bg-background/10">
                <Link to="/portfolio">View Our Work</Link>
              </Button>
              <Button asChild size="lg" className="text-base bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-primary-foreground">
                <a href={whatsappLink("Hello, I would like to book a cleaning service")} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="w-4 h-4 mr-2" /> Book via WhatsApp
                </a>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Rewards Marketing */}
      <RewardsSection />

      {/* Latest from Blog */}
      {latestPosts.length > 0 && (
        <section className="section-padding">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end justify-between mb-10">
              <div>
                <h2 className="text-3xl sm:text-4xl font-bold mb-2">Latest from the Blog</h2>
                <p className="text-muted-foreground">Cleaning tips, guides and news.</p>
              </div>
              <Link to="/blog" className="hidden sm:flex items-center gap-1 text-primary font-medium text-sm hover:underline">
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {latestPosts.map((p) => <BlogCard key={p.id} post={p} />)}
            </div>
            <div className="sm:hidden mt-6 text-center">
              <Link to="/blog" className="text-primary font-medium text-sm hover:underline">View All Posts →</Link>
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section className="section-padding">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Why Choose Us</h2>
            <p className="text-muted-foreground max-w-md mx-auto">We combine professionalism with attention to detail.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: "Trusted & Reliable", desc: "Vetted professionals you can count on for every job." },
              { icon: Sparkles, title: "Premium Quality", desc: "Industry-grade equipment and eco-friendly products." },
              { icon: Clock, title: "On-Time Service", desc: "We respect your schedule and deliver on time, every time." },
            ].map((item, i) => (
              <motion.div key={item.title} custom={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                className="p-6 rounded-2xl bg-card border border-border hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mb-4">
                  <item.icon className="w-6 h-6 text-accent-foreground" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                <p className="text-muted-foreground text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Preview */}
      <section className="section-padding bg-muted/50">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-2">Our Services</h2>
              <p className="text-muted-foreground">Everything you need to keep things clean.</p>
            </div>
            <Link to="/services" className="hidden sm:flex items-center gap-1 text-primary font-medium text-sm hover:underline">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((service, i) => (
              <motion.div key={service.id} custom={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                className="p-5 rounded-2xl bg-card border border-border hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">{service.name}</h3>
                  <span className="text-xs font-medium text-primary bg-accent px-2.5 py-1 rounded-full">
                    {formatPrice(service)}
                  </span>
                </div>
                <p className="text-muted-foreground text-sm mb-4 line-clamp-2">{service.description}</p>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/services/${service.slug}`}>Learn More</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link to={`/booking?service=${encodeURIComponent(service.name)}`}>Book Now</Link>
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="sm:hidden mt-6 text-center">
            <Link to="/services" className="text-primary font-medium text-sm hover:underline">View All Services →</Link>
          </div>
        </div>
      </section>

      {/* Areas We Serve */}
      <AreasWeServe />

      {/* Recent Work */}
      <section className="section-padding bg-muted/50">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-2">Recent Work</h2>
              <p className="text-muted-foreground">See the transformations we deliver.</p>
            </div>
            <Link to="/portfolio" className="hidden sm:flex items-center gap-1 text-primary font-medium text-sm hover:underline">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {recentWork.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">Portfolio posts will appear here.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {recentWork.map((item, i) => (
                <motion.div key={item.id} custom={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                  className="rounded-2xl overflow-hidden bg-card border border-border hover:shadow-md transition-shadow">
                  <div className="grid grid-cols-2 h-48">
                    <div className="relative">
                      {item.before_image_url ? (
                        <img src={item.before_image_url} alt={`Before - ${item.title}`} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <div className="w-full h-full bg-muted flex items-center justify-center text-xs text-muted-foreground">Before</div>
                      )}
                      <span className="absolute bottom-2 left-2 text-xs font-medium bg-foreground/80 text-background px-2 py-0.5 rounded">Before</span>
                    </div>
                    <div className="relative">
                      {item.after_image_url ? (
                        <img src={item.after_image_url} alt={`After - ${item.title}`} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <div className="w-full h-full bg-muted flex items-center justify-center text-xs text-muted-foreground">After</div>
                      )}
                      <span className="absolute bottom-2 left-2 text-xs font-medium bg-primary text-primary-foreground px-2 py-0.5 rounded">After</span>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-sm">{item.title}</h3>
                      <span className="text-xs text-muted-foreground">{item.category}</span>
                    </div>
                    <p className="text-muted-foreground text-xs line-clamp-1">{item.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="section-padding bg-foreground text-background">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-background/60 mb-4 text-lg">Book your cleaning or detailing service today.</p>
          <p className="text-gold font-semibold mb-8">🔥 Save more with packages + FREE cleaning products</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="bg-terracotta hover:bg-gold text-primary-foreground">
              <Link to="/booking">Book a Service <ArrowRight className="w-4 h-4 ml-2" /></Link>

            </Button>
            <Button asChild variant="outline" size="lg" className="border-background/20 text-background hover:bg-background/10">
              <a href={whatsappLink("Hello, I would like to book a cleaning service")} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4 mr-2" /> Chat on WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
