
import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { motion, AnimatePresence } from "motion/react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Lock, Headphones, Mail, Eye, EyeOff, Key } from "lucide-react";

export default function AuthScreen() {
    const navigate = useNavigate();
    const [view, setView] = useState<'signin' | 'signup' | 'forgotPassword' | 'resetPassword'>('signin');
    const [email, setEmail] = useState("");
    const [fullName, setFullName] = useState("");
    const [password, setPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [accessCode, setAccessCode] = useState("");
    const [error, setError] = useState<string | React.ReactNode>("");
    const [message, setMessage] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setMessage("");
        try {
            if (view === 'signup') {
                if (accessCode !== "Jashanriya@94") {
                    setError("Invalid access code.");
                    return;
                }
                const { data, error: signupError } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { full_name: fullName }
                    }
                });
                if (signupError) throw signupError;
                if (data.user && data.session) {
                    setMessage("Registration successful! You are now signed in.");
                } else {
                    setMessage("Registration successful! Please check your email for verification.");
                }
            } else if (view === 'signin') {
                const { error: signinError } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (signinError) throw signinError;
            } else if (view === 'forgotPassword') {
                if (!email) {
                    throw new Error("Please enter your email address.");
                }
                const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/admin?view=resetPassword`,
                });
                if (resetError) throw resetError;
                setMessage("Password reset link sent! Please check your email.");
            } else if (view === 'resetPassword') {
                if (newPassword !== confirmPassword) {
                    setError("Passwords do not match.");
                    return;
                }
                const { error: updateError } = await supabase.auth.updateUser({
                    password: newPassword
                });
                if (updateError) throw updateError;
                setMessage("Password updated successfully! Redirecting to sign in...");
                setTimeout(() => setView('signin'), 2000);
            }
        } catch (err: any) {
            setError(err.message || "An unexpected error occurred");
        }
    };

    // Handle reset password link detection and session recovery
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        // Supabase sends fragments or query params depending on config
        const viewParam = urlParams.get('view');
        if (viewParam === 'resetPassword' || window.location.hash.includes('type=recovery')) {
            setView('resetPassword');
        }

        // Listen for auth state changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN') {
                // If we are in reset mode, we stay here. Otherwise redirect.
                const params = new URLSearchParams(window.location.search);
                if (params.get('view') !== 'resetPassword' && !window.location.hash.includes('type=recovery')) {
                    navigate('/');
                }
            }
            if (event === 'PASSWORD_RECOVERY') {
                setView('resetPassword');
            }
        });

        return () => subscription.unsubscribe();
    }, [navigate]);

    return (
        <div className="min-h-screen bg-[#F8F9FE] flex flex-col items-center justify-center p-6 relative overflow-hidden">
            {/* Background elements */}
            {[...Array(8)].map((_, i) => (
                <div key={i} className={`fluid-ball ball-${i+1}`} />
            ))}
            
            {/* Paw Prints */}
            <div className="paw-container absolute left-[20%] top-[30%] w-16 h-16 opacity-30">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c-1.66 0-3 1.34-3 3 0 2 2 3 3 3s3-1 3-3c0-1.66-1.34-3-3-3zm-4.5-2c-.83 0-1.5-.67-1.5-1.5S6.67 9 7.5 9s1.5.67 1.5 1.5S8.33 12 7.5 12zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm-5.5-3c-.83 0-1.5-.67-1.5-1.5S10.17 6 11 6s1.5.67 1.5 1.5S11.83 9 11 9zm3 0c-.83 0-1.5-.67-1.5-1.5S13.17 6 14 6s1.5.67 1.5 1.5S14.83 9 14 9z"/></svg>
            </div>
            <div className="paw-container absolute right-[20%] top-[40%] w-16 h-16 opacity-30 transform rotate-12">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c-1.66 0-3 1.34-3 3 0 2 2 3 3 3s3-1 3-3c0-1.66-1.34-3-3-3zm-4.5-2c-.83 0-1.5-.67-1.5-1.5S6.67 9 7.5 9s1.5.67 1.5 1.5S8.33 12 7.5 12zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm-5.5-3c-.83 0-1.5-.67-1.5-1.5S10.17 6 11 6s1.5.67 1.5 1.5S11.83 9 11 9zm3 0c-.83 0-1.5-.67-1.5-1.5S13.17 6 14 6s1.5.67 1.5 1.5S14.83 9 14 9z"/></svg>
            </div>

            <style>{`
                .fluid-ball { position: absolute; border-radius: 50%; pointer-events: none; mix-blend-mode: multiply; filter: blur(1px); animation: floatOrganic 10s ease-in-out infinite alternate; }
                .ball-1 { width: 320px; height: 320px; top: -60px; left: -80px; background: radial-gradient(circle at 70% 30%, #E2D7FF 0%, #F5CEFF 60%, #FFFFFF 100%); }
                .ball-8 { width: 440px; height: 440px; bottom: -120px; right: -100px; background: radial-gradient(circle at 40% 40%, #FFE0EC 0%, #DDD0FF 50%, #F3EDFF 100%); }
                .paw-container { position: absolute; width: 18px; height: 18px; opacity: 0.12; fill: #8A63EE; pointer-events: none; }
                @keyframes floatOrganic { 0% { transform: translate(0,0) rotate(0deg); } 100% { transform: translate(20px,-20px) rotate(10deg); } }
            `}</style>

            <div className="z-10 w-full max-w-[560px] flex flex-col items-center">
                <header className="flex items-center gap-3 mb-8">
                    <Link to="/" className="h-[120px] flex items-center">
                        <img 
                            src="https://lh3.googleusercontent.com/d/1n2SgWctS5RgMjR2Uouvq-KpsqW5_ASxx" 
                            alt="Sruvo Logo" 
                            className="h-full w-auto object-contain"
                            referrerPolicy="no-referrer"
                        />
                    </Link>
                </header>

                <AnimatePresence mode="wait">
                    <motion.div 
                        key={view}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="w-full bg-white/70 backdrop-blur-2xl rounded-[36px] p-12 shadow-[0_24px_60px_rgba(138,99,238,0.04)] border border-white/60 text-center"
                    >
                        <div className="inline-flex items-center gap-2 bg-[#F1EDFD] text-[#8A63EE] px-4 py-2 rounded-[10px] text-xs font-bold uppercase tracking-widest mb-7">
                            {view === 'signin' ? "WELCOME BACK!" : view === 'signup' ? "CREATE ACCOUNT" : "RESET PASSWORD"}
                        </div>
                        
                        <h1 className="text-[38px] font-bold text-[#2A2F43] mb-4 tracking-[-0.5px]">
                            {view === 'signin' ? "Welcome to " : view === 'signup' ? "Create Account" : "Reset Password"}
                            {view === 'signin' && <span className="bg-gradient-to-r from-[#FF659F] to-[#A25FFF] bg-clip-text text-transparent"> Sruvo</span>}
                        </h1>

                        <form onSubmit={handleSubmit} className="text-left space-y-6 relative">
                            {/* Paw Print Left */}
                            <div className="paw-container absolute -left-16 top-1/2 w-16 h-16 opacity-30 -translate-y-1/2 hidden lg:block">
                                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c-1.66 0-3 1.34-3 3 0 2 2 3 3 3s3-1 3-3c0-1.66-1.34-3-3-3zm-4.5-2c-.83 0-1.5-.67-1.5-1.5S6.67 9 7.5 9s1.5.67 1.5 1.5S8.33 12 7.5 12zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm-5.5-3c-.83 0-1.5-.67-1.5-1.5S10.17 6 11 6s1.5.67 1.5 1.5S11.83 9 11 9zm3 0c-.83 0-1.5-.67-1.5-1.5S13.17 6 14 6s1.5.67 1.5 1.5S14.83 9 14 9z"/></svg>
                            </div>
                            
                            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                            {message && <p className="text-green-500 text-sm text-center">{message}</p>}
                            
                            {(view === 'signin' || view === 'signup' || view === 'forgotPassword') && (
                                <div>
                                    <label className="block text-sm font-semibold text-[#2A2F43] mb-3">Email Address</label>
                                    <div className="relative">
                                        <Mail className="absolute left-4 top-4 text-[#8A63EE]" size={20} />
                                        <input type="email" placeholder="Enter your email" className="w-full p-4 pl-12 rounded-[16px] border border-[#E6E9F0] bg-[#FAFAFD]/70 focus:bg-white focus:border-[#8A63EE] transition-all outline-none" value={email} onChange={(e) => setEmail(e.target.value)} required />
                                    </div>
                                </div>
                            )}

                            {view === 'signup' && (
                                <div>
                                    <label className="block text-sm font-semibold text-[#2A2F43] mb-3">Full Name</label>
                                    <div className="relative">
                                        <input type="text" placeholder="Enter your full name" className="w-full p-4 rounded-[16px] border border-[#E6E9F0] bg-[#FAFAFD]/70 focus:bg-white focus:border-[#8A63EE] transition-all outline-none" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                                    </div>
                                </div>
                            )}

                            {view === 'signup' && (
                                <div>
                                    <label className="block text-sm font-semibold text-[#2A2F43] mb-3">Access Code</label>
                                    <div className="relative">
                                        <Key className="absolute left-4 top-4 text-[#8A63EE]" size={20} />
                                        <input type="text" placeholder="Enter access code" className="w-full p-4 pl-12 rounded-[16px] border border-[#E6E9F0] bg-[#FAFAFD]/70 focus:bg-white focus:border-[#8A63EE] transition-all outline-none" value={accessCode} onChange={(e) => setAccessCode(e.target.value)} required />
                                    </div>
                                </div>
                            )}

                            {(view === 'signin' || view === 'signup') && (
                                <div>
                                    <label className="block text-sm font-semibold text-[#2A2F43] mb-3">Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-4 text-[#8A63EE]" size={20} />
                                        <input 
                                            type={showPassword ? "text" : "password"} 
                                            placeholder="Enter your password" 
                                            className="w-full p-4 pl-12 pr-12 rounded-[16px] border border-[#E6E9F0] bg-[#FAFAFD]/70 focus:bg-white focus:border-[#8A63EE] transition-all outline-none" 
                                            value={password} 
                                            onChange={(e) => setPassword(e.target.value)} 
                                            required 
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-4 text-[#8A63EE]"
                                        >
                                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {view === 'resetPassword' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-semibold text-[#2A2F43] mb-3">New Password</label>
                                        <input type="password" placeholder="New Password" className="w-full p-4 rounded-[16px] border border-[#E6E9F0] bg-[#FAFAFD]/70 focus:bg-white focus:border-[#8A63EE] transition-all outline-none" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-[#2A2F43] mb-3">Confirm Password</label>
                                        <input type="password" placeholder="Confirm Password" className="w-full p-4 rounded-[16px] border border-[#E6E9F0] bg-[#FAFAFD]/70 focus:bg-white focus:border-[#8A63EE] transition-all outline-none" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                                    </div>
                                </>
                            )}

                            {view === 'signin' && (
                                <div className="flex justify-between items-center text-sm font-semibold">
                                    <label className="flex items-center gap-2 cursor-pointer group">
                                        <div className="relative">
                                            <input type="checkbox" className="peer sr-only" />
                                            <div className="w-5 h-5 rounded-[6px] border-2 border-[#E6E9F0] bg-white transition-all peer-checked:bg-[#8A63EE] peer-checked:border-[#8A63EE] peer-focus:ring-2 peer-focus:ring-[#8A63EE]/20 flex items-center justify-center">
                                                <svg className="w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 transition-all font-bold" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7"></path></svg>
                                            </div>
                                        </div>
                                        <span className="text-sm font-semibold text-[#2A2F43]">Remember me</span>
                                    </label>
                                    <button type="button" onClick={() => setView('forgotPassword')} className="text-[#8A63EE]">Forgot Password?</button>
                                </div>
                            )}

                            <button type="submit" className="w-full py-5 rounded-[16px] bg-gradient-to-r from-[#FF629F] via-[#A061FE] to-[#7B61FF] text-white font-semibold text-lg shadow-lg hover:opacity-95 transition-all">
                                {view === 'signin' ? "Sign In" : view === 'signup' ? "Sign Up" : view === 'forgotPassword' ? "Reset" : "Save"}
                            </button>
                        </form>

                        <button type="button" className="w-full text-sm mt-8 text-[#8C94A8] font-semibold" onClick={() => setView(view === 'signin' ? 'signup' : 'signin')}>
                            {view === 'signin' ? "Don't have an account? Create Account" : view === 'signup' ? "Already have an account? Sign In" : "Back to Sign In"}
                        </button>
                    </motion.div>
                </AnimatePresence>

                <footer className="grid grid-cols-3 gap-8 w-full max-w-[500px] mt-12 text-left">
                    {[ {title: "Verified", desc: "Pet Community", icon: ShieldCheck, bg: "bg-[#ECE7FF]", color: "text-[#8A63EE]"}, 
                       {title: "Secure", desc: "Encrypted Data", icon: Lock, bg: "bg-[#E1F8F1]", color: "text-[#10B981]"},
                       {title: "24/7", desc: "Pet Support", icon: Headphones, bg: "bg-[#FFEAF1]", color: "text-[#FF659F]"} ].map((item, i) => (
                        <div key={i} className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full ${item.bg} flex items-center justify-center ${item.color}`}><item.icon size={20}/></div>
                            <div>
                                <div className="text-xs font-bold text-[#2A2F43]">{item.title}</div>
                                <div className="text-[10px] text-[#8C94A8]">{item.desc}</div>
                            </div>
                        </div>
                    ))}
                </footer>
            </div>
        </div>
    );
}
