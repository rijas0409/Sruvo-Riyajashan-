
import { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";
import { motion } from "motion/react";

export default function AuthScreen() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [accessCode, setAccessCode] = useState("");
    const [isSignUp, setIsSignUp] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        try {
            if (isSignUp) {
                if (accessCode !== "Rijas@0904") {
                    setError("Invalid access code.");
                    return;
                }
                await createUserWithEmailAndPassword(auth, email, password);
            } else {
                await signInWithEmailAndPassword(auth, email, password);
            }
        } catch (err: any) {
            setError(err.message);
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-900"
        >
            <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl w-full max-w-md">
                <h2 className="text-2xl font-bold mb-6 text-center">{isSignUp ? "Sign Up" : "Sign In"}</h2>
                {error && <p className="text-red-500 mb-4 text-sm">{error}</p>}
                <input type="email" placeholder="Email" className="w-full p-3 mb-4 rounded-lg border dark:bg-slate-900" value={email} onChange={(e) => setEmail(e.target.value)} />
                <input type="password" placeholder="Password" className="w-full p-3 mb-4 rounded-lg border dark:bg-slate-900" value={password} onChange={(e) => setPassword(e.target.value)} />
                {isSignUp && (
                    <input type="text" placeholder="Access Code" className="w-full p-3 mb-4 rounded-lg border dark:bg-slate-900" value={accessCode} onChange={(e) => setAccessCode(e.target.value)} />
                )}
                <button type="submit" className="w-full p-3 bg-primary text-white rounded-lg font-bold">
                    {isSignUp ? "Sign Up" : "Sign In"}
                </button>
                <button type="button" className="w-full text-sm mt-4 text-slate-500" onClick={() => setIsSignUp(!isSignUp)}>
                    {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
                </button>
            </form>
        </motion.div>
    );
}
