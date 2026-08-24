/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { analytics } from "../lib/analytics";
import { supabase } from "../lib/supabase";
import Footer from "./Footer";

export default function EarlyAccess() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<'owner' | 'vet' | 'breeder' | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [honeypot, setHoneypot] = useState(""); // Honeypot field for bot protection
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const [userReferralCode, setUserReferralCode] = useState<string>("");
  const [referredBy, setReferredBy] = useState<string | null>(null);

  // Common disposable email domains to block fake addresses
  const DISPOSABLE_DOMAINS = [
    'mailinator.com', 'tempmail.com', 'guerrillamail.com', '10minutemail.com', 
    'trashmail.com', 'yopmail.com', 'sharklasers.com', 'teleworm.us',
    'armyspy.com', 'dayrep.com', 'einrot.com', 'fleckens.hu', 'rhyta.com'
  ];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      setReferredBy(ref);
    }
  }, []);

  const isEmailValid = (email: string) => {
    const basicRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!basicRegex) return false;

    const domain = email.split('@')[1]?.toLowerCase();
    return !DISPOSABLE_DOMAINS.includes(domain);
  };

  const isPhoneValid = (num: string) => {
    // Extract only digits and check if there are exactly 10
    const digits = num.replace(/\D/g, '');
    return digits.length === 10;
  };

  const isFormValid = name.trim().length > 0 && 
                      isEmailValid(email) && 
                      role !== null && 
                      isPhoneValid(phone) && 
                      city.trim().length > 0;

  const generateReferralCode = (userName: string) => {
    const cleanName = userName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
    const randomStr = Math.random().toString(36).substring(2, 6);
    return `${cleanName}-${randomStr}`;
  };

  const handleSubmit = async () => {
    if (!isFormValid) return;

    // Check honeypot (bots will fill this hidden field)
    if (honeypot.length > 0) {
      console.warn("Bot submission detected.");
      setIsLoading(true);
      setTimeout(() => setIsLoading(false), 2000); // Simulate processing
      return;
    }

    setIsLoading(true);
    setError(null);

    const myReferralCode = generateReferralCode(name);
    setUserReferralCode(myReferralCode);

    try {
      // 0. Check if email already exists
      const { data: existingUser, error: checkError } = await supabase
        .from('early_access')
        .select('email')
        .eq('email', email)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingUser) {
        setError('This email ID is already registered. Please contact support at thesruvo@gmail.com if you need assistance.');
        setIsLoading(false);
        return;
      }

      // 1. Insert the new user
      const { data: newUser, error: insertError } = await supabase
        .from('early_access')
        .insert([
          { 
            full_name: name, 
            email: email, 
            phone: phone,
            city: city,
            role: role,
            referral_code: myReferralCode,
            referred_by: referredBy,
            created_at: new Date().toISOString()
          }
        ])
        .select()
        .single();

      if (insertError) throw insertError;

      // Track Signup in Analytics
      analytics.trackSignup(email);

      // 2. Calculate Queue Position
      // Count how many people signed up before this user
      const { count: signupOrder, error: countError } = await supabase
        .from('early_access')
        .select('*', { count: 'exact', head: true })
        .lt('created_at', newUser.created_at);

      if (countError) throw countError;

      // Count how many people this user has referred (should be 0 for new user, but good for logic)
      const { count: referralCount, error: refCountError } = await supabase
        .from('early_access')
        .select('*', { count: 'exact', head: true })
        .eq('referred_by', myReferralCode);

      if (refCountError) throw refCountError;

      const basePosition = 49 + (signupOrder || 0);
      const finalPosition = Math.max(1, basePosition - ((referralCount || 0) * 49));
      
      setQueuePosition(finalPosition);

      // 3. Send Confirmation Email via Server-side
      try {
        const response = await fetch("/api/send-welcome-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, name })
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.warn('Welcome Email API warning:', errorData.details || errorData.error);
        } else {
          const result = await response.json();
          console.log('Welcome Email API success:', result);
        }
      } catch (emailErr: any) {
        console.error('Welcome Email API critical error:', emailErr.message);
      }

      setStep(2); // Success state
    } catch (err: any) {
      console.error('Error submitting to Supabase:', err);
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const link = `${window.location.origin}${window.location.pathname}?ref=${userReferralCode}`;
    
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(link);
      } else {
        // Fallback for non-secure contexts or iframes
        const textArea = document.createElement("textarea");
        textArea.value = link;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
          document.execCommand('copy');
        } catch (err) {
          console.error('Fallback copy failed', err);
        }
        document.body.removeChild(textArea);
      }
      
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, scale: 0.92, y: 30 },
    visible: { 
      opacity: 1, 
      scale: 1,
      y: 0,
      transition: {
        type: "spring",
        damping: 22,
        stiffness: 110,
        staggerChildren: 0.1,
        delayChildren: 0.15
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { type: "spring", damping: 18, stiffness: 120 }
    }
  };

  return (
    <div className="font-body text-on-surface min-h-screen relative overflow-x-hidden bg-surface">
      {/* Back Button */}
      <button 
        onClick={() => navigate('/')}
        className="fixed top-6 left-6 md:top-10 md:left-10 p-3 rounded-full hover:bg-white/50 transition-all duration-300 group z-50 flex items-center justify-center shadow-sm hover:shadow-md border border-white/20"
        title="Go Back"
      >
        <span className="material-symbols-outlined text-2xl text-on-surface-variant group-hover:text-primary transition-colors">arrow_back</span>
      </button>

      {/* Background Decoration */}
      <div className="fixed top-[-10%] right-[-5%] w-[40vw] h-[40vw] bg-primary/5 blur-[120px] rounded-full pointer-events-none z-[-1]"></div>
      <div className="fixed bottom-[-10%] left-[-5%] w-[30vw] h-[30vw] bg-tertiary-container/10 blur-[100px] rounded-full pointer-events-none z-[-1]"></div>

      {/* Main Funnel Container */}
      <main className="w-full pt-20 relative z-10">
        <div className="max-w-2xl mx-auto px-4">
          {/* Branding Anchor (Top Center) */}
          <div className="flex flex-col items-center mb-12 cursor-pointer" onClick={() => navigate('/')}>
            <div className="flex items-center gap-1.5 mb-2">
              <div className="relative h-[49px] flex items-center">
                <img 
                  src="https://lh3.googleusercontent.com/d/1n2SgWctS5RgMjR2Uouvq-KpsqW5_ASxx" 
                  alt="Sruvo Logo" 
                  className="h-full w-auto object-contain"
                  referrerPolicy="no-referrer"
                  loading="eager"
                />
              </div>
              <span className="text-3xl font-headline font-extrabold tracking-tight bg-gradient-to-r from-[#FF6A88] to-[#A76DFF] bg-clip-text text-transparent">
                Sruvo
              </span>
            </div>
            <p className="text-on-surface-variant text-sm font-label tracking-wide uppercase">Everything Your Pet Needs, Connected</p>
          </div>

        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* Progress Tracking */}
            <div className="mb-10 px-4">
              <div className="flex justify-between items-end mb-3">
                <span className="text-primary font-headline font-bold text-sm tracking-tight">Step 1 of 1</span>
                <span className="text-on-surface-variant font-label text-xs">Identity Profile</span>
              </div>
              <div className="h-1.5 w-full bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full w-full bg-gradient-to-r from-[#FF6A88] to-[#A76DFF] transition-all duration-500 ease-out"></div>
              </div>
            </div>

            {/* Conversion Card */}
            <section className="glass-card rounded-[2rem] p-8 md:p-12 shadow-[0_8px_48px_rgba(167,109,255,0.08)] border border-white/40">
              <div className="space-y-10">
                <div className="text-center md:text-left">
                  <h1 className="text-3xl md:text-4xl font-headline font-bold text-on-surface tracking-tight mb-3">
                    Tell us, who are you?
                  </h1>
                  <p className="text-on-surface-variant leading-relaxed">
                    We tailor the Sruvo experience to your specific role in the pet care ecosystem.
                  </p>
                </div>

                {/* Role Selection Grid */}
                <div className="grid grid-cols-3 gap-2 md:gap-4">
                  <button 
                    onClick={() => setRole('owner')}
                    className={`group relative flex flex-col items-center p-3 md:p-6 rounded-2xl transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-primary/5 text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${role === 'owner' ? 'bg-white shadow-xl ring-2 ring-primary/20' : 'bg-surface-container-low hover:bg-surface-container-lowest'}`}
                  >
                    <div className="w-10 h-10 md:w-16 md:h-16 rounded-full bg-primary/10 flex items-center justify-center mb-2 md:mb-4 group-hover:scale-110 transition-transform">
                      <span className="material-symbols-outlined text-xl md:text-3xl text-primary">pets</span>
                    </div>
                    <span className="font-headline font-semibold text-on-surface text-[10px] md:text-base leading-tight">Pet Owner</span>
                    <span className="text-[8px] md:text-xs text-on-surface-variant mt-1">Manage, care, and shop everything your pet needs</span>
                  </button>

                  <button 
                    onClick={() => setRole('vet')}
                    className={`group relative flex flex-col items-center p-3 md:p-6 rounded-2xl transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-primary/5 text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${role === 'vet' ? 'bg-white shadow-xl ring-2 ring-primary/20' : 'bg-surface-container-low hover:bg-surface-container-lowest'}`}
                  >
                    <div className="w-10 h-10 md:w-16 md:h-16 rounded-full bg-tertiary-container/20 flex items-center justify-center mb-2 md:mb-4 group-hover:scale-110 transition-transform">
                      <span className="material-symbols-outlined text-xl md:text-3xl text-tertiary">medical_services</span>
                    </div>
                    <span className="font-headline font-semibold text-on-surface text-[10px] md:text-base leading-tight">Vet</span>
                    <span className="text-[8px] md:text-xs text-on-surface-variant mt-1">Connect with pet owners, manage consultations and grow your practice</span>
                  </button>

                  <button 
                    onClick={() => setRole('breeder')}
                    className={`group relative flex flex-col items-center p-3 md:p-6 rounded-2xl transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-primary/5 text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${role === 'breeder' ? 'bg-white shadow-xl ring-2 ring-primary/20' : 'bg-surface-container-low hover:bg-surface-container-lowest'}`}
                  >
                    <div className="w-10 h-10 md:w-16 md:h-16 rounded-full bg-secondary-container/20 flex items-center justify-center mb-2 md:mb-4 group-hover:scale-110 transition-transform">
                      <span className="material-symbols-outlined text-xl md:text-3xl text-secondary">home_health</span>
                    </div>
                    <span className="font-headline font-semibold text-on-surface text-[10px] md:text-base leading-tight">Breeder</span>
                    <span className="text-[8px] md:text-xs text-on-surface-variant mt-1">Connect with genuine pet parents, and showcase your pets</span>
                  </button>
                </div>

                {/* Input Field */}
                <div className="space-y-6 pt-4">
                  <div className="relative">
                    <label className="block text-xs font-bold text-primary uppercase tracking-widest mb-2 px-1">Full Name</label>
                    <input 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-surface-container-low border-none rounded-xl px-5 py-4 text-on-surface placeholder:text-outline-variant focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-lg" 
                      placeholder="e.g. Jas Pabla" 
                      type="text"
                      required
                    />
                  </div>

                  {/* Honeypot field (hidden from humans, caught bots) */}
                  <div className="hidden" aria-hidden="true">
                    <input 
                      type="text" 
                      tabIndex={-1} 
                      autoComplete="off" 
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)} 
                    />
                  </div>

                  <div className="relative">
                    <label className="block text-xs font-bold text-primary uppercase tracking-widest mb-2 px-1">Email</label>
                    <input 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-surface-container-low border-none rounded-xl px-5 py-4 text-on-surface placeholder:text-outline-variant focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-lg" 
                      placeholder="rijas@sruvo.com" 
                      type="email"
                      required
                    />
                  </div>
                  <div className="relative">
                    <label className="block text-xs font-bold text-primary uppercase tracking-widest mb-2 px-1">Phone Number</label>
                    <input 
                      value={phone}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setPhone(val);
                      }}
                      className="w-full bg-surface-container-low border-none rounded-xl px-5 py-4 text-on-surface placeholder:text-outline-variant focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-lg" 
                      placeholder="e.g. 9876543210" 
                      type="tel"
                      maxLength={10}
                      required
                    />
                  </div>
                  <div className="relative">
                    <label className="block text-xs font-bold text-primary uppercase tracking-widest mb-2 px-1">City</label>
                    <input 
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-surface-container-low border-none rounded-xl px-5 py-4 text-on-surface placeholder:text-outline-variant focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-lg" 
                      placeholder="e.g. Gurgaon" 
                      type="text"
                      required
                    />
                  </div>

                  {error && (
                    <p className="text-red-500 text-sm font-medium text-center max-w-[340px] md:max-w-md mx-auto leading-relaxed text-pretty">
                      {error}
                    </p>
                  )}

                  <motion.button 
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSubmit}
                    disabled={!isFormValid || isLoading}
                    className="w-full bg-gradient-to-r from-[#FF6A88] to-[#A76DFF] text-on-primary font-headline font-bold py-5 rounded-xl shadow-xl shadow-primary/40 hover:scale-[1.02] transition-all duration-300 flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:opacity-70"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span>Submitting...</span>
                      </div>
                    ) : (
                      "Submit"
                    )}
                  </motion.button>
                </div>
              </div>
            </section>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="text-center space-y-8 py-4"
          >
            <section className="glass-card rounded-[2.5rem] p-8 md:p-14 shadow-[0_32px_64px_rgba(167,109,255,0.12)] border border-white/45 relative overflow-hidden">
              {/* Abstract decorative top ambient glow */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-gradient-to-b from-[#A76DFF]/15 to-transparent blur-3xl pointer-events-none" />

              {/* Animated Glowing Tick Circle */}
              <motion.div 
                variants={itemVariants}
                className="relative w-28 h-28 mx-auto mb-8 flex items-center justify-center"
              >
                {/* Outer pulsing glow */}
                <motion.div 
                  animate={{ scale: [1, 1.18, 1], opacity: [0.5, 0.8, 0.5] }}
                  transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
                  className="absolute inset-0 bg-gradient-to-tr from-[#FF6A88] to-[#A76DFF] rounded-full blur-2xl"
                />
                <motion.div 
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut", delay: 0.2 }}
                  className="absolute inset-0 border-2 border-[#A76DFF]/30 rounded-full"
                />
                
                {/* Main animated gradient circle */}
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.1 }}
                  className="relative w-22 h-22 bg-gradient-to-tr from-[#FF6A88] to-[#A76DFF] rounded-full flex items-center justify-center shadow-[0_12px_32px_rgba(167,109,255,0.35)]"
                >
                  <motion.svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    strokeWidth={3} 
                    stroke="currentColor" 
                    className="w-11 h-11 text-white"
                  >
                    <motion.path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ delay: 0.4, duration: 0.6, ease: "easeOut" }}
                      d="M5 13l4 4L19 7" 
                    />
                  </motion.svg>
                </motion.div>
              </motion.div>

              {/* Success Messages */}
              <motion.div variants={itemVariants} className="space-y-3.5 mb-10">
                <h2 className="text-4xl md:text-5xl font-headline font-extrabold text-on-surface tracking-tight bg-gradient-to-r from-[#FF6A88] via-[#8F6FFF] to-[#A76DFF] bg-clip-text text-transparent flex items-center justify-center gap-2">
                  <span>You're in!</span>
                  <span className="inline-block w-10 h-10 md:w-12 md:h-12 flex-shrink-0 rotate-[40deg] transform">
                    <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <linearGradient id="rocketBody" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#FFFFFF" />
                          <stop offset="100%" stopColor="#E2E8F0" />
                        </linearGradient>
                        <linearGradient id="rocketNose" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#FF6A88" />
                          <stop offset="100%" stopColor="#FF4B72" />
                        </linearGradient>
                        <linearGradient id="rocketFins" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#A76DFF" />
                          <stop offset="100%" stopColor="#7A3DFF" />
                        </linearGradient>
                        <linearGradient id="rocketFlame" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#FFA036" />
                          <stop offset="50%" stopColor="#FF4B2B" />
                          <stop offset="100%" stopColor="#FF4B2B" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      
                      {/* Detailed thrust flames */}
                      <path d="M28 44C28 44 32 58 32 62C32 58 36 44 36 44" stroke="url(#rocketFlame)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M30 44C30 44 32 52 32 55C32 52 34 44 34 44" stroke="#FFF7C2" strokeWidth="2" strokeLinecap="round" />

                      {/* Left Fin */}
                      <path d="M20 36C20 36 14 38 12 44C12 44 18 44 24 40" fill="url(#rocketFins)" />
                      
                      {/* Right Fin */}
                      <path d="M44 36C44 36 50 38 52 44C52 44 46 44 40 40" fill="url(#rocketFins)" />

                      {/* Rocket Body */}
                      <path d="M32 6C38 16 40 24 40 38C40 41 38 44 32 44C26 44 24 41 24 38C24 24 26 16 32 6Z" fill="url(#rocketBody)" stroke="#CBD5E1" strokeWidth="1" />
                      
                      {/* Nose Cone */}
                      <path d="M32 6C35.5 11.5 37.5 16 38.2 20H25.8C26.5 16 28.5 11.5 32 6Z" fill="url(#rocketNose)" />
                      
                      {/* Glass Window */}
                      <circle cx="32" cy="28" r="4.5" fill="#38BDF8" stroke="#E2E8F0" strokeWidth="1.5" />
                      <path d="M29.5 28C29.5 26.6 30.6 25.5 32 25.5" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
                      
                      {/* Bottom Rim */}
                      <path d="M25 41H39" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </span>
                </h2>
                <p className="text-on-surface-variant max-w-md mx-auto text-base md:text-lg leading-relaxed">
                  Welcome to the future of ethical pet care. We've reserved your spot in line.
                </p>
              </motion.div>

              {/* Status & Position Cards */}
              <motion.div 
                variants={itemVariants}
                className="grid grid-cols-2 gap-4 md:gap-6 mb-10"
              >
                <div className="bg-surface-container-low/80 backdrop-blur-sm p-5 md:p-6 rounded-3xl text-center border border-[#A76DFF]/10 hover:border-[#A76DFF]/25 transition-all shadow-sm group">
                  <span className="block text-[10px] md:text-xs font-bold font-headline text-on-surface-variant uppercase tracking-widest mb-1.5 transition-colors group-hover:text-primary">
                    Queue Position
                  </span>
                  <span className="text-2xl md:text-4xl font-headline font-black bg-gradient-to-r from-[#FF6A88] to-[#A76DFF] bg-clip-text text-transparent">
                    #{queuePosition?.toLocaleString() || '49'}
                  </span>
                </div>
                <div className="bg-surface-container-low/80 backdrop-blur-sm p-5 md:p-6 rounded-3xl text-center border border-[#FF6A88]/10 hover:border-[#FF6A88]/25 transition-all shadow-sm group">
                  <span className="block text-[10px] md:text-xs font-bold font-headline text-on-surface-variant uppercase tracking-widest mb-1.5 transition-colors group-hover:text-tertiary">
                    Status
                  </span>
                  <span className="text-2xl md:text-4xl font-headline font-black text-primary flex items-center justify-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse inline-block"></span>
                    Verified
                  </span>
                </div>
              </motion.div>

              {/* Referral Section */}
              <motion.div 
                variants={itemVariants}
                className="bg-gradient-to-tr from-[#FF6A88]/5 via-transparent to-[#A76DFF]/5 p-4 md:p-8 rounded-3xl border border-white/30 relative overflow-hidden outline-none"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#A76DFF]/10 to-transparent rounded-full blur-xl pointer-events-none" />
                
                <label className="block text-xs font-black text-primary uppercase tracking-widest mb-2 md:mb-3.5">Your Referral Link</label>
                <div className="flex items-center gap-1.5 sm:gap-2 bg-white/95 backdrop-blur-md rounded-xl sm:rounded-2xl p-1 sm:p-2 border border-white/45 max-w-lg mx-auto shadow-inner outline-none focus-within:outline-none focus-within:ring-0">
                  <span className="text-[10px] sm:text-xs md:text-sm text-on-surface truncate font-mono flex-1 text-left px-2 sm:px-3 select-all outline-none focus:outline-none">
                    {window.location.origin}{window.location.pathname}?ref={userReferralCode}
                  </span>
                  <button 
                    onClick={handleCopy}
                    className={`${copied ? 'bg-green-600 text-white' : 'bg-gradient-to-r from-[#FF6A88] to-[#A76DFF] text-white hover:opacity-95'} px-3 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 sm:gap-2 shadow-md active:scale-95 outline-none focus:outline-none focus:ring-0`}
                  >
                    {copied ? (
                      <>
                        <span className="material-symbols-outlined text-[11px] outline-none">done</span>
                        Copied
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[11px] outline-none">content_copy</span>
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[9px] sm:text-[10px] md:text-xs text-on-surface-variant mt-3 sm:mt-4 font-medium leading-relaxed">
                  Refer friends to skip <span className="text-[#FF6A88] font-bold">49 spots</span> in the queue for each sign-up!
                </p>
              </motion.div>
            </section>
          </motion.div>
        )}

        {/* Dynamic Content Preview (Visual Interest) */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6 opacity-60 hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-4 bg-white/40 p-4 rounded-2xl">
            <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
              <img 
                alt="Happy dogs playing" 
                className="w-full h-full object-cover" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCuc2yamWnjC7u7Wq58fHUZNSW4LpTgdHf98A-tcO7K43rPnGV_uhVn_2nKjtIDVDO7HfkU-ZHYPizu4GZiDKJIx9B323ZOUEB_SZPEV06VzkVlhKIv9kA8REu7zwg1WoiM5PJ5nifZPJoA-T9nPN_ISkpGpA-qZh8DCgwNetJrVao6Lzbk663R-mirylVf3SV_Lc7p2KfwcbOa-oZwi8vOq3YXbCavFDSEdYF4vOAedaAov1XEmBsdXHTpSlvKBALy6vnHXg85F64"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <span className="block text-sm font-bold text-on-surface">Community First</span>
              <p className="text-xs text-on-surface-variant">Connecting pet parents across a growing community.</p>
            </div>
          </div>
          <div className="flex items-center gap-4 bg-white/40 p-4 rounded-2xl">
            <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
              <img 
                alt="Veterinary tool" 
                className="w-full h-full object-cover" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBYGGbTSAnmFxEY9InlPr0xZKe7S2RNQ-snhUX1d7hKa6RTPQH8_vnpCXfCVa1OkniX6FbTecLKLeUyDZBmkPAp4HzDc0uUlkp2bPAAaOM_Bo_-tCNksXOxVTn5kgUfkQHPRZrWZN2qIYKjn8Wt10gVX75B7beE0xYMXeJvaO_SAzvwIfL9LorcQj6eqFd2JkSo4_ebHxggP0pr9VjTQKiry7GjBDZz8KQTKbRTQQnnD5CTD_Y3_1-nkQ95m_686diXARnvNTaBbdo"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <span className="block text-sm font-bold text-on-surface">Vet Verified</span>
              <p className="text-xs text-on-surface-variant">Clinical standards integrated into every step.</p>
            </div>
          </div>
        </div>
      </div>
    </main>
    <Footer />
  </div>
);
}
