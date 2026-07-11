import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, CheckCircle, MessageCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { whatsappLink, bookingConfirmationMessage } from "@/lib/whatsapp";
import { getRewardTier } from "@/lib/rewards";
import { useSearchParams } from "react-router-dom";
import { generateBookingNumber } from "@/lib/numbering";
import { useAuth } from "@/hooks/useAuth";
import RewardBadge from "@/components/RewardBadge";


const Booking = () => {
  const [searchParams] = useSearchParams();
  const { user, profile } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [bookingNumber, setBookingNumber] = useState("");
  const [date, setDate] = useState<Date>();
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    name: "", phone: "", location: "", service: "", time: "", notes: "",
  });

  useEffect(() => {
    if (profile) {
      setFormData((f) => ({
        ...f,
        name: f.name || profile.full_name || "",
        phone: f.phone || profile.phone || "",
        location: f.location || profile.address || "",
      }));
    }
  }, [profile]);


  useEffect(() => {
    supabase.from("services").select("name, price_value").eq("is_active", true).order("sort_order").then(({ data }) => {
      setServices(data ?? []);
    });
    const preselect = searchParams.get("service");
    if (preselect) setFormData((f) => ({ ...f, service: preselect }));
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.service || !date) {
      toast.error("Please fill in all required fields");
      return;
    }
    setLoading(true);
    try {
      const { data: existingClients } = await supabase
        .from("clients").select("id, user_id").eq("phone", formData.phone).limit(1);

      let clientId: string;
      if (existingClients && existingClients.length > 0) {
        clientId = existingClients[0].id;
        if (user && !existingClients[0].user_id) {
          await supabase.from("clients").update({ user_id: user.id, email: user.email }).eq("id", clientId);
        }
      } else {
        const { data: newClient, error: clientError } = await supabase
          .from("clients")
          .insert({ name: formData.name, phone: formData.phone, location: formData.location, user_id: user?.id ?? null, email: user?.email ?? null })
          .select("id").single();
        if (clientError) throw clientError;
        clientId = newClient.id;
      }


      const bkNum = await generateBookingNumber();

      const { error: bookingError } = await supabase.from("bookings").insert({
        booking_number: bkNum,
        client_id: clientId,
        service: formData.service,
        date: format(date, "yyyy-MM-dd"),
        time: formData.time || null,
        location: formData.location || null,
        notes: formData.notes || null,
        status: "Pending",
      });
      if (bookingError) throw bookingError;

      setBookingNumber(bkNum);
      setSubmitted(true);
      toast.success("Booking submitted successfully!");
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to submit booking. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const selectedSvcForWa = services.find((s) => s.name === formData.service);
  const rewardForWa = selectedSvcForWa ? getRewardTier(Number(selectedSvcForWa.price_value)) : null;

  const waMessage = `${bookingConfirmationMessage({
    name: formData.name, phone: formData.phone, service: formData.service,
    location: formData.location, date: date ? format(date, "PPP") : "",
  })}${rewardForWa ? `\n\nFree Rewards:\n${rewardForWa.items.map((i) => `- ${i}`).join("\n")}` : ""}`;

  if (submitted) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center section-padding">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Booking Confirmed!</h2>
          <p className="text-muted-foreground mb-4">Your booking number is</p>
          <div className="bg-muted rounded-xl px-6 py-4 mb-6">
            <span className="text-2xl font-bold text-primary">{bookingNumber}</span>
          </div>
          <p className="text-muted-foreground text-sm mb-6">Confirm your booking via WhatsApp for faster processing.</p>
          <div className="flex flex-col gap-3">
            <Button asChild className="bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-primary-foreground">
              <a href={whatsappLink(waMessage)} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4 mr-2" /> Confirm on WhatsApp
              </a>
            </Button>
            <Button variant="outline" onClick={() => { setSubmitted(false); setFormData({ name: "", phone: "", location: "", service: "", time: "", notes: "" }); setDate(undefined); }}>
              Book Another Service
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div>
      <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Book a <span className="text-primary">Service</span></h1>
            <p className="text-background/60 text-lg">Fill in the form below and we'll get back to you promptly.</p>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Full Name *</label>
              <Input placeholder="John Doe" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Phone Number *</label>
              <Input placeholder="+254 7XX XXX XXX" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Location</label>
              <Input placeholder="e.g. Westlands, Nairobi" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Service *</label>
              <Select value={formData.service} onValueChange={(v) => setFormData({ ...formData, service: v })}>
                <SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger>
                <SelectContent>
                  {services.map((s) => (<SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>))}
                </SelectContent>
              </Select>
              {(() => {
                const selectedSvc = services.find((s) => s.name === formData.service);
                return selectedSvc ? <RewardBadge amount={Number(selectedSvc.price_value)} /> : null;
              })()}
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Preferred Date *</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date} onSelect={setDate} disabled={(d) => d < new Date()} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Preferred Time</label>
              <Select value={formData.time} onValueChange={(v) => setFormData({ ...formData, time: v })}>
                <SelectTrigger><SelectValue placeholder="Select time" /></SelectTrigger>
                <SelectContent>
                  {["8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"].map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Additional Notes</label>
              <Textarea placeholder="Any special requirements..." value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={3} />
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Submitting..." : "Submit Booking"}
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
};

export default Booking;
