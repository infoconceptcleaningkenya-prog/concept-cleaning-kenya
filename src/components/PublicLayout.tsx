import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import WhatsAppButton from "./WhatsAppButton";
import FloatingCart from "./FloatingCart";

const PublicLayout = () => (
  <div className="min-h-dvh flex flex-col bg-background">
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
    <FloatingCart />
    <WhatsAppButton />
  </div>
);

export default PublicLayout;
