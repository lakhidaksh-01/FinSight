import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import MobileSidebar from "./MobileSidebar";
import ChatWidget from "../chat/ChatWidget";
import { motion } from "motion/react";

/*
 * AppLayout
 * ---------
 * Main layout used by all authenticated FinSight pages.
 *
 * Structure: Sidebar + Topbar + Page Content with a premium page mount
 * animation.
 */
function AppLayout() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  const openMobileSidebar = () => setIsMobileSidebarOpen(true);
  const closeMobileSidebar = () => setIsMobileSidebarOpen(false);

  return (
    <div className="relative min-h-screen bg-[var(--canvas)] text-[var(--text-primary)]">
      {/* Ambient background glow (theme-aware via CSS variables) */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-[12%] -top-[14%] h-[42%] w-[42%] rounded-full bg-[var(--accent-glass)] blur-[120px]" />
        <div className="absolute -bottom-[14%] -right-[10%] h-[38%] w-[38%] rounded-full bg-[var(--secondary-soft)] opacity-60 blur-[130px]" />
      </div>

      <Sidebar />

      <MobileSidebar isOpen={isMobileSidebarOpen} onClose={closeMobileSidebar} />

      <div className="flex min-h-screen flex-col lg:ml-64">
        <Topbar onMenuClick={openMobileSidebar} />

        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 px-4 pb-12 pt-6 sm:px-6 lg:px-8"
        >
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        </motion.main>

        <ChatWidget />
      </div>
    </div>
  );
}

export default AppLayout;
