import { Link } from "react-router-dom";
import { Sparkles, Phone, MapPin } from "lucide-react";

const Footer = () => (
  <footer className="bg-foreground text-background/80">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-terracotta flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg text-background">Concept</span>
          </div>
          <p className="text-sm leading-relaxed text-background/60">
            Professional cleaning & car detailing services. We make every space shine.
          </p>
        </div>

        <div>
          <h4 className="font-semibold text-background mb-4 text-sm uppercase tracking-wider">Services</h4>
          <ul className="space-y-2 text-sm">
            {["Home Cleaning", "Deep Cleaning", "Car Detailing", "Fumigation"].map((s) => (
              <li key={s}>
                <Link to="/services" className="hover:text-terracotta transition-colors">{s}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-background mb-4 text-sm uppercase tracking-wider">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-terracotta transition-colors">About Us</Link></li>
            <li><Link to="/portfolio" className="hover:text-terracotta transition-colors">Our Work</Link></li>
            <li><Link to="/booking" className="hover:text-terracotta transition-colors">Book Now</Link></li>
            <li><Link to="/contact" className="hover:text-terracotta transition-colors">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-background mb-4 text-sm uppercase tracking-wider">Contact</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-terracotta" />
              <a href="tel:+254796563741" className="hover:text-terracotta transition-colors">+254 796 563 741</a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-terracotta" />
              <span>Nairobi, Kenya</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-10 pt-6 border-t border-background/10 text-center text-xs text-background/40">
        © {new Date().getFullYear()} Concept Cleaning Services. All rights reserved.
      </div>
    </div>
  </footer>
);

export default Footer;
