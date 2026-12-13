import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BriefcaseBusiness, CalendarDays, CheckCircle2, FileText, MapPin, UploadCloud, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import PageHead from "@/components/PageHead";
import { supabase } from "@/integrations/supabase/client";

type Vacancy = {
  id: string; title: string; location: string; employment_type: string; workplace_type: string;
  summary: string; description: string; responsibilities: string[]; requirements: string[];
  benefits: string[]; experience_required: string | null; education_required: string | null;
  salary_range: string | null; closes_at: string | null; openings: number;
};

const db = supabase as any;
const formatType = (value: string) => value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const acceptedTypes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const SALES_AGENT_AGREEMENT_VERSION = "CCS-SALES-AGENT-2026-02";

export default function Careers() {
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedVacancy, setExpandedVacancy] = useState<Vacancy | null>(null);
  const [applicationVacancy, setApplicationVacancy] = useState<Vacancy | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [form, setForm] = useState({ applicant_name: "", email: "", phone: "", county: "", experience_years: "", highest_qualification: "", availability_date: "", cover_letter: "" });

  useEffect(() => {
    let active = true;
    db.from("hr_job_vacancies")
      .select("id,title,location,employment_type,workplace_type,summary,description,responsibilities,requirements,benefits,experience_required,education_required,salary_range,closes_at,openings")
      .eq("status", "published")
      .or("closes_at.is.null,closes_at.gte." + new Date().toISOString())
      .order("published_at", { ascending: false })
      .then(({ data, error }: { data: Vacancy[] | null; error: { message: string } | null }) => {
        if (!active) return;
        if (error) toast.error("We couldn't load vacancies. Please refresh the page.");
        setVacancies(data || []);
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const selectedVacancy = useMemo(() => vacancies.find((v) => v.id === applicationVacancy?.id) || applicationVacancy, [vacancies, applicationVacancy]);

  useEffect(() => {
    if (!applicationVacancy) return;
    requestAnimationFrame(() => document.getElementById("application-form")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [applicationVacancy]);

  const apply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedVacancy) return;
    const isSalesAgent = selectedVacancy.title.toLowerCase().includes("sales agent");
    if (isSalesAgent && !agreementAccepted) { toast.error("Please read and accept the Sales Agent Subcontractor Agreement before uploading documents."); return; }
    if (!file) { toast.error("Please attach your CV or résumé."); return; }
    if (!acceptedTypes.includes(file.type) || !/\.(pdf|doc|docx)$/i.test(file.name)) {
      toast.error("Upload your CV as a PDF, DOC or DOCX file."); return;
    }
    if (file.size > 10 * 1024 * 1024) { toast.error("Your CV must be 10 MB or smaller."); return; }
    setSubmitting(true);
    const applicationId = crypto.randomUUID();
    const extension = file.name.split(".").pop()?.toLowerCase() || "pdf";
    const path = `${applicationId}/cv.${extension}`;
    try {
      const { error: uploadError } = await supabase.storage.from("hr-applicant-documents").upload(path, file, {
        contentType: file.type, upsert: false,
      });
      if (uploadError) throw uploadError;

      const { data, error } = await db.from("hr_job_applications").insert({
        id: applicationId,
        vacancy_id: selectedVacancy.id,
        applicant_name: form.applicant_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        county: form.county.trim() || null,
        experience_years: form.experience_years === "" ? null : Number(form.experience_years),
        highest_qualification: form.highest_qualification.trim() || null,
        availability_date: form.availability_date || null,
        cover_letter: form.cover_letter.trim() || null,
        cv_file_path: path,
        ...(isSalesAgent ? {
          subcontract_agreement_version: SALES_AGENT_AGREEMENT_VERSION,
          subcontract_agreement_accepted: true,
          subcontract_agreement_accepted_name: form.applicant_name.trim(),
        } : {}),
      }).select("application_number").single();
      if (error) {
        await supabase.storage.from("hr-applicant-documents").remove([path]);
        throw error;
      }
      toast.success("Application submitted successfully.");
      setForm({ applicant_name: "", email: "", phone: "", county: "", experience_years: "", highest_qualification: "", availability_date: "", cover_letter: "" });
      setFile(null);
      setAgreementAccepted(false);
      const input = document.getElementById("career-cv") as HTMLInputElement | null;
      if (input) input.value = "";
      setApplicationVacancy(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast.info(`Your application reference is ${data?.application_number || "being generated"}.`, { duration: 9000 });
    } catch (error) {
      console.error("Career application failed", error);
      toast.error("We couldn't submit your application. Please check your details and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHead title="Careers at Concept Cleaning Services | Join Our Team" description="Explore career opportunities at Concept Cleaning Services in Nairobi, Kenya. View open roles and apply online without creating an account." keywords="Concept Cleaning careers, cleaning jobs Nairobi, apply cleaning jobs Kenya" canonical="https://www.conceptcleaningservices.co.ke/careers" />
      <section className="relative overflow-hidden bg-foreground text-background pt-28 sm:pt-36 pb-16 sm:pb-20">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 75% 20%, hsl(var(--primary)) 0, transparent 36%)" }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary mb-4">Careers · Concept Cleaning Services</p>
            <h1 className="text-4xl sm:text-6xl font-extrabold leading-tight">Build your career.<br /><span className="text-primary">Make a difference.</span></h1>
            <p className="mt-5 text-lg text-background/65 max-w-2xl">Join a team committed to professional service, high standards and creating cleaner, healthier spaces across Kenya.</p>
            <a href="#open-roles" className="inline-flex items-center gap-2 mt-8 text-sm font-semibold text-background hover:text-primary transition-colors">Explore open positions <ArrowRight className="h-4 w-4" /></a>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-4 mb-16">
            {[
              { icon: Users, title: "People first", body: "Work with a team that values respect, responsibility and collaboration." },
              { icon: BriefcaseBusiness, title: "Grow with us", body: "Build practical skills and develop through meaningful work." },
              { icon: CheckCircle2, title: "Professional standards", body: "Be part of a service culture built on quality, safety and trust." },
            ].map((item) => <div key={item.title} className="rounded-2xl border bg-card p-6"><item.icon className="h-6 w-6 text-primary mb-4" /><h2 className="font-bold text-lg mb-2">{item.title}</h2><p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p></div>)}
          </div>

          <div id="open-roles" className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
              <div><p className="text-xs uppercase tracking-[0.18em] text-primary font-semibold mb-2">Opportunities</p><h2 className="text-3xl sm:text-4xl font-bold">Current openings</h2><p className="text-muted-foreground mt-2">Find a role that matches your skills and ambition.</p></div>
              <span className="text-sm text-muted-foreground">{vacancies.length} open {vacancies.length === 1 ? "position" : "positions"}</span>
            </div>
            {loading ? <div className="py-14 text-center text-muted-foreground">Loading current opportunities…</div> :
              vacancies.length === 0 ? <div className="rounded-2xl border border-dashed p-10 sm:p-14 text-center"><BriefcaseBusiness className="h-9 w-9 mx-auto text-muted-foreground mb-4" /><h3 className="font-semibold text-lg">No open vacancies at the moment</h3><p className="text-sm text-muted-foreground mt-2">Please check back soon. New opportunities will be published here.</p></div> :
              <div className="grid lg:grid-cols-2 gap-5">
                {vacancies.map((job) => <article key={job.id} className="rounded-2xl border bg-card p-6 sm:p-7 hover:border-primary/50 transition-colors">
                  <div className="flex flex-wrap gap-2 mb-4"><span className="rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-semibold">{formatType(job.employment_type)}</span><span className="rounded-full bg-muted px-3 py-1 text-xs">{formatType(job.workplace_type)}</span></div>
                  <h3 className="text-xl font-bold">{job.title}</h3><p className="text-sm text-muted-foreground mt-2 leading-relaxed">{job.summary}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 mt-5 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{job.location}</span><span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" />{job.openings} {job.openings === 1 ? "opening" : "openings"}</span>{job.closes_at && <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />Closes {new Date(job.closes_at).toLocaleDateString("en-KE")}</span>}</div>
                  {job.salary_range && <p className="text-sm font-medium mt-4">{job.salary_range}</p>}
                  <div className="mt-6 flex flex-wrap gap-3"><Button onClick={() => { setApplicationVacancy(job); setAgreementAccepted(false); setFile(null); }}>Apply now <ArrowRight className="h-4 w-4 ml-2" /></Button><Button variant="outline" onClick={() => setExpandedVacancy(expandedVacancy?.id === job.id ? null : job)}>{expandedVacancy?.id === job.id ? "Hide details" : "View details"}</Button></div>
                  {expandedVacancy?.id === job.id && <div className="mt-6 pt-5 border-t space-y-4 text-sm"><p className="whitespace-pre-line leading-relaxed">{job.description}</p>{job.responsibilities?.length > 0 && <div><h4 className="font-semibold mb-2">Responsibilities</h4><ul className="list-disc pl-5 space-y-1 text-muted-foreground">{job.responsibilities.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}{job.requirements?.length > 0 && <div><h4 className="font-semibold mb-2">Requirements</h4><ul className="list-disc pl-5 space-y-1 text-muted-foreground">{job.requirements.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}{job.benefits?.length > 0 && <div><h4 className="font-semibold mb-2">What we offer</h4><ul className="list-disc pl-5 space-y-1 text-muted-foreground">{job.benefits.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}<p className="text-xs text-muted-foreground">{job.experience_required ? `Experience: ${job.experience_required}. ` : ""}{job.education_required ? `Education: ${job.education_required}.` : ""}</p></div>}
                </article>)}
              </div>}
          </div>

          {selectedVacancy && <div id="application-form" className="scroll-mt-24 mt-16 max-w-3xl mx-auto">
            <div className="mb-6"><p className="text-xs uppercase tracking-[0.18em] text-primary font-semibold mb-2">Your next step</p><h2 className="text-3xl font-bold">Apply for {selectedVacancy.title}</h2><p className="text-sm text-muted-foreground mt-2">No account or registration is required. Your application will be sent securely to our HR team.</p></div>
            <form onSubmit={apply} className="rounded-2xl border bg-card p-5 sm:p-8 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div><label className="text-sm font-medium block mb-1.5">Full name *</label><Input required maxLength={160} value={form.applicant_name} onChange={e=>{setForm({...form,applicant_name:e.target.value});setAgreementAccepted(false);}} placeholder="Your full name" /></div>
                <div><label className="text-sm font-medium block mb-1.5">Email address *</label><Input required type="email" maxLength={254} value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com" /></div>
                <div><label className="text-sm font-medium block mb-1.5">Phone number *</label><Input required type="tel" maxLength={30} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+254…" /></div>
                <div><label className="text-sm font-medium block mb-1.5">County / Town</label><Input value={form.county} onChange={e=>setForm({...form,county:e.target.value})} placeholder="e.g. Nairobi" /></div>
                <div><label className="text-sm font-medium block mb-1.5">Years of experience</label><Input type="number" min="0" max="60" step="0.5" value={form.experience_years} onChange={e=>setForm({...form,experience_years:e.target.value})} placeholder="e.g. 2" /></div>
                <div><label className="text-sm font-medium block mb-1.5">Highest qualification</label><Input value={form.highest_qualification} onChange={e=>setForm({...form,highest_qualification:e.target.value})} placeholder="Your qualification" /></div>
                <div><label className="text-sm font-medium block mb-1.5">Available from</label><Input type="date" value={form.availability_date} onChange={e=>setForm({...form,availability_date:e.target.value})} /></div>
              </div>
              <div><label className="text-sm font-medium block mb-1.5">Cover letter / introduction</label><Textarea rows={5} maxLength={8000} value={form.cover_letter} onChange={e=>setForm({...form,cover_letter:e.target.value})} placeholder="Tell us why you're interested in this role and what you would bring to the team." /></div>
              {selectedVacancy.title.toLowerCase().includes("sales agent") && <section className="rounded-xl border border-primary/30 bg-muted/20 p-4 sm:p-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary mb-2">Required before document upload</p>
                  <h3 className="text-lg font-bold">Sales Agent Role, Benefits & Subcontractor Agreement</h3>
                  <p className="text-xs text-muted-foreground mt-1">Version {SALES_AGENT_AGREEMENT_VERSION} · Read the role, earning structure, support and working terms before continuing.</p>
                </div>
                <div className="max-h-[32rem] overflow-y-auto rounded-lg border bg-background p-4 sm:p-5 text-sm leading-relaxed space-y-4">
                  <div className="rounded-lg bg-primary/5 p-3 space-y-1">
                    <p className="font-semibold text-base">Role at a glance</p>
                    <p>Independent, flexible, commission-based Sales Agent serving Nairobi and surrounding areas. Your work is to bring customers to Concept Cleaning Services, help them understand our services and packages, and support them through the approved booking process.</p>
                    <p><strong>Important:</strong> This is not a salaried position. There is no guaranteed monthly income, fixed salary, or guaranteed supply of leads. Your earnings depend on eligible sales that are completed, paid, verified and attributed to you.</p>
                  </div>
                  <p><strong>1. Who you will represent.</strong> You will introduce customers to Concept Cleaning Services, a provider of residential and commercial cleaning, deep cleaning, upholstery and mattress cleaning, fumigation and pest-control services. You must use the Company's approved service information, packages, prices and marketing materials.</p>
                  <p><strong>2. Your main responsibilities.</strong> You are expected to: (a) identify and approach potential homeowners, tenants, landlords, property managers and business customers; (b) explain the Company's cleaning and fumigation services and available packages clearly; (c) generate genuine enquiries and qualified leads; (d) follow up professionally with interested customers; (e) help customers submit booking requests through approved Company channels; (f) provide accurate customer details and booking requirements with the customer's permission; (g) coordinate with the Company team where a quote, site assessment or service clarification is needed; and (h) maintain professional relationships and report customer feedback, complaints or service issues promptly.</p>
                  <p><strong>3. What a normal working arrangement looks like.</strong> You may prospect and follow up using your phone, WhatsApp, referrals, personal networks, approved promotional materials and in-person outreach. You can organise your own activity and working time, subject to customer commitments and Company procedures. You are not promised a fixed shift, exclusive territory, minimum number of leads or minimum number of bookings. You must not claim to be an employee or authorised signatory of the Company.</p>
                  <p><strong>4. Commission and sales tiers.</strong> Commission is based on eligible sales attributed to you and verified by the Company:
                    <br/><strong>Bronze:</strong> 5% starting commission.
                    <br/><strong>Silver:</strong> 7.5% when you reach the programme's KES 50,000 sales threshold.
                    <br/><strong>Gold:</strong> 10% when you reach the programme's KES 100,000 sales threshold.
                    <br/>The Company will confirm the qualifying sales and applicable tier in its agent records. A lead or quotation alone does not earn commission. The booking must be valid, completed, paid and verifiably attributed to you. Cancelled, refunded, unpaid, duplicate, fraudulent or unverified bookings do not qualify; adjustments may be made where a payment is reversed or a booking is refunded.</p>
                  <p><strong>5. Additional booking bonus.</strong> An eligible booking valued above KES 20,000 may qualify for a KES 1,000 bonus, subject to verification and the Company's agent programme rules. The bonus is not automatic for every enquiry or quotation and is only payable where the qualifying booking is completed and paid.</p>
                  <p><strong>6. When and how you are paid.</strong> Verified commissions are ordinarily processed once every seven (7) days after reconciliation, subject to the Company's payment procedures. You must provide accurate payment details and promptly raise any commission query with the supporting booking reference. You are responsible for your own personal tax obligations where applicable.</p>
                  <p><strong>7. Benefits and support from the Company.</strong> Subject to onboarding and the Company's operating procedures, you receive:
                    <br/>• A flexible, independent working arrangement, rather than fixed daily office hours.
                    <br/>• Commission earning opportunities from 5% up to 10% as you progress through the sales tiers.
                    <br/>• Eligibility for the KES 1,000 bonus on qualifying bookings above KES 20,000.
                    <br/>• Product and service information so you can explain the Company's cleaning and pest-control solutions accurately.
                    <br/>• Guidance on the approved customer enquiry and booking process.
                    <br/>• Access to approved marketing information and materials where made available.
                    <br/>• A Company team to refer customers to for quotations, service questions, booking confirmation and operational coordination.
                    <br/>• Weekly commission processing for verified earnings, subject to reconciliation.</p>
                  <p><strong>8. What you provide and what is not guaranteed.</strong> You ordinarily provide your own smartphone, telephone/data, transport and day-to-day prospecting expenses unless the Company approves a specific expense in writing beforehand. The Company does not promise a fixed salary, allowance, paid leave, medical cover, transport reimbursement, guaranteed leads, guaranteed sales, or a minimum commission. Any separate benefit or reimbursement must be expressly confirmed in writing.</p>
                  <p><strong>9. Customer payments and limits of authority.</strong> Direct customers to the Company's official payment channels only. Never collect or keep customer money in a personal account, issue unofficial receipts, change approved prices, promise unapproved discounts, guarantee service outcomes, confirm a service date without authorisation, sign contracts on behalf of the Company, or make commitments beyond your assigned role.</p>
                  <p><strong>10. Conduct, honesty and customer care.</strong> Treat customers, staff and other agents respectfully. Do not mislead, harass, pressure or make false claims to win a booking. Use only approved information, disclose relevant details honestly, and report complaints, incidents, suspected fraud or mistakes promptly. Protect the Company's reputation and follow reasonable sales, customer-care and safety instructions.</p>
                  <p><strong>11. Confidentiality and personal data.</strong> Customer names, phone numbers, addresses, leads, booking information, pricing, business records, system access and other non-public Company information are confidential. Use customer information only for authorised Company work and with appropriate permission. Do not sell, disclose, copy for personal use or retain customer data for unrelated purposes. Protect login credentials and promptly report any loss, unauthorised access or disclosure. These duties continue after the engagement ends.</p>
                  <p><strong>12. Independent subcontracting arrangement.</strong> The role is intended as an independent, commission-based subcontracting arrangement and not a promise of salaried employment. The actual legal status of the relationship will be determined in accordance with applicable Kenyan law and the facts of the working arrangement. Applying does not guarantee appointment. The engagement begins only after the Company selects you and confirms appointment and onboarding in writing.</p>
                  <p><strong>13. Ending or suspending the engagement.</strong> Either party may end the engagement by giving reasonable notice. The Company may suspend access or end the engagement immediately in cases of fraud, dishonesty, misuse of customer data or funds, serious misconduct, unauthorised commitments or material breach of these terms. Properly earned and verified commissions remain subject to final reconciliation.</p>
                  <p><strong>14. Changes, questions and disputes.</strong> The Company will communicate changes to commission rates or programme rules. Changes will not retrospectively reduce commission already earned on verified completed bookings. Raise questions or concerns with the Company's authorised contact before accepting if any part of the role or earning structure is unclear. The parties should first attempt to resolve disputes in good faith. These terms are governed by the laws of Kenya, subject to mandatory legal protections and procedures.</p>
                  <p><strong>15. Applicant acknowledgement.</strong> By accepting, you confirm that you have read and understood the role, responsibilities, benefits, commission conditions, expenses and limitations described above; that you understand there is no fixed salary or guaranteed income; and that you agree these terms will form the basis of any Sales Agent engagement if the Company selects and appoints you through its onboarding process.</p>
                </div>
                <label className="flex items-start gap-3 cursor-pointer text-sm">
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-primary" checked={agreementAccepted} disabled={!form.applicant_name.trim()} onChange={e=>setAgreementAccepted(e.target.checked)} />
                  <span><strong>I have read, understood and accept the Independent Sales Agent Subcontractor Agreement.</strong><span className="block text-xs text-muted-foreground mt-1">Acceptance is recorded against the applicant name entered above. Enter your full name first to enable this consent.</span></span>
                </label>
              </section>}
              <div className="rounded-xl border border-dashed border-primary/40 bg-muted/20 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="rounded-lg bg-primary/10 p-3"><UploadCloud className="h-5 w-5 text-primary" /></div>
                    <div className="min-w-0"><span className="font-semibold text-sm block">Upload your CV / résumé *</span><span className="text-xs text-muted-foreground">Choose a document from your phone or computer · PDF, DOC or DOCX · Maximum 10 MB</span></div>
                  </div>
                  <Button type="button" variant="outline" disabled={selectedVacancy.title.toLowerCase().includes("sales agent") && !agreementAccepted} onClick={() => document.getElementById("career-cv")?.click()}><UploadCloud className="h-4 w-4 mr-2" />{file ? "Change document" : "Choose document"}</Button>
                </div>
                <input id="career-cv" className="sr-only" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required disabled={selectedVacancy.title.toLowerCase().includes("sales agent") && !agreementAccepted} onChange={e=>setFile(e.target.files?.[0] || null)} />
                {file ? <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border bg-background p-3">
                  <div className="flex items-center gap-2 min-w-0"><FileText className="h-5 w-5 shrink-0 text-primary" /><div className="min-w-0"><p className="text-sm font-medium truncate">{file.name}</p><p className="text-xs text-muted-foreground">{(file.size/1024/1024).toFixed(2)} MB · Ready to upload</p></div></div>
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove selected CV" onClick={() => { setFile(null); const input = document.getElementById("career-cv") as HTMLInputElement | null; if (input) input.value = ""; }}><X className="h-4 w-4" /></Button>
                </div> : <p className="mt-3 text-xs text-muted-foreground">No document selected. Select your CV to continue.</p>}
              </div>
              <p className="text-xs text-muted-foreground">By submitting, you consent to Concept Cleaning Services using the information and documents provided to assess your application. Applicant documents are private and available only to authorized HR personnel. For the Sales Agent role, the subcontractor agreement above must be accepted before a CV can be selected or the application submitted.</p>
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>{submitting ? "Submitting application…" : "Submit application"} <ArrowRight className="h-4 w-4 ml-2" /></Button>
            </form>
          </div>}
        </div>
      </section>
    </div>
  );
}
