import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { services } from "@/data/services";
import { Home, Sparkles, Armchair, Car, LayoutGrid, PaintBucket, Bug } from "lucide-react";
import { motion } from "framer-motion";

const iconMap: Record<string, React.ElementType> = {
  Home, Sparkles, Armchair, Car, LayoutGrid, PaintBucket, Bug,
};

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5 } }),
};

const Services = () => (
  <div>
    <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
      <div className="max-w-7xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Our <span className="text-primary">Services</span></h1>
          <p className="text-background/60 text-lg">Quality cleaning solutions for every need.</p>
        </motion.div>
      </div>
    </section>

    <section className="section-padding">
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((service, i) => {
          const Icon = iconMap[service.icon] || Sparkles;
          return (
            <motion.div
              key={service.id}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="p-6 rounded-2xl bg-card border border-border hover:shadow-lg transition-shadow flex flex-col"
            >
              <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mb-4">
                <Icon className="w-6 h-6 text-accent-foreground" />
              </div>
              <h3 className="font-bold text-lg mb-2">{service.title}</h3>
              <p className="text-muted-foreground text-sm mb-4 flex-1">{service.description}</p>
              <div className="flex items-center justify-between mt-auto">
                <span className="text-sm font-semibold text-primary">
                  From KES {service.startingPrice.toLocaleString()}
                </span>
                <Button asChild size="sm">
                  <Link to="/booking">Book Now</Link>
                </Button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  </div>
);

export default Services;
