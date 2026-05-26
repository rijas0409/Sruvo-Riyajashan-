/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { useState, useEffect, lazy, Suspense } from "react";

// Lazy load pages and non-essential components
const Home = lazy(() => import("./pages/Home"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const PressKit = lazy(() => import("./pages/PressKit"));
const HowItWorks = lazy(() => import("./components/HowItWorks"));
const Features = lazy(() => import("./components/Features"));
const ForVets = lazy(() => import("./components/ForVets"));
const EarlyAccess = lazy(() => import("./components/EarlyAccess"));
const Contact = lazy(() => import("./components/Contact"));
const PrivacyPolicy = lazy(() => import("./components/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./components/TermsOfService"));
const BecomePartner = lazy(() => import("./components/BecomePartner"));
const NotFound = lazy(() => import("./pages/NotFound"));

import Navbar from "./components/Navbar";
import BottomLayout from "./components/BottomLayout";
import AnnouncementBanner from "./components/AnnouncementBanner";
import { analytics } from "./lib/analytics";

function SecurityManager({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Disable F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U, Ctrl+S
      if (
        e.keyCode === 123 || // F12
        (e.ctrlKey && e.shiftKey && (e.keyCode === 73 || e.keyCode === 74 || e.keyCode === 67)) || // Ctrl+Shift+I/J/C
        (e.ctrlKey && (e.keyCode === 85 || e.keyCode === 83)) // Ctrl+U or Ctrl+S
      ) {
        e.preventDefault();
        return false;
      }
    };

    const handleDragStart = (e: DragEvent) => {
      if (e.target instanceof HTMLImageElement) {
        e.preventDefault();
        return false;
      }
    };

    window.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("dragstart", handleDragStart);

    return () => {
      window.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("dragstart", handleDragStart);
    };
  }, []);

  return <>{children}</>;
}

function PageLoader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-white/50 backdrop-blur-sm z-50">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    // Track Page View
    analytics.trackPageView(pathname);
  }, [pathname]);
  return null;
}

function AppContent() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const isEarlyAccess = location.pathname === '/early-access';
  const isAdminPage = location.pathname === '/admin';
  
  // Check if current route is valid
  const validRoutes = ['/', '/how-it-works', '/features', '/for-vets', '/early-access', '/contact', '/privacy-policy', '/terms-of-service', '/become-partner', '/press-kit', '/admin'];
  const isNotFound = !validRoutes.includes(location.pathname);

  return (
    <div className="relative min-h-screen">
      <AnnouncementBanner />
      {/* Global Background Decorations */}
      {!isAdminPage && !isNotFound && (
        <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-[10%] left-[-5%] w-[500px] h-[500px] bg-tertiary/5 rounded-full blur-[100px]"></div>
        </div>
      )}

      {/* Global Grain Overlay */}
      {!isAdminPage && !isNotFound && <div className="fixed inset-0 grain-overlay z-0 pointer-events-none"></div>}

      <ScrollToTop />
      {!isEarlyAccess && !isAdminPage && !isNotFound && (
        <Navbar 
          isMenuOpen={isMenuOpen}
          setIsMenuOpen={setIsMenuOpen}
        />
      )}
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/features" element={<Features />} />
          <Route path="/for-vets" element={<ForVets />} />
          <Route path="/early-access" element={<EarlyAccess />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/become-partner" element={<BecomePartner />} />
          <Route path="/press-kit" element={<PressKit />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {!isEarlyAccess && !isAdminPage && !isNotFound && <BottomLayout />}
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <SecurityManager>
        <AppContent />
      </SecurityManager>
    </Router>
  );
}
