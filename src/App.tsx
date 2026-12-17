import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AnalyticsConsentBanner, WebsiteAnalytics } from "@/components/WebsiteAnalytics";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { CartProvider } from "@/contexts/CartContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { AuthProvider } from "@/hooks/useAuth";
import PublicLayout from "@/components/PublicLayout";
import PortalLayout from "@/components/PortalLayout";
const Index = lazy(() => import("./pages/Index"));
const About = lazy(() => import("./pages/About"));
const Services = lazy(() => import("./pages/Services"));
const ServiceDetail = lazy(() => import("./pages/ServiceDetail"));
const CategoryDetail = lazy(() => import("./pages/CategoryDetail"));
const Packages = lazy(() => import("./pages/Packages"));
const BuildPackage = lazy(() => import("./pages/BuildPackage"));
const Offers = lazy(() => import("./pages/Offers"));
const PackageDetail = lazy(() => import("./pages/PackageDetail"));
const Portfolio = lazy(() => import("./pages/Portfolio"));
const Booking = lazy(() => import("./pages/Booking"));
const QuoteRequest = lazy(() => import("./pages/QuoteRequest"));
const Contact = lazy(() => import("./pages/Contact"));
const Commercial = lazy(() => import("./pages/Commercial"));
const PropertyCare = lazy(() => import("./pages/PropertyCare"));
const Careers = lazy(() => import("./pages/Careers"));
const Shop = lazy(() => import("./pages/Shop"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Auth = lazy(() => import("./pages/Auth"));
const PortalDashboard = lazy(() => import("./pages/portal/PortalDashboard"));
const PortalBookings = lazy(() => import("./pages/portal/PortalBookings"));
const PortalDocuments = lazy(() => import("./pages/portal/PortalDocuments"));
const PortalRewards = lazy(() => import("./pages/portal/PortalRewards"));
const PortalRefer = lazy(() => import("./pages/portal/PortalRefer"));
const PortalProfile = lazy(() => import("./pages/portal/PortalProfile"));
const PortalProperties = lazy(() => import("./pages/portal/PortalProperties"));
const PortalAssets = lazy(() => import("./pages/portal/PortalAssets"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ClientSignature = lazy(() => import("./pages/ClientSignature"));

const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminBookings = lazy(() => import("./pages/admin/AdminBookings"));
const AdminServices = lazy(() => import("./pages/admin/AdminServices"));
const AdminPortfolio = lazy(() => import("./pages/admin/AdminPortfolio"));
const AdminInvoices = lazy(() => import("./pages/admin/AdminInvoices"));
const AdminClients = lazy(() => import("./pages/admin/AdminClients"));
const AdminProcurement = lazy(() => import("./pages/admin/AdminProcurement"));
const AdminAccounting = lazy(() => import("./pages/admin/AdminAccounting"));
const AdminHR = lazy(() => import("./pages/admin/AdminHR"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminRewards = lazy(() => import("./pages/admin/AdminRewards"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminBlog = lazy(() => import("./pages/admin/AdminBlog"));
const AdminLeads = lazy(() => import("./pages/admin/AdminLeads"));
const AdminLeadDetail = lazy(() => import("./pages/admin/AdminLeadDetail"));
const AdminOperations = lazy(() => import("./pages/admin/AdminOperations"));
const AdminCrmTasks = lazy(() => import("./pages/admin/AdminCrmTasks"));
const AdminCommercial = lazy(() => import("./pages/admin/AdminCommercial"));
const AdminFeedback = lazy(() => import("./pages/admin/AdminFeedback"));

const queryClient = new QueryClient();

const ERP_ADMIN_ORIGIN = "https://admin.conceptcleaningservices.co.ke";
const legacyAdminRoutes: Array<[string, string]> = [
  ["/admin/login", "/login"],
  ["/admin/blog", "/admin/website/blog"],
  ["/admin/products", "/admin/website/shop-products"],
  ["/admin/orders", "/admin/website/shop-orders"],
  ["/admin/invoices", "/admin/erp/invoices"],
  ["/admin/operations", "/admin/operations"],
  ["/admin/bookings", "/admin/bookings"],
  ["/admin/services", "/admin/services"],
  ["/admin/clients", "/admin/clients"],
  ["/admin/leads", "/admin/leads"],
  ["/admin/commercial", "/admin/contracts"],
  ["/admin/feedback", "/admin/feedback"],
  ["/admin/accounting", "/admin/accounting/overview"],
  ["/admin/hr", "/admin/hr"],
  ["/admin/settings", "/admin/settings"],
  ["/admin/portfolio", "/admin/website/portfolio"],
  ["/admin/procurement", "/admin/procurement"],
  ["/admin/rewards", "/admin/customer-rewards"],
  ["/admin/crm-tasks", "/admin/crm-tasks"],
  ["/admin", "/admin"],
];

function LegacyAdminRedirect() {
  const { pathname, search } = useLocation();
  const target = legacyAdminRoutes.find(([from]) =>
    pathname === from || (from !== "/admin" && pathname.startsWith(from + "/"))
  );
  const destination = target
    ? target[1] + (pathname.length > target[0].length ? pathname.slice(target[0].length) : "") + search
    : "/admin/website/content";

  useEffect(() => {
    window.location.replace(`${ERP_ADMIN_ORIGIN}${destination}`);
  }, [destination]);

  if (!target) return <AdminLayout />;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-center text-muted-foreground">
      Opening the Concept management workspace…
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Reset the document scroll position whenever navigation changes pages.
    // This prevents a page from opening at the previous page's scroll offset.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
        <CurrencyProvider>
        <CartProvider>
        <BrowserRouter>
          <ScrollToTop />
          <WebsiteAnalytics />
          <AnalyticsConsentBanner />
          <Suspense fallback={<div className="min-h-[40vh] flex items-center justify-center text-sm text-muted-foreground">Loading page…</div>}>
          <Routes>
            {/* Public */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Index />} />
              <Route path="/about" element={<About />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/category/:slug" element={<CategoryDetail />} />
              <Route path="/services/:slug" element={<ServiceDetail />} />
              <Route path="/packages" element={<Packages />} />
              <Route path="/build-package" element={<BuildPackage />} />
              <Route path="/offers" element={<Offers />} />
              <Route path="/packages/:id" element={<PackageDetail />} />
              <Route path="/pricing" element={<Navigate to="/packages" replace />} />
              <Route path="/portfolio" element={<Portfolio />} />
              <Route path="/booking" element={<Booking />} />
              <Route path="/quote" element={<QuoteRequest />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/commercial" element={<Commercial />} />
              <Route path="/property-care" element={<PropertyCare />} />
              <Route path="/careers" element={<Careers />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
            </Route>

            <Route path="/sign" element={<ClientSignature />} />
            <Route path="/auth" element={<Auth />} />

            {/* Customer Portal */}
            <Route path="/portal" element={<PortalLayout />}>
              <Route index element={<PortalDashboard />} />
              <Route path="bookings" element={<PortalBookings />} />
              <Route path="documents" element={<PortalDocuments />} />
              <Route path="rewards" element={<PortalRewards />} />
              <Route path="refer" element={<PortalRefer />} />
              <Route path="profile" element={<PortalProfile />} />
              <Route path="properties" element={<PortalProperties />} />
              <Route path="assets" element={<PortalAssets />} />
            </Route>

            {/* Admin */}
            <Route path="/admin/login" element={<LegacyAdminRedirect />} />
            <Route path="/admin" element={<LegacyAdminRedirect />}>
              <Route index element={<Dashboard />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="operations" element={<AdminOperations />} />
              <Route path="services" element={<AdminServices />} />
              <Route path="portfolio" element={<AdminPortfolio />} />
              <Route path="invoices" element={<AdminInvoices />} />
              <Route path="clients" element={<AdminClients />} />
              <Route path="leads" element={<AdminLeads />} />
              <Route path="leads/:id" element={<AdminLeadDetail />} />
              <Route path="crm-tasks" element={<AdminCrmTasks />} />
              <Route path="commercial" element={<AdminCommercial />} />
              <Route path="feedback" element={<AdminFeedback />} />
              <Route path="procurement" element={<AdminProcurement />} />
              <Route path="accounting" element={<AdminAccounting />} />
              <Route path="hr" element={<AdminHR />} />
              <Route path="rewards" element={<AdminRewards />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="blog" element={<AdminBlog />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </BrowserRouter>
        </CartProvider>
        </CurrencyProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
