import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AnalyticsConsentBanner, WebsiteAnalytics } from "@/components/WebsiteAnalytics";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { CartProvider } from "@/contexts/CartContext";
import { AuthProvider } from "@/hooks/useAuth";
import PublicLayout from "@/components/PublicLayout";
import PortalLayout from "@/components/PortalLayout";
import Index from "./pages/Index";
import About from "./pages/About";
import Services from "./pages/Services";
import ServiceDetail from "./pages/ServiceDetail";
import CategoryDetail from "./pages/CategoryDetail";
import Packages from "./pages/Packages";
import PackageDetail from "./pages/PackageDetail";
import Portfolio from "./pages/Portfolio";
import Booking from "./pages/Booking";
import QuoteRequest from "./pages/QuoteRequest";
import Contact from "./pages/Contact";
import Commercial from "./pages/Commercial";
import PropertyCare from "./pages/PropertyCare";
import Shop from "./pages/Shop";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import Auth from "./pages/Auth";
import PortalDashboard from "./pages/portal/PortalDashboard";
import PortalBookings from "./pages/portal/PortalBookings";
import PortalDocuments from "./pages/portal/PortalDocuments";
import PortalRewards from "./pages/portal/PortalRewards";
import PortalRefer from "./pages/portal/PortalRefer";
import PortalProfile from "./pages/portal/PortalProfile";
import PortalProperties from "./pages/portal/PortalProperties";
import PortalAssets from "./pages/portal/PortalAssets";
import NotFound from "./pages/NotFound";
import ClientSignature from "./pages/ClientSignature";

import AdminLogin from "./pages/admin/AdminLogin";
import AdminLayout from "./pages/admin/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminServices from "./pages/admin/AdminServices";
import AdminPortfolio from "./pages/admin/AdminPortfolio";
import AdminInvoices from "./pages/admin/AdminInvoices";
import AdminClients from "./pages/admin/AdminClients";
import AdminProcurement from "./pages/admin/AdminProcurement";
import AdminAccounting from "./pages/admin/AdminAccounting";
import AdminHR from "./pages/admin/AdminHR";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminRewards from "./pages/admin/AdminRewards";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminBlog from "./pages/admin/AdminBlog";
import AdminLeads from "./pages/admin/AdminLeads";
import AdminLeadDetail from "./pages/admin/AdminLeadDetail";
import AdminOperations from "./pages/admin/AdminOperations";
import AdminCrmTasks from "./pages/admin/AdminCrmTasks";
import AdminCommercial from "./pages/admin/AdminCommercial";
import AdminFeedback from "./pages/admin/AdminFeedback";

const queryClient = new QueryClient();

const ERP_ADMIN_ORIGIN = "https://admin.conceptcleaningservices.co.ke";
const legacyAdminRoutes: Array<[string, string]> = [
  ["/admin/login", "/login"],
  ["/admin/portfolio", "/admin/website/portfolio"],
  ["/admin/blog", "/admin/website/blog"],
  ["/admin/products", "/admin/website/shop-products"],
  ["/admin/orders", "/admin/website/shop-orders"],
  ["/admin/rewards", "/admin/customer-rewards"],
  ["/admin/invoices", "/admin/erp/invoices"],
  ["/admin/operations", "/admin/bookings"],
  ["/admin/bookings", "/admin/bookings"],
  ["/admin/services", "/admin/services"],
  ["/admin/clients", "/admin/clients"],
  ["/admin/leads", "/admin/leads"],
  ["/admin/crm-tasks", "/admin/leads"],
  ["/admin/commercial", "/admin/contracts"],
  ["/admin/feedback", "/admin/feedback"],
  ["/admin/procurement", "/admin/procurement"],
  ["/admin/accounting", "/admin/accounting/overview"],
  ["/admin/hr", "/admin/hr"],
  ["/admin/settings", "/admin/settings"],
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

  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-center text-muted-foreground">
      Opening the Concept management workspace…
    </div>
  );
}

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
        <CartProvider>
        <BrowserRouter>
          <WebsiteAnalytics />
          <AnalyticsConsentBanner />
          <Routes>
            {/* Public */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Index />} />
              <Route path="/about" element={<About />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/category/:slug" element={<CategoryDetail />} />
              <Route path="/services/:slug" element={<ServiceDetail />} />
              <Route path="/packages" element={<Packages />} />
              <Route path="/packages/:id" element={<PackageDetail />} />
              <Route path="/pricing" element={<Navigate to="/packages" replace />} />
              <Route path="/portfolio" element={<Portfolio />} />
              <Route path="/booking" element={<Booking />} />
              <Route path="/quote" element={<QuoteRequest />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/commercial" element={<Commercial />} />
              <Route path="/property-care" element={<PropertyCare />} />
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
        </BrowserRouter>
        </CartProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
