import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, Check, Clock3, Home, Building2,
  Sofa, Bug, MessageCircle, ShieldCheck, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import heroImage from "@/assets/hero-luxury.jpg";
import { whatsappLink } from "@/lib/whatsapp";
import RewardsSection from "@/components/RewardsSection";
import AreasWeServe from "@/components/AreasWeServe";
import PageHead from "@/components/PageHead";
import BlogCard from "@/components/BlogCard";

const reveal = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.2, 0.8, 0.2, 1] as const } },
};

const formatPrice = (service: any) => {
  if (service.price_type === "custom") return "Request a quote";
  if (service.price_type === "per_unit") return `KES ${Number(service.price_value).toLocaleString()}/${service.pricing_unit || "unit"}`;
  return `From KES ${Number(service.price_value).toLocaleString()}`;
};

const serviceIcons = [Home, Sofa, Building2, Bug];

const Index = () => {
  const [recentWork, setRecentWork] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [latestPosts, setLatestPosts] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from("portfolio_posts").select("*").eq("is_published", true).order("created_at", { ascending: false }).limit(6),
      supabase.from("services").select("*, service_categories(name)").eq("is_active", true).order("name").limit(6),
      supabase.from("blog_posts").select("*").eq("is_published", true).order("published_at", { ascending: false }).limit(3),
    ]).then(([work, svc, blog]) => {
      if (!active) return;
      setRecentWork(work.data ?? []);
      setServices((svc.data ?? []).map((s: any) => ({
        ...s,
        category: s.service_categories?.name?.trim() ?? "Cleaning",
        price_value: Number(s.base_price ?? 0),
        price_type: s.pricing_model === "variation" ? "range" : s.pricing_model === "per_unit" ? "per_unit" : s.pricing_model,
      })));
      setLatestPosts(blog.data ?? []);
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="bg-background text-foreground">
      <PageHead
        title="Premium Cleaning Services in Nairobi | Concept Cleaning Services"
        description="Thoughtful, professional cleaning for homes and businesses across Nairobi and surrounding areas. Explore residential, commercial, upholstery and specialist cleaning."
        keywords="premium cleaning services Nairobi, residential cleaning, commercial cleaning, sofa cleaning, carpet cleaning, pest control"
        canonical="https://concept-cleaning-kenya.lovable.app"
      />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#f4f0e8]">
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 pb-16 pt-28 sm:px-8 lg:min-h-[720px] lg:grid-cols-[0.92fr_1.08fr] lg:gap-12 lg:px-14 lg:pb-20 lg:pt-24">
          <motion.div initial="hidden" animate="visible" variants={reveal} className="relative z-10 max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#8c7045]">
              <span className="h-px w-9 bg-[#b69a6b]" />
              A higher standard of care
            </div>
            <h1 className="font-display text-[43px] font-medium leading-[1.08] tracking-[-0.045em] text-[#22221f] sm:text-6xl lg:text-[76px]">
              Come home to <span className="italic text-[#9b8055]">beautifully</span> clean.
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-[#65625b] sm:text-lg">
              Considered cleaning for the spaces you live and work in. From detailed home care to specialist upholstery and commercial cleaning, every visit is handled with care.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="xl" className="h-14 rounded-full bg-[#242923] px-8 text-sm font-medium text-white shadow-none hover:bg-[#3b443a]">
                <Link to="/booking">Arrange a service <ArrowUpRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="xl" variant="outline" className="h-14 rounded-full border-[#b9ad99] bg-transparent px-8 text-sm text-[#33332e] hover:bg-white/70">
                <Link to="/services">Explore our services</Link>
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#d8d0c3] pt-6 text-xs tracking-wide text-[#69665f]">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#9b8055]" /> Professional teams</span>
              <span className="inline-flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#9b8055]" /> Detail-led service</span>
              <span className="inline-flex items-center gap-2"><Clock3 className="h-4 w-4 text-[#9b8055]" /> Convenient booking</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.12 }} className="relative mx-auto w-full max-w-[760px] lg:ml-auto">
            <div className="relative aspect-[4/4.2] overflow-hidden rounded-[2px] sm:aspect-[5/4] lg:aspect-[0.98/1]">
              <img src={heroImage} alt="A beautifully maintained modern home" className="h-full w-full object-cover" width={1200} height={1300} loading="eager" fetchPriority="high" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
            </div>
            <div className="absolute -bottom-5 left-4 max-w-[270px] bg-[#fbfaf7] p-5 shadow-[0_18px_55px_rgba(38,34,25,0.13)] sm:-left-8 sm:bottom-10 sm:p-7">
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#9b8055]">The Concept difference</p>
              <p className="mt-2 font-display text-xl leading-snug text-[#292923] sm:text-2xl">A little more care in every detail.</p>
              <Link to="/about" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#34382f]">Our approach <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
            <div className="absolute -right-2 top-7 hidden h-24 w-24 border border-white/70 sm:block lg:-right-5" />
          </motion.div>
        </div>
      </section>

      {/* SERVICE STRIP */}
      <div className="border-y border-[#e8e2d8] bg-[#fbfaf7]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-5 py-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#777168] sm:gap-x-12 sm:py-6">
          <span>Residential care</span><span className="hidden h-1 w-1 rounded-full bg-[#b69a6b] sm:block" />
          <span>Commercial spaces</span><span className="hidden h-1 w-1 rounded-full bg-[#b69a6b] sm:block" />
          <span>Upholstery & carpets</span><span className="hidden h-1 w-1 rounded-full bg-[#b69a6b] sm:block" />
          <span>Specialist cleaning</span>
        </div>
      </div>

      {/* SERVICES */}
      <section className="bg-[#fbfaf7] px-5 py-20 sm:px-8 sm:py-28 lg:px-14">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9b8055]">What we take care of</p>
              <h2 className="font-display text-4xl font-medium leading-tight tracking-[-0.035em] text-[#282923] sm:text-5xl">Thoughtful care for every space.</h2>
            </div>
            <Link to="/services" className="inline-flex items-center gap-2 pb-1 text-xs font-semibold text-[#383a33] hover:text-[#9b8055]">View all services <ArrowUpRight className="h-4 w-4" /></Link>
          </div>

          {services.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service, index) => {
                const Icon = serviceIcons[index % serviceIcons.length];
                return (
                  <motion.article key={service.id} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.12 }} variants={reveal} className="group bg-white">
                    <Link to={`/services/${service.slug}`} className="block">
                      <div className="relative aspect-[1.28/1] overflow-hidden bg-[#e8e3da]">
                        <img src={service.image_url || service.image || heroImage} alt={service.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" loading="lazy" />
                        <span className="absolute left-5 top-5 bg-[#fbfaf7]/95 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#776448]">{service.category}</span>
                        <span className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-[#fbfaf7] text-[#34382f] transition-transform group-hover:-translate-y-1"><ArrowUpRight className="h-4 w-4" /></span>
                      </div>
                      <div className="border border-t-0 border-[#e9e4db] p-6 sm:p-7">
                        <div className="flex items-start justify-between gap-4">
                          <h3 className="font-display text-2xl font-medium text-[#292a24]">{service.name}</h3>
                          <Icon className="mt-1 h-5 w-5 shrink-0 text-[#a58a5e]" />
                        </div>
                        <p className="mt-3 line-clamp-2 min-h-[48px] text-sm leading-6 text-[#77736a]">{service.description}</p>
                        <div className="mt-6 flex items-center justify-between border-t border-[#eee9e1] pt-4">
                          <span className="text-xs font-semibold text-[#5d594f]">{formatPrice(service)}</span>
                          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8d744e]">Discover</span>
                        </div>
                      </div>
                    </Link>
                  </motion.article>
                );
              })}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {["Residential cleaning", "Upholstery & carpet care", "Commercial cleaning"].map((name, i) => (
                <Link key={name} to="/services" className="group bg-white">
                  <div className="aspect-[1.28/1] overflow-hidden bg-[#e8e3da]"><img src={heroImage} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>
                  <div className="border border-t-0 border-[#e9e4db] p-6"><p className="font-display text-2xl text-[#292a24]">{name}</p><span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#8d744e]">Explore service <ArrowRight className="h-3.5 w-3.5" /></span></div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* EDITORIAL BRAND SECTION */}
      <section className="overflow-hidden bg-[#e9e4da]">
        <div className="mx-auto grid max-w-[1440px] items-center lg:grid-cols-2">
          <div className="order-2 px-6 py-16 sm:px-12 sm:py-24 lg:order-1 lg:px-20 lg:py-28">
            <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#8f744b]">More than a clean</p>
            <h2 className="max-w-xl font-display text-4xl font-medium leading-[1.12] tracking-[-0.04em] text-[#292a24] sm:text-5xl">Your space deserves a considered standard of care.</h2>
            <p className="mt-6 max-w-lg text-sm leading-7 text-[#6e6a61] sm:text-base">
              We bring together trained people, the right equipment and a thoughtful approach to help homes and workplaces feel their very best.
            </p>
            <ul className="mt-8 space-y-4 text-sm text-[#484941]">
              {["Professional teams and specialist equipment", "Service recommendations shaped around your space", "Clear communication from booking to completion"].map(item => <li key={item} className="flex items-start gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#987b4f]" />{item}</li>)}
            </ul>
            <Button asChild className="mt-9 h-12 rounded-full bg-[#292d26] px-7 text-xs text-white hover:bg-[#41483c]"><Link to="/about">Get to know Concept <ArrowUpRight className="ml-2 h-4 w-4" /></Link></Button>
          </div>
          <div className="order-1 min-h-[360px] lg:order-2 lg:h-full">
            <img src={heroImage} alt="Elegant interior cared for by Concept Cleaning Services" className="h-full min-h-[420px] w-full object-cover lg:min-h-[680px]" loading="lazy" />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-[#fbfaf7] px-5 py-20 sm:px-8 sm:py-24 lg:px-14">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-xl text-center">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9b8055]">A simple process</p>
            <h2 className="font-display text-4xl font-medium tracking-[-0.035em] text-[#282923] sm:text-5xl">Care, made convenient.</h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              { n: "01", title: "Choose your service", desc: "Explore our services and find the right care for your home or workplace." },
              { n: "02", title: "Tell us what you need", desc: "Share a few details and choose a convenient date for your booking request." },
              { n: "03", title: "We take it from here", desc: "Our team follows up to confirm the details and prepare for your visit." },
            ].map(step => <div key={step.n} className="border-t border-[#cfc5b5] pt-6"><span className="font-display text-3xl italic text-[#a38a62]">{step.n}</span><h3 className="mt-5 font-display text-2xl text-[#292a24]">{step.title}</h3><p className="mt-3 max-w-sm text-sm leading-7 text-[#77736a]">{step.desc}</p></div>)}
          </div>
        </div>
      </section>

      {/* PORTFOLIO */}
      {recentWork.length > 0 && (
        <section className="bg-white px-5 py-20 sm:px-8 sm:py-24 lg:px-14">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div><p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9b8055]">Selected work</p><h2 className="font-display text-4xl font-medium tracking-[-0.035em] text-[#282923] sm:text-5xl">The difference is in the detail.</h2></div>
              <Link to="/portfolio" className="inline-flex items-center gap-2 text-xs font-semibold text-[#383a33]">View our work <ArrowUpRight className="h-4 w-4" /></Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentWork.slice(0, 6).map(item => <Link to="/portfolio" key={item.id} className="group">
                <div className="relative aspect-[1.18/1] overflow-hidden bg-[#e8e3da]">
                  <img src={item.after_image_url || item.image_url || heroImage} alt={item.title || "Completed cleaning project"} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                  <span className="absolute bottom-4 left-4 bg-[#fbfaf7]/95 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#625844]">{item.category || "Our work"}</span>
                </div>
                <div className="flex items-center justify-between gap-4 py-4"><h3 className="font-display text-xl text-[#292a24]">{item.title}</h3><ArrowUpRight className="h-4 w-4 shrink-0 text-[#9b8055]" /></div>
              </Link>)}
            </div>
          </div>
        </section>
      )}

      <AreasWeServe />
      <RewardsSection />

      {latestPosts.length > 0 && (
        <section className="bg-[#fbfaf7] px-5 py-20 sm:px-8 sm:py-24 lg:px-14">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 flex items-end justify-between gap-5"><div><p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9b8055]">From the journal</p><h2 className="font-display text-4xl font-medium text-[#282923] sm:text-5xl">Ideas for better spaces.</h2></div><Link to="/blog" className="hidden items-center gap-2 text-xs font-semibold text-[#383a33] sm:inline-flex">All articles <ArrowUpRight className="h-4 w-4" /></Link></div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{latestPosts.map(post => <BlogCard key={post.id} post={post} />)}</div>
          </div>
        </section>
      )}

      {/* FINAL CTA */}
      <section className="bg-[#262b25] px-5 py-20 text-center text-[#fbfaf7] sm:px-8 sm:py-28">
        <div className="mx-auto max-w-3xl">
          <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#c5aa7c]">Let us take care of the details</p>
          <h2 className="font-display text-4xl font-medium leading-tight tracking-[-0.04em] sm:text-6xl">Make room for what matters.</h2>
          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-white/65 sm:text-base">Tell us what your space needs. We will help you find the right service and arrange a convenient visit.</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="xl" className="h-14 rounded-full bg-[#c4a779] px-8 text-sm font-semibold text-[#242820] hover:bg-[#d2b98f]"><Link to="/booking">Book a service <ArrowUpRight className="ml-2 h-4 w-4" /></Link></Button>
            <Button asChild size="xl" variant="outline" className="h-14 rounded-full border-white/35 bg-transparent px-8 text-sm text-white hover:bg-white/10"><a href={whatsappLink("Hello, I would like to enquire about Concept Cleaning Services.")} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2 h-4 w-4" /> WhatsApp us</a></Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
