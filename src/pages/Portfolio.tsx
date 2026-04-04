import { useState } from "react";
import { samplePortfolio } from "@/data/portfolio";
import { serviceCategories } from "@/data/services";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { PortfolioItem } from "@/data/portfolio";

const categories = ["All", ...Array.from(new Set(samplePortfolio.map((p) => p.category)))];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const Portfolio = () => {
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<PortfolioItem | null>(null);

  const filtered = filter === "All" ? samplePortfolio : samplePortfolio.filter((p) => p.category === filter);

  return (
    <div>
      <section className="section-padding bg-foreground text-background pt-24 sm:pt-32">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Our <span className="text-primary">Work</span></h1>
            <p className="text-background/60 text-lg">See the difference we make — before and after.</p>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap gap-2 mb-8">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  filter === cat ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item) => (
              <motion.div
                key={item.id}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="rounded-2xl overflow-hidden bg-card border border-border hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelected(item)}
              >
                <div className="grid grid-cols-2 h-48">
                  <div className="relative">
                    <img src={item.beforeImage} alt="Before" className="w-full h-full object-cover" />
                    <span className="absolute bottom-2 left-2 text-xs font-medium bg-foreground/80 text-background px-2 py-0.5 rounded">Before</span>
                  </div>
                  <div className="relative">
                    <img src={item.afterImage} alt="After" className="w-full h-full object-cover" />
                    <span className="absolute bottom-2 left-2 text-xs font-medium bg-primary text-primary-foreground px-2 py-0.5 rounded">After</span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-semibold text-sm">{item.title}</h3>
                    <span className="text-xs text-muted-foreground">{item.date}</span>
                  </div>
                  <p className="text-muted-foreground text-xs">{item.category}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Full View Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-foreground/80 flex items-center justify-center p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-card rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h2 className="font-bold text-lg">{selected.title}</h2>
                <button onClick={() => setSelected(null)} className="p-1 rounded-lg hover:bg-muted">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <div className="relative">
                  <img src={selected.beforeImage} alt="Before" className="w-full aspect-square object-cover" />
                  <span className="absolute bottom-3 left-3 text-sm font-medium bg-foreground/80 text-background px-3 py-1 rounded-lg">Before</span>
                </div>
                <div className="relative">
                  <img src={selected.afterImage} alt="After" className="w-full aspect-square object-cover" />
                  <span className="absolute bottom-3 left-3 text-sm font-medium bg-primary text-primary-foreground px-3 py-1 rounded-lg">After</span>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-medium bg-accent text-accent-foreground px-2.5 py-1 rounded-full">{selected.category}</span>
                  <span className="text-xs text-muted-foreground">{selected.date}</span>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">{selected.description}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Portfolio;
