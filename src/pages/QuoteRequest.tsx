import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Download, FileText, Loader2, LockKeyhole, Phone, ShieldCheck, UserRound } from "lucide-react";
import jsPDF from "jspdf";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PageHead from "@/components/PageHead";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { fetchWebsiteCatalogue, submitWebsiteServiceRequest } from "@/lib/website-service-intake";
import { toast } from "sonner";

const money = (value: unknown) => `KES ${Number(value ?? 0).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;

const QuoteRequest = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [services, setServices] = useState<any[]>([]);
  const [bundles, setBundles] = useState<any[]>([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [phone, setPhone] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profileComplete, setProfileComplete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authRedirecting, setAuthRedirecting] = useState(false);
  const [error, setError] = useState("");
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  const packageId = params.get("package");
  const serviceId = params.get("serviceId");
  const serviceName = params.get("service");

  useEffect(() => {
    let active = true;
    fetchWebsiteCatalogue()
      .then((catalogue) => {
        if (!active) return;
        setServices(catalogue.services ?? []);
        setBundles(catalogue.bundles ?? []);
      })
      .catch((err) => {
        console.error("Quotation catalogue could not be loaded:", err);
        if (active) setError(err?.message || "We couldn't load this service. Please try again.");
      })
      .finally(() => { if (active) setCatalogueLoading(false); });
    return () => { active = false; };
  }, []);

  const selectedBundle = useMemo(
    () => bundles.find((item) => String(item.id) === String(packageId)) ?? null,
    [bundles, packageId],
  );
  const selectedService = useMemo(
    () => services.find((item) => String(item.id) === String(serviceId))
      ?? services.find((item) => String(item.name ?? "").trim().toLowerCase() === String(serviceName ?? "").trim().toLowerCase())
      ?? null,
    [services, serviceId, serviceName],
  );

  const selectedItems = useMemo(() => {
    if (selectedBundle) {
      const quantities = new Map<string, number>();
      (selectedBundle.items ?? []).forEach((item: any) => {
        const label = item.item_label || item.service_name || item.service?.name || "";
        const id = item.service_id ?? item.serviceId ?? item.service?.id
          ?? services.find((service) => String(service.name ?? "").trim().toLowerCase() === String(label).trim().toLowerCase())?.id;
        if (!id) return;
        quantities.set(String(id), (quantities.get(String(id)) ?? 0) + Math.max(1, Number(item.quantity ?? 1)));
      });
      return Array.from(quantities, ([id, quantity]) => ({ service_id: id, quantity }));
    }
    return selectedService ? [{ service_id: String(selectedService.id), quantity: 1 }] : [];
  }, [selectedBundle, selectedService, services]);

  const title = selectedBundle?.title || selectedService?.name || serviceName || "Selected service";
  const displayPrice = selectedBundle
    ? `${selectedBundle.price_mode === "starting_from" ? "From " : ""}${money(selectedBundle.price_value)}`
    : selectedService
      ? selectedService.price_type === "custom" ? "Custom quotation" : `From ${money(selectedService.price_value)}`
      : "";

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      setProfileLoading(true);
      const { data, error: profileError } = await (supabase as any)
        .from("website_customer_profiles")
        .select("full_name,phone,address,county")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!active) return;
      if (profileError) {
        console.error("Could not load customer contact details:", profileError);
      } else if (data) {
        setProfileName(data.full_name || "");
        if (data.phone) setPhone((current) => current || data.phone);
        setProfileComplete(Boolean(data.full_name?.trim() && data.phone?.trim() && data.address?.trim() && data.county?.trim()));
      }
      setProfileLoading(false);
    })();
    return () => { active = false; };
  }, [user]);

  const beginGoogleSignIn = async () => {
    setAuthRedirecting(true);
    const returnPath = window.location.pathname + window.location.search;
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + returnPath },
    });
    if (authError) {
      console.error("Quotation Google sign-in failed:", authError);
      toast.error(authError.message || "Google sign-in failed. Please try again.");
      setAuthRedirecting(false);
    }
  };

  const submitRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      beginGoogleSignIn();
      return;
    }
    if (!selectedItems.length) {
      toast.error("This service selection could not be matched to the current catalogue. Please contact our team.");
      return;
    }
    const cleanPhone = phone.trim();
    if (!/^[0-9+()\s-]{7,20}$/.test(cleanPhone)) {
      toast.error("Please enter a valid phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const customerName = profileName || user.user_metadata?.full_name || user.user_metadata?.name
        || user.email?.split("@")[0] || "Customer";
      const { error: profileError } = await (supabase as any)
        .from("website_customer_profiles")
        .upsert({
          user_id: user.id,
          full_name: customerName,
          email: user.email ?? null,
          phone: cleanPhone,
        }, { onConflict: "user_id" });
      if (profileError) throw profileError;

      const result = await submitWebsiteServiceRequest({
        customer_type: "registered",
        name: customerName,
        phone: cleanPhone,
        email: user.email ?? null,
        location: "To be confirmed",
        property_type: "To be confirmed",
        instructions: [
          "Official quotation requested from the website service/package page.",
          `Selected: ${title}`,
          selectedBundle ? `Package ID: ${selectedBundle.id}; package price shown: ${money(selectedBundle.price_value)}` : null,
          "Service location and scope to be confirmed with the client before the official quotation is issued.",
        ].filter(Boolean).join("\n"),
        items: selectedItems,
        ...(selectedBundle ? { bundle_offer_id: selectedBundle.id } : {}),
      });

      setRequestSubmitted(true);
      toast.success(`Quotation request received · ${result.request_reference}`);
    } catch (err: any) {
      console.error("Quotation request failed:", err);
      toast.error(err?.message || "We couldn't submit your quotation request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const downloadIndicativeQuotation = () => {
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const margin = 18;
    const pageWidth = pdf.internal.pageSize.getWidth();
    const right = pageWidth - margin;
    const isCustom = !selectedBundle && selectedService?.price_type === "custom";
    const amount = Number(selectedBundle?.price_value ?? selectedService?.price_value ?? 0);
    const amountLabel = isCustom ? "Subject to assessment" : `${selectedBundle?.price_mode === "starting_from" || selectedService?.price_type === "starting_from" ? "From " : ""}${money(amount)}`;

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(17);
    pdf.setTextColor(20, 34, 52);
    pdf.text("CONCEPT CLEANING SERVICES", margin, 20);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(170, 132, 45);
    pdf.text("INDICATIVE QUOTATION", margin, 28);
    pdf.setDrawColor(220, 220, 220);
    pdf.line(margin, 34, right, 34);

    pdf.setFontSize(10);
    pdf.setTextColor(45, 52, 60);
    pdf.text(`Prepared: ${new Date().toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}`, margin, 44);
    pdf.text(`Customer: ${profileName || user?.user_metadata?.full_name || user?.email || "Customer"}`, margin, 52);
    pdf.text(`Email: ${user?.email || "Not provided"}`, margin, 60);
    pdf.text(`Phone: ${phone.trim() || "To be confirmed"}`, margin, 68);

    pdf.setFillColor(245, 246, 247);
    pdf.roundedRect(margin, 80, right - margin, 34, 3, 3, "F");
    pdf.setFont("helvetica", "bold");
    pdf.text(selectedBundle ? "Package" : "Service", margin + 5, 90);
    pdf.setFont("helvetica", "normal");
    pdf.text(pdf.splitTextToSize(String(title), right - margin - 10), margin + 5, 98);
    pdf.setFont("helvetica", "bold");
    pdf.text("Indicative price", margin + 5, 107);
    pdf.text(amountLabel, right - 5, 107, { align: "right" });

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(90, 98, 106);
    const note = "This is an automatically generated indicative estimate based on the service or package price currently displayed on our website. It is not an official quotation, invoice, or booking confirmation. Final pricing may change after confirmation of property size, service scope, location, condition, and any additional requirements. Our team will issue the official quotation after reviewing your request.";
    pdf.text(pdf.splitTextToSize(note, right - margin), margin, 128);
    pdf.setFontSize(8);
    pdf.text("www.conceptcleaningservices.co.ke", margin, 282);
    pdf.text("Thank you for considering Concept Cleaning Services.", right, 282, { align: "right" });
    const fileName = `Concept-Indicative-Quotation-${String(title).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "service"}.pdf`;
    pdf.save(fileName);
  };

  const validSelection = Boolean(selectedBundle || selectedService);
  const googleName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email;

  return (
    <>
      <PageHead title="Request a Quotation | Concept Cleaning Services" description="Request an official cleaning quotation from Concept Cleaning Services." />
      <main className="min-h-[75vh] bg-cream px-4 py-12 pt-28 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-2xl">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-gold shadow-sm">
              <FileText className="h-7 w-7" />
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold">Concept Cleaning Services</p>
            <h1 className="font-display text-3xl font-bold text-primary sm:text-4xl">Request your quotation</h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
              Sign in once to download your indicative quotation. You can submit a request for an official quotation separately or visit My Portal whenever you choose.
            </p>
          </div>

          <section className="overflow-hidden rounded-3xl border border-gold/20 bg-card shadow-lg">
            <div className="border-b border-border bg-gradient-to-r from-primary to-primary/90 p-6 text-primary-foreground sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold">Your selection</p>
              <h2 className="mt-2 text-xl font-bold">{catalogueLoading ? "Loading selection…" : title}</h2>
              {displayPrice && <p className="mt-1 text-sm text-primary-foreground/80">{displayPrice}</p>}
            </div>

            <div className="space-y-6 p-6 sm:p-8">
              {catalogueLoading || authLoading || profileLoading ? (
                <div className="flex items-center justify-center gap-3 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" /> Preparing your quotation request…
                </div>
              ) : error || !validSelection ? (
                <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5 text-sm text-destructive">
                  {error || "We couldn't identify the selected service or package. Please return to its page and try again."}
                  <Button variant="outline" className="mt-4" onClick={() => navigate("/services")}>Browse services</Button>
                </div>
              ) : !user ? (
                <div className="space-y-4 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <LockKeyhole className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-primary">Sign in to continue</h3>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Use your Google account to securely access your quotation. Your selected {selectedBundle ? "package" : "service"} will be kept while you sign in.
                  </p>
                  <Button className="w-full rounded-full" onClick={() => void beginGoogleSignIn()}>
                    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.24 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 0 0 4.2l-3.66 2.84a11 11 0 0 1 0-9.88z"/><path fill="#EA4335" d="M5.84 9.9C6.71 7.3 9.14 5.38 12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06z"/></svg>
                    {authRedirecting ? "Connecting to Google…" : "Continue with Google"} <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  <p className="text-xs text-muted-foreground">Your sign-in is remembered on this device, so you can return without signing in again while your session remains active.</p>
                </div>
              ) : (
                <>
                <div className="space-y-3">
                  <Button type="button" onClick={downloadIndicativeQuotation} className="h-12 w-full rounded-full">
                    <Download className="mr-2 h-4 w-4" /> Download indicative quotation PDF
                  </Button>
                  <Button type="button" variant="outline" onClick={() => navigate("/portal")} className="w-full rounded-full">
                    <UserRound className="mr-2 h-4 w-4" /> My Portal
                  </Button>
                  <p className="text-center text-xs leading-5 text-muted-foreground">
                    Your indicative PDF is available immediately. Submitting the form below is optional and sends a separate request for our team to prepare an official quotation.
                  </p>
                </div>

                <form onSubmit={submitRequest} className="space-y-5">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                      <div className="min-w-0">
                        <p className="font-semibold text-emerald-900">Google account connected</p>
                        <p className="mt-0.5 truncate text-sm text-emerald-800">{googleName}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="quote-phone" className="text-sm font-semibold text-primary">Your phone number</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input id="quote-phone" type="tel" autoComplete="tel" inputMode="tel" required
                        className="h-12 pl-10" placeholder="+254 7XX XXX XXX"
                        value={phone} onChange={(event) => setPhone(event.target.value)} disabled={profileComplete} />
                    </div>
                    <p className="text-xs text-muted-foreground">{profileComplete ? "Using the phone number saved in your completed, locked customer profile." : "We’ll use this number to identify your request and contact you about the quotation."}</p>
                  </div>

                  {requestSubmitted ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Your official quotation request has been sent to our team. You can download the indicative PDF above or open My Portal at any time.</p> : <Button type="submit" disabled={submitting || !phone.trim()} className="h-12 w-full rounded-full">
                    {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting request…</> : <>Submit quotation request <ArrowRight className="ml-2 h-4 w-4" /></>}
                  </Button>}
                </form>
                </>
              )}

              <div className="border-t border-border pt-4">
                <div className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  The downloaded PDF is indicative only. Your official quotation will be prepared by our team after reviewing your request and will then be available under My Documents.
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
};

export default QuoteRequest;
