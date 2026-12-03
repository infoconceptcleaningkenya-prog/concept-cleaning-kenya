import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight, Building2, CalendarCheck, CheckCircle2, ChevronDown,
  ClipboardCheck, FileText, Home, KeyRound, MessageCircle, ShieldCheck,
  Sparkles, Trees, Wrench, Camera, BedDouble, Brush, ClipboardList
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import PageHead from "@/components/PageHead";
import { whatsappLink } from "@/lib/whatsapp";

const categories = [
  {
    id: "apartment-estate-care",
    number: "01",
    title: "Apartment & Estate Care",
    subtitle: "Consistent care for shared residential spaces and the places residents use every day.",
    icon: Building2,
    intro: "We help apartment owners, residents' associations and estate managers maintain clean, welcoming and hygienic shared environments through planned cleaning programmes.",
    services: [
      ["Common-area cleaning", "Cleaning of entrance lobbies, reception areas, corridors, staircases, lifts, landings and shared lounges."],
      ["Scheduled hygiene maintenance", "Routine cleaning schedules for high-touch surfaces, shared washrooms, refuse holding areas and frequently used facilities."],
      ["Perimeter and outdoor cleaning", "Sweeping and cleaning of walkways, parking areas, paved courtyards, entrances and accessible outdoor common spaces."],
      ["Estate presentation", "Detail-focused cleaning that helps maintain a neat, welcoming appearance for residents, guests and prospective tenants."],
      ["Flexible service schedules", "Daily, weekly, periodic or custom cleaning visits based on the size, occupancy and needs of the property."]
    ],
    deliverables: ["Agreed cleaning scope and visit schedule", "Assigned cleaning checklist", "Routine service updates", "Escalation of visible issues outside the cleaning scope"],
    ideal: "Apartment blocks, gated communities, residential estates, shared facilities and managed developments."
  },
  {
    id: "rental-airbnb-care",
    number: "02",
    title: "Rental & Airbnb Care",
    subtitle: "Reliable preparation and turnover cleaning for rental homes and short-stay accommodation.",
    icon: KeyRound,
    intro: "We prepare properties between occupants and bookings, helping hosts and landlords present clean, orderly spaces that are ready for the next guest or tenant.",
    services: [
      ["Rental property preparation", "Pre-occupancy cleaning of kitchens, bathrooms, bedrooms, floors, windows and accessible surfaces before a new tenant moves in."],
      ["Airbnb and short-stay turnover", "Changeover cleaning between guest stays, including bathrooms, kitchen surfaces, floors, bins and guest-facing areas."],
      ["Bedroom and linen coordination", "Bed-making and linen change where clean replacement linen is supplied or agreed as part of the service."],
      ["Restocking checks", "Visual checks of agreed guest essentials and reporting of items that need replenishment. Consumables are supplied by agreement."],
      ["Move-in and move-out cleaning", "Detailed cleaning after a tenant vacates or before a new occupant takes possession."]
    ],
    deliverables: ["Property-specific turnover checklist", "Cleaning completion update", "Photographs on request", "Reporting of damage, missing items or maintenance concerns noticed during cleaning"],
    ideal: "Landlords, letting agents, Airbnb hosts, serviced apartments and short-stay operators."
  },
  {
    id: "property-inspections",
    number: "03",
    title: "Property Inspections & Reporting",
    subtitle: "Scheduled visual checks focused on cleanliness, presentation and visible maintenance concerns.",
    icon: ClipboardCheck,
    intro: "For owners who cannot always be on site, we can carry out agreed visual property checks and provide a clear record of what was observed during the visit.",
    services: [
      ["Cleanliness and presentation checks", "Review of agreed rooms, shared areas, kitchens, bathrooms, floors and general property presentation."],
      ["Visible maintenance observations", "Noting visible concerns such as leaks, damp patches, damaged fittings, broken handles, lighting issues or signs of deterioration."],
      ["Photographic reporting", "Date-stamped photographs of relevant observations, subject to access and client instructions."],
      ["Issue summaries", "A concise report describing the observed concern, its location and whether follow-up is recommended."],
      ["Follow-up visits", "Repeat checks can be arranged to confirm whether reported cleaning or maintenance matters appear to have been addressed."]
    ],
    deliverables: ["Inspection checklist", "Photographic observations where appropriate", "Issue summary and recommended next step", "Follow-up visit by arrangement"],
    ideal: "Absentee owners, landlords, property investors, property managers and owners of multiple properties.",
    note: "These are visual, non-invasive observations. They are not structural surveys, engineering inspections, electrical testing, valuation reports or statutory compliance assessments."
  },
  {
    id: "property-coordination",
    number: "04",
    title: "Property Coordination",
    subtitle: "One point of coordination for cleaning schedules and reported property-care issues.",
    icon: Wrench,
    intro: "We support landlords and property managers by coordinating agreed cleaning activities and helping move visible maintenance concerns to the right qualified service provider.",
    services: [
      ["Cleaning coordination", "Organising agreed cleaning visits, service schedules, access arrangements and communication with cleaning teams."],
      ["Maintenance issue reporting", "Recording and sharing issues noticed during cleaning or inspection visits, with supporting photographs where possible."],
      ["Qualified contractor coordination", "With the owner's approval, helping arrange access and coordinate visits by appropriately qualified contractors."],
      ["Progress communication", "Sharing appointment updates and reporting whether a contractor visit has taken place, based on information available to us."],
      ["Multi-property coordination", "A consolidated point of contact for agreed cleaning and property-care requirements across more than one location."]
    ],
    deliverables: ["Agreed coordination scope", "Visit and issue log", "Contractor appointment coordination when approved", "Status updates and follow-up communication"],
    ideal: "Landlords, property managers, estate administrators and owners with multiple rental units.",
    note: "Repairs, technical assessments and specialist work are carried out by qualified third-party contractors. Contractor costs and work approvals remain with the property owner unless separately agreed."
  },
  {
    id: "developer-project-handover",
    number: "05",
    title: "Developer & Project Handover Packages",
    subtitle: "Professional cleaning and presentation for completed developments, renovations and project handovers.",
    icon: Home,
    intro: "We help developers, contractors, project teams and property owners prepare completed or refurbished spaces for inspection, occupation, marketing or handover.",
    services: [
      ["Post-construction cleaning", "Removal of general construction dust and cleaning of accessible floors, surfaces, fittings and fixtures."],
      ["Detailed finishing clean", "Careful cleaning of kitchens, bathrooms, cabinetry exteriors, doors, frames, skirting, glass and other agreed finishes."],
      ["Window and glass cleaning", "Cleaning of accessible glazing, frames and tracks using methods appropriate to the surface and site conditions."],
      ["Renovation and refurbishment cleanups", "Cleaning after agreed renovation works, including removal of ordinary dust and light residue from suitable surfaces."],
      ["Unit-by-unit or phased handovers", "Cleaning plans for individual units, shared spaces, blocks or phased project completion schedules."],
      ["Handover-readiness review", "A final visual cleaning checklist and photographic record of agreed areas after the cleaning work."]
    ],
    deliverables: ["Project-specific scope and work sequence", "Unit or area completion checklist", "Final presentation cleaning", "Photographic completion update where requested"],
    ideal: "Property developers, building contractors, architects, project managers, homeowners and renovation teams.",
    note: "Heavy construction debris, hazardous waste, specialist restoration and removal of cured paint, cement or adhesives may require separate assessment and specialist methods."
  }
];

const PropertyCare = () => {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", propertyType: "", location: "", category: "", details: "" });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = [
      "Hello Concept Cleaning Services, I would like to request a custom Property Care Management quotation.",
      "",
      "Contact name: " + form.name,
      "Phone / WhatsApp: " + form.phone,
      "Email: " + (form.email || "Not provided"),
      "Property type: " + (form.propertyType || "Not specified"),
      "Location: " + form.location,
      "Service category: " + (form.category || "Please advise"),
      "",
      "Property requirements:",
      form.details || "I would like to discuss my requirements."
    ].join("\n");
    window.open(whatsappLink(message), "_blank", "noopener,noreferrer");
  };

  return (
    <div>
      <PageHead
        title="Property Care Management Nairobi | Concept Cleaning Services"
        description="Property care for apartments, estates, rentals, Airbnb properties, landlords, property managers and developers across Nairobi and surrounding areas. Request a custom quotation."
        keywords="property care management Nairobi, apartment cleaning, estate common area cleaning, Airbnb turnover cleaning, rental property preparation, property inspections, post construction cleaning"
        canonical="https://concept-cleaning-kenya.lovable.app/property-care"
      />

      <section className="relative overflow-hidden bg-navy-deep text-white pt-32 pb-20 sm:pt-40 sm:pb-28">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--gold)/0.2),transparent_55%)]" />
        <div className="absolute -right-24 -bottom-40 h-96 w-96 rounded-full border border-gold/15" />
        <div className="absolute -right-10 -bottom-24 h-64 w-64 rounded-full border border-gold/15" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }} className="max-w-3xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-gold">Property Care Management</p>
            <h1 className="font-display text-4xl font-bold leading-tight sm:text-6xl">Thoughtful care for the properties <span className="italic text-gold">you own and manage.</span></h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/70">From apartment and estate cleaning to rental turnovers, property inspections, maintenance coordination and project handovers, we help keep properties clean, presentable and cared for.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="xl" variant="gold"><a href="#property-quote">Request a Custom Quotation <ArrowRight className="h-4 w-4" /></a></Button>
              <Button asChild size="xl" variant="outline" className="border-white/25 text-white hover:bg-white hover:text-primary"><Link to="/contact">Speak to our team</Link></Button>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-white/65">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-gold" /> Planned service arrangements</span>
              <span className="flex items-center gap-2"><ClipboardList className="h-4 w-4 text-gold" /> Clear scopes and reporting</span>
              <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-gold" /> Tailored to each property</span>
            </div>
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 gold-divider" />
      </section>

      <section className="section-padding bg-background">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-3xl text-center">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold">Our Property Care Services</p>
            <h2 className="font-display text-3xl font-bold text-foreground sm:text-5xl">A considered approach to every property.</h2>
            <p className="mt-5 text-muted-foreground leading-relaxed">Explore each category to see what is included, how the service works and the types of properties it supports. Every scope is tailored to the property and your requirements.</p>
          </div>

          <div className="space-y-5">
            {categories.map((category, index) => {
              const Icon = category.icon;
              const isOpen = expanded === category.id;
              return (
                <motion.article key={category.id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.04 }} id={category.id} className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card">
                  <button type="button" onClick={() => setExpanded(isOpen ? null : category.id)} aria-expanded={isOpen} className="flex w-full flex-col gap-5 p-6 text-left sm:flex-row sm:items-center sm:p-8">
                    <div className="flex items-center gap-4 sm:w-16 sm:shrink-0">
                      <span className="font-display text-sm text-gold-dark">{category.number}</span>
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/25 bg-gold/10 text-primary"><Icon className="h-6 w-6" /></div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">{category.title}</h3>
                      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">{category.subtitle}</p>
                    </div>
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary sm:ml-4">
                      {isOpen ? "Close details" : "Explore details"}
                      <ChevronDown className={`h-5 w-5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28 }} className="overflow-hidden">
                        <div className="border-t border-border/70 bg-surface/70 px-6 py-7 sm:px-8 sm:py-9">
                          <p className="max-w-4xl text-base leading-relaxed text-foreground/80">{category.intro}</p>
                          <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
                            <div>
                              <h4 className="mb-4 font-display text-xl font-semibold text-foreground">What this service entails</h4>
                              <div className="space-y-4">
                                {category.services.map(([title, description]) => (
                                  <div key={title} className="flex gap-3">
                                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-gold-dark" />
                                    <div><h5 className="font-semibold text-foreground">{title}</h5><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p></div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <aside className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
                              <h4 className="font-display text-xl font-semibold text-foreground">What you can expect</h4>
                              <ul className="mt-4 space-y-3">
                                {category.deliverables.map((item) => <li key={item} className="flex gap-2 text-sm leading-relaxed text-muted-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" />{item}</li>)}
                              </ul>
                              <div className="mt-6 border-t border-border pt-5">
                                <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">Ideal for</p>
                                <p className="mt-2 text-sm leading-relaxed text-foreground/80">{category.ideal}</p>
                              </div>
                              {category.note && <p className="mt-4 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">{category.note}</p>}
                              <Button asChild variant="gold" className="mt-6 w-full"><a href="#property-quote" onClick={() => setForm((current) => ({ ...current, category: category.title }))}>Request a quotation <ArrowRight className="ml-2 h-4 w-4" /></a></Button>
                            </aside>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-padding bg-surface">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold">A tailored arrangement</p>
              <h2 className="font-display text-3xl font-bold text-foreground sm:text-4xl">The right level of care for your property.</h2>
              <p className="mt-5 leading-relaxed text-muted-foreground">Some clients need a one-off turnover clean. Others need recurring visits, periodic inspections or coordination across several properties. We discuss your requirements and prepare a scope that fits.</p>
              <div className="mt-8 space-y-5">
                <div className="flex gap-4"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-gold"><CalendarCheck className="h-5 w-5" /></div><div><h3 className="font-semibold text-foreground">One-time or recurring</h3><p className="mt-1 text-sm text-muted-foreground">Arrange a single service, a regular schedule or a longer-term care arrangement.</p></div></div>
                <div className="flex gap-4"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-gold"><FileText className="h-5 w-5" /></div><div><h3 className="font-semibold text-foreground">Custom quotation only</h3><p className="mt-1 text-sm text-muted-foreground">Every quotation is prepared after reviewing the property, scope, frequency and access requirements. No fixed prices are displayed.</p></div></div>
                <div className="flex gap-4"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-gold"><Camera className="h-5 w-5" /></div><div><h3 className="font-semibold text-foreground">Clear communication</h3><p className="mt-1 text-sm text-muted-foreground">Agree the service scope, reporting expectations and coordination responsibilities before work begins.</p></div></div>
              </div>
            </div>

            <div id="property-quote" className="scroll-mt-28 rounded-3xl border border-border/70 bg-card p-5 shadow-soft sm:p-8">
              <div className="mb-7">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold">Property Care Enquiry</p>
                <h2 className="font-display text-3xl font-bold text-foreground">Request a custom quotation.</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Tell us about the property and the support you need. We'll open a WhatsApp enquiry with your details so our team can discuss the scope and prepare a quotation.</p>
              </div>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><label className="text-sm font-medium">Your name *</label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" required /></div>
                  <div className="space-y-2"><label className="text-sm font-medium">Phone / WhatsApp *</label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} type="tel" autoComplete="tel" required /></div>
                  <div className="space-y-2"><label className="text-sm font-medium">Email address</label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} type="email" autoComplete="email" /></div>
                  <div className="space-y-2"><label className="text-sm font-medium">Property type</label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })}><option value="">Select property type</option>{["Apartment block / estate", "Rental apartment / house", "Airbnb / serviced apartment", "Residential development", "Renovation / construction project", "Multiple properties", "Other"].map((item) => <option key={item}>{item}</option>)}</select></div>
                  <div className="space-y-2 sm:col-span-2"><label className="text-sm font-medium">Property location *</label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Kilimani, Nairobi" required /></div>
                  <div className="space-y-2 sm:col-span-2"><label className="text-sm font-medium">Service category</label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">Select a service or request guidance</option>{categories.map((item) => <option key={item.id}>{item.title}</option>)}</select></div>
                </div>
                <div className="space-y-2"><label className="text-sm font-medium">Tell us about your property and requirements *</label><Textarea value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} rows={5} placeholder="Property size or number of units, areas involved, required frequency, preferred start date and any special requirements..." required /></div>
                <Button type="submit" size="lg" variant="gold" className="w-full">Continue to WhatsApp to Request a Quote <MessageCircle className="ml-2 h-4 w-4" /></Button>
                <p className="text-center text-xs text-muted-foreground">All services are quoted individually. No prices or payment are required at this stage.</p>
              </form>
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-navy-deep py-20 text-white sm:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--gold)/0.16),transparent_60%)]" />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-gold">Concept Property Care</p>
          <h2 className="font-display text-3xl font-bold leading-tight sm:text-5xl">Your property deserves consistent attention.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-white/70">Tell us what you manage. We'll help you define a practical service scope and prepare a custom quotation.</p>
          <Button asChild size="xl" variant="gold" className="mt-8"><a href="#property-quote">Request a Custom Quotation <ArrowRight className="ml-2 h-4 w-4" /></a></Button>
        </div>
      </section>
    </div>
  );
};

export default PropertyCare;
