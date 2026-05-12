import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWallet } from "@/lib/walletContext";
import { useTheme } from "@/lib/theme";
import { Q5Logo } from "@/components/Q5Logo";
import {
  Eye, EyeOff, AlertTriangle, Copy, CheckCircle2, KeyRound,
  Mail, Lock, ArrowRight, Loader2, ChevronLeft, Shield, Fingerprint,
} from "lucide-react";
import { toast } from "sonner";

type Screen = "welcome" | "login" | "signup" | "reveal-key";

function isValidEmail(e: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];

export function AuthScreen() {
  const { login, signup } = useWallet();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [screen, setScreen] = useState<Screen>("welcome");
  const [email, setEmail]   = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [showPass, setShowPass]       = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [newPrivateKey, setNewPrivateKey] = useState("");
  const [showKey, setShowKey]     = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [savedAck, setSavedAck]   = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!isValidEmail(email))  { setError("Enter a valid email address"); return; }
    if (!password)              { setError("Enter your password"); return; }
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back!", { description: email });
    } catch (err: any) {
      setError(err.message ?? "Login failed");
    } finally { setLoading(false); }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!isValidEmail(email))          { setError("Enter a valid email address"); return; }
    if (password.length < 8)           { setError("Password must be at least 8 characters"); return; }
    if (password !== confirm)          { setError("Passwords do not match"); return; }
    setLoading(true);
    try {
      const { privateKey } = await signup(email, password);
      setNewPrivateKey(privateKey);
      setScreen("reveal-key");
    } catch (err: any) {
      setError(err.message ?? "Signup failed");
    } finally { setLoading(false); }
  };

  const copyKey = async () => {
    await navigator.clipboard.writeText(newPrivateKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
    toast.success("Private key copied");
  };

  /* ─── shared style helpers ──────────────────────────── */
  const inputCls =
    "w-full px-4 py-3 rounded-xl text-sm focus:outline-none transition-all " +
    "text-foreground placeholder:text-muted-foreground/60 " +
    "bg-[var(--input-bg)] border border-[var(--input-border)] focus:border-[#7C6FA0]/60";

  const labelCls = "block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2";

  const cardStyle = {
    background: "var(--modal-bg)",
    border: "1px solid var(--modal-border)",
    backdropFilter: "blur(24px)",
  };

  const dividerStyle = { borderBottom: "1px solid var(--modal-divider)" };

  const backBtnStyle = {
    border: "1px solid var(--panel-border)",
    background: "var(--input-bg)",
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <AnimatePresence mode="wait">

        {/* ── WELCOME ────────────────────────────────────────── */}
        {screen === "welcome" && (
          <motion.div key="welcome"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease }}
            className="w-full max-w-[400px]"
          >
            <div className="rounded-2xl overflow-hidden" style={cardStyle}>
              <div className="h-[3px] w-full" style={{ background: "linear-gradient(90deg, transparent, rgba(124,111,160,0.7), transparent)" }} />

              {/* Logo + heading */}
              <div className="px-8 pt-9 pb-6 text-center">
                <div className="flex justify-center mb-5">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-2xl blur-xl opacity-40" style={{ background: "#7C6FA0" }} />
                    <div className="relative w-[68px] h-[68px] rounded-2xl flex items-center justify-center"
                      style={{ background: "rgba(124,111,160,0.12)", border: "1.5px solid rgba(124,111,160,0.3)" }}>
                      <Q5Logo size={38} />
                    </div>
                  </div>
                </div>
                <h1 className="text-2xl font-black text-foreground mb-1.5 tracking-tight">Q5 Wallet</h1>
                <p className="text-sm text-muted-foreground">Your self-custodial multi-chain wallet</p>
              </div>

              {/* Feature pills */}
              <div className="px-8 pb-5 flex items-center justify-center gap-2 flex-wrap">
                {["16 Networks", "AES-256", "Non-custodial"].map(f => (
                  <span key={f} className="text-[11px] font-semibold px-3 py-1 rounded-full text-primary"
                    style={{ background: "rgba(124,111,160,0.1)", border: "1px solid rgba(124,111,160,0.2)" }}>
                    {f}
                  </span>
                ))}
              </div>

              <div className="mx-8 h-px" style={{ background: "var(--modal-divider)" }} />

              {/* Actions */}
              <div className="px-8 py-6 flex flex-col gap-3">
                <button
                  onClick={() => { setError(""); setScreen("signup"); }}
                  className="w-full rounded-xl py-3.5 font-bold text-sm text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-[0.99]"
                  style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)", boxShadow: "0 6px 24px rgba(124,111,160,0.35)" }}
                >
                  <KeyRound size={15} /> Create New Wallet
                </button>
                <button
                  onClick={() => { setError(""); setScreen("login"); }}
                  className="w-full rounded-xl py-3.5 font-semibold text-sm text-primary transition-all hover:bg-primary/10 active:scale-[0.99]"
                  style={{ border: "1px solid rgba(124,111,160,0.25)", background: "rgba(124,111,160,0.06)" }}
                >
                  <span className="flex items-center justify-center gap-2">
                    <Mail size={14} /> Sign In to Existing Wallet
                  </span>
                </button>
              </div>

              {/* Security badge */}
              <div className="px-8 pb-6 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground/60">
                <Shield size={11} /> Private keys never leave your device
              </div>
            </div>
          </motion.div>
        )}

        {/* ── LOGIN ──────────────────────────────────────────── */}
        {screen === "login" && (
          <motion.div key="login"
            initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.28, ease }}
            className="w-full max-w-[400px]"
          >
            <div className="rounded-2xl overflow-hidden" style={cardStyle}>
              <div className="h-[3px] w-full" style={{ background: "linear-gradient(90deg, transparent, rgba(124,111,160,0.7), transparent)" }} />

              <div className="px-6 pt-5 pb-4 flex items-center gap-3" style={dividerStyle}>
                <button onClick={() => { setScreen("welcome"); setError(""); }}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
                  style={backBtnStyle}>
                  <ChevronLeft size={16} />
                </button>
                <div>
                  <h2 className="text-base font-bold text-foreground">Sign In</h2>
                  <p className="text-xs text-muted-foreground">Access your Q5 wallet</p>
                </div>
              </div>

              <form onSubmit={handleLogin} className="px-6 py-5 flex flex-col gap-4">
                <div>
                  <label className={labelCls}>Email address</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50" />
                    <input type="email" className={inputCls + " pl-10"} placeholder="you@example.com"
                      value={email} onChange={e => { setEmail(e.target.value); setError(""); }} autoComplete="email" />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Password</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50" />
                    <input type={showPass ? "text" : "password"} className={inputCls + " pl-10 pr-11"} placeholder="••••••••"
                      value={password} onChange={e => { setPassword(e.target.value); setError(""); }} autoComplete="current-password" />
                    <button type="button" onClick={() => setShowPass(!showPass)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-muted-foreground transition-colors">
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs text-red-500"
                      style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.18)" }}>
                      <AlertTriangle size={12} className="shrink-0" /> {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button type="submit" disabled={loading}
                  className="w-full rounded-xl py-3.5 font-bold text-sm text-white flex items-center justify-center gap-2 disabled:opacity-50 transition-opacity hover:opacity-90 active:scale-[0.99]"
                  style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)", boxShadow: "0 6px 24px rgba(124,111,160,0.3)" }}>
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <><ArrowRight size={15} /> Sign In</>}
                </button>

                <button type="button" onClick={() => { setScreen("signup"); setError(""); }}
                  className="text-center text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors">
                  No account? <span className="text-primary font-semibold">Create one</span>
                </button>
              </form>
            </div>
          </motion.div>
        )}

        {/* ── SIGNUP ─────────────────────────────────────────── */}
        {screen === "signup" && (
          <motion.div key="signup"
            initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.28, ease }}
            className="w-full max-w-[400px]"
          >
            <div className="rounded-2xl overflow-hidden" style={cardStyle}>
              <div className="h-[3px] w-full" style={{ background: "linear-gradient(90deg, transparent, rgba(124,111,160,0.7), transparent)" }} />

              <div className="px-6 pt-5 pb-4 flex items-center gap-3" style={dividerStyle}>
                <button onClick={() => { setScreen("welcome"); setError(""); }}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
                  style={backBtnStyle}>
                  <ChevronLeft size={16} />
                </button>
                <div>
                  <h2 className="text-base font-bold text-foreground">Create Wallet</h2>
                  <p className="text-xs text-muted-foreground">Generate your self-custodial account</p>
                </div>
              </div>

              <form onSubmit={handleSignup} className="px-6 py-5 flex flex-col gap-4">
                <div>
                  <label className={labelCls}>Email address</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50" />
                    <input type="email" className={inputCls + " pl-10"} placeholder="you@example.com"
                      value={email} onChange={e => { setEmail(e.target.value); setError(""); }} autoComplete="email" />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>
                    Password <span className="text-muted-foreground/40 normal-case font-normal tracking-normal">(min. 8 chars)</span>
                  </label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50" />
                    <input type={showPass ? "text" : "password"} className={inputCls + " pl-10 pr-11"} placeholder="Min. 8 characters"
                      value={password} onChange={e => { setPassword(e.target.value); setError(""); }} autoComplete="new-password" />
                    <button type="button" onClick={() => setShowPass(!showPass)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-muted-foreground transition-colors">
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Confirm password</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50" />
                    <input type={showConfirm ? "text" : "password"} className={inputCls + " pl-10 pr-11"} placeholder="Repeat password"
                      value={confirm} onChange={e => { setConfirm(e.target.value); setError(""); }} autoComplete="new-password" />
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-muted-foreground transition-colors">
                      {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs text-red-500"
                      style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.18)" }}>
                      <AlertTriangle size={12} className="shrink-0" /> {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button type="submit" disabled={loading}
                  className="w-full rounded-xl py-3.5 font-bold text-sm text-white flex items-center justify-center gap-2 disabled:opacity-50 transition-opacity hover:opacity-90 active:scale-[0.99]"
                  style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)", boxShadow: "0 6px 24px rgba(124,111,160,0.3)" }}>
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <><Fingerprint size={15} /> Generate Wallet</>}
                </button>

                <button type="button" onClick={() => { setScreen("login"); setError(""); }}
                  className="text-center text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors">
                  Already have an account? <span className="text-primary font-semibold">Sign in</span>
                </button>
              </form>
            </div>
          </motion.div>
        )}

        {/* ── REVEAL KEY ─────────────────────────────────────── */}
        {screen === "reveal-key" && newPrivateKey && (
          <motion.div key="reveal"
            initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease }}
            className="w-full max-w-[440px]"
          >
            <div className="rounded-2xl overflow-hidden"
              style={{ background: "var(--modal-bg)", border: "1px solid rgba(251,191,36,0.28)", backdropFilter: "blur(24px)" }}>
              <div className="h-[3px] w-full" style={{ background: "linear-gradient(90deg, transparent, rgba(251,191,36,0.7), transparent)" }} />

              <div className="px-6 pt-5 pb-4 flex items-center gap-3"
                style={{ borderBottom: "1px solid rgba(251,191,36,0.12)" }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.25)" }}>
                  <AlertTriangle size={18} className="text-amber-500" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">Save Your Private Key</h2>
                  <p className="text-xs text-amber-500/80">This is the only time you'll see it</p>
                </div>
              </div>

              <div className="px-6 py-5 flex flex-col gap-4">
                <div className="rounded-xl px-4 py-3.5 flex items-start gap-2.5"
                  style={{ background: "rgba(251,191,36,0.06)", border: "1px solid rgba(251,191,36,0.18)" }}>
                  <Shield size={13} className="text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-foreground/70 leading-relaxed">
                    Your private key is the <strong className="text-foreground">only way to recover your wallet</strong>. Write it on paper, store offline — never digitally. Q5 Protocol never stores or transmits your key.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Private Key</label>
                  <div className="rounded-xl px-4 py-3.5 flex items-start gap-3"
                    style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)" }}>
                    <p className="flex-1 font-mono text-xs text-foreground/70 break-all leading-relaxed">
                      {showKey ? newPrivateKey : "•".repeat(30) + newPrivateKey.slice(-6)}
                    </p>
                    <div className="flex flex-col gap-2 shrink-0">
                      <button onClick={() => setShowKey(!showKey)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-all">
                        {showKey ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                      <button onClick={copyKey}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all">
                        {copiedKey ? <CheckCircle2 size={13} className="text-green-500" /> : <Copy size={13} />}
                      </button>
                    </div>
                  </div>
                </div>

                <label className="flex items-start gap-3 cursor-pointer group">
                  <div className="relative mt-0.5 shrink-0">
                    <input type="checkbox" className="sr-only" checked={savedAck} onChange={e => setSavedAck(e.target.checked)} />
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${savedAck ? "border-[#7C6FA0]" : "border-border group-hover:border-[#7C6FA0]/50"}`}
                      style={{ background: savedAck ? "rgba(124,111,160,0.2)" : "transparent" }}>
                      {savedAck && <CheckCircle2 size={11} className="text-primary" />}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors">
                    I have saved my private key safely and understand that losing it means permanent loss of wallet access
                  </span>
                </label>

                <button
                  onClick={() => toast.success("Wallet ready!", { description: "Welcome to Q5 Protocol" })}
                  disabled={!savedAck}
                  className="w-full rounded-xl py-3.5 font-bold text-sm text-white flex items-center justify-center gap-2 disabled:opacity-25 disabled:cursor-not-allowed transition-opacity hover:opacity-90 active:scale-[0.99]"
                  style={{
                    background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)",
                    boxShadow: savedAck ? "0 6px 24px rgba(124,111,160,0.3)" : "none",
                  }}>
                  <ArrowRight size={15} /> Enter Q5 Protocol
                </button>
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
