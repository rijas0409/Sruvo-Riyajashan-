/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from "motion/react";
import { Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

interface NavbarProps {
  isMenuOpen?: boolean;
  setIsMenuOpen?: (open: boolean) => void;
}

export default function Navbar({ isMenuOpen: propIsMenuOpen, setIsMenuOpen: propSetIsMenuOpen }: NavbarProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isControlled = propIsMenuOpen !== undefined && propSetIsMenuOpen !== undefined;
  const menuOpen = isControlled ? propIsMenuOpen : internalIsOpen;
  
  const setMenuOpen = (open: boolean) => {
    if (isControlled && propSetIsMenuOpen) {
      propSetIsMenuOpen(open);
    } else {
      setInternalIsOpen(open);
    }
  };

  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menuOpen) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'How It Works', path: '/how-it-works' },
    { name: 'Features', path: '/features' },
    { name: 'For Vets', path: '/for-vets' },
  ] as const;

  return (
    <>
      {/* Floating Header Bar */}
      <header className="sticky top-3 sm:top-4 z-50 w-full px-3 sm:px-6 pointer-events-none">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6 py-2.5 sm:py-3 bg-white/85 backdrop-blur-xl border border-white/80 rounded-full shadow-[0_10px_35px_rgba(116,54,201,0.08)] pointer-events-auto transition-all duration-300">
          
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3.5 group">
            <div className="relative h-[19px] w-[38px] sm:h-[25px] sm:w-[49px] flex items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-105">
              <img 
                src="https://lh3.googleusercontent.com/d/1n2SgWctS5RgMjR2Uouvq-KpsqW5_ASxx" 
                alt="Sruvo Logo" 
                className="h-[52px] w-[52px] sm:h-[67px] sm:w-[67px] max-w-none shrink-0 object-contain"
                referrerPolicy="no-referrer"
                loading="eager"
              />
            </div>
            <span className="text-[23px] sm:text-[30px] leading-none font-bold bg-gradient-to-r from-[#FF6A88] to-[#A76DFF] bg-clip-text text-transparent font-headline tracking-[-0.01em] translate-y-[-0.5px]">
              Sruvo
            </span>
          </Link>
          
          {/* Desktop Nav Items */}
          <nav className="hidden md:flex items-center gap-1.5 lg:gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => 
                  `px-4 py-2 rounded-full font-headline font-semibold text-sm transition-all duration-200 ${
                    isActive 
                      ? 'text-primary bg-primary/10 shadow-xs' 
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low/60'
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Link 
              to="/early-access"
              className="primary-gradient text-white px-5 py-2 rounded-full font-headline font-bold text-sm hover:scale-105 hover:shadow-lg hover:shadow-primary/30 transition-all duration-300 shadow-md shadow-primary/20"
            >
              Early Access
            </Link>
          </div>

          {/* Mobile Right Controls: Early Access + Hamburger Button */}
          <div className="flex md:hidden items-center gap-2">
            <Link 
              to="/early-access"
              className="primary-gradient text-white px-3.5 py-1.5 rounded-full font-headline font-bold text-xs shadow-sm shadow-primary/20 active:scale-95 transition-transform"
            >
              Early Access
            </Link>
            
            <button 
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="w-9 h-9 rounded-full bg-surface-container-low/80 hover:bg-surface-container text-on-surface flex items-center justify-center transition-all duration-200 active:scale-95 border border-outline-variant/15"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={20} className="text-on-surface" /> : <Menu size={20} className="text-on-surface" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <>
            {/* Backdrop Overlay (does not push content) */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 bg-black/35 backdrop-blur-xs z-40 md:hidden"
            />

            {/* Floating Menu Drawer Card */}
            <motion.div 
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -15, scale: 0.95 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-20 inset-x-4 max-w-md mx-auto bg-white/95 backdrop-blur-2xl border border-white/90 shadow-[0_25px_60px_rgba(116,54,201,0.18)] rounded-3xl p-5 z-50 md:hidden flex flex-col gap-2"
            >
              <div className="flex flex-col gap-1">
                {navItems.map((item) => (
                  <NavLink 
                    key={item.path} 
                    to={item.path} 
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) => 
                      `flex items-center px-4 py-3 rounded-2xl font-headline font-semibold text-base transition-all ${
                        isActive 
                          ? 'bg-primary/10 text-primary' 
                          : 'text-on-surface hover:bg-surface-container-low/70'
                      }`
                    }
                  >
                    <span>{item.name}</span>
                  </NavLink>
                ))}
              </div>

              <div className="h-px bg-outline-variant/15 my-2" />

              <Link
                to="/early-access"
                onClick={() => setMenuOpen(false)}
                className="primary-gradient text-white text-center py-3.5 px-6 rounded-2xl font-headline font-bold text-base shadow-lg shadow-primary/25 active:scale-[0.98] transition-all flex items-center justify-center"
              >
                Join Early Access
              </Link>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
