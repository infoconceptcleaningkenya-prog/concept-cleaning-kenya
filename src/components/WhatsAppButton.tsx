import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";

const WhatsAppButton = () => (
  <a
    href={whatsappLink("Hello, I would like to book a cleaning service")}
    target="_blank"
    rel="noopener noreferrer"
    className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-primary-foreground shadow-lg hover:shadow-xl transition-all flex items-center justify-center group"
    aria-label="Chat on WhatsApp"
  >
    <MessageCircle className="w-6 h-6 group-hover:scale-110 transition-transform" />
  </a>
);

export default WhatsAppButton;
