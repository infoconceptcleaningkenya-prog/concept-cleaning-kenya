import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import WhatsAppButton from "./WhatsAppButton";

const PublicLayout = () => (
  <div className="min-h-screen flex flex-col">
    <Navbar />
    <main className="flex-1 pt-16 sm:pt-20">
      <Outlet />
    </main>
    <Footer />
    <WhatsAppButton />
  </div>
);

export default PublicLayout;
