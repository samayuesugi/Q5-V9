import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Fingerprint, Delete, Lock, LogOut, AlertTriangle, ShieldCheck } from "lucide-react";
import { useWallet } from "@/lib/walletContext";
import { toast } from "sonner";

const PIN_LENGTH = 6;
const MAX_ATTEMPTS = 5;

interface LockScreenProps {
  onUnlock: () => void;
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  const { unlockWithPin, unlockWithBiometric, hasBiometric, logout, email } = useWallet();
  const [pin, setPin] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [shake, setShake] = useState(false);
  const [loading, setLoading] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [lockedOut, setLockedOut] = useState(false);
  const [lockoutEnd, setLockoutEnd] = useState(0);
  const [remaining, setRemaining] = useState(0);

  // Countdown for lockout
  useEffect(() => {
    if (!lockedOut) return;
    const iv = setInterval(() => {
      const r = Math.max(0, Math.ceil((lockoutEnd - Date.now()) / 1000));
      setRemaining(r);
      if (r === 0) { setLockedOut(false); setAttempts(0); }
    }, 500);
    return () => clearInterval(iv);
  }, [lockedOut, lockoutEnd]);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  const handleDigit = useCallback((d: string) => {
    if (lockedOut || loading) return;
    setPin((prev) => prev.length < PIN_LENGTH ? prev + d : prev);
  }, [lockedOut, loading]);

  const handleDelete = useCallback(() => {
    if (lockedOut || loading) return;
    setPin((prev) => prev.slice(0, -1));
  }, [lockedOut, loading]);

  const handleSubmit = useCallback(async () => {
    if (pin.length !== PIN_LENGTH || loading || lockedOut) return;
    setLoading(true);
    try {
      const ok = await unlockWithPin(pin);
      if (ok) {
        toast.success("Wallet unlocked");
        onUnlock();
      } else {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        setPin("");
        triggerShake();
        if (newAttempts >= MAX_ATTEMPTS) {
          const end = Date.now() + 60_000;
          setLockoutEnd(end);
          setLockedOut(true);
          toast.error("Too many attempts — locked for 60 seconds");
        } else {
          toast.error(`Wrong PIN — ${MAX_ATTEMPTS - newAttempts} attempt${MAX_ATTEMPTS - newAttempts === 1 ? "" : "s"} left`);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [pin, loading, lockedOut, attempts, unlockWithPin, onUnlock]);

  // Auto-submit when full
  useEffect(() => {
    if (pin.length === PIN_LENGTH && !loading && !lockedOut) {
      handleSubmit();
    }
  }, [pin, loading, lockedOut, handleSubmit]);

  // Keyboard support
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") handleDigit(e.key);
      else if (e.key === "Backspace") handleDelete();
      else if (e.key === "Enter") handleSubmit();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleDigit, handleDelete, handleSubmit]);

  const handleBiometric = async () => {
    setBiometricLoading(true);
    try {
      const ok = await unlockWithBiometric();
      if (ok) {
        toast.success("Wallet unlocked");
        onUnlock();
      } else {
        toast.error("Biometric verification failed");
      }
    } finally {
      setBiometricLoading(false);
    }
  };

  const KEYS = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    ["", "0", "⌫"],
  ];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[340px]"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            animate={shake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : {}}
            transition={{ duration: 0.5 }}
            className="flex justify-center mb-4"
          >
            <div className="w-16 h-16 rounded-2xl border border-[#7C6FA0]/30 flex items-center justify-center"
              style={{ background: "rgba(124,111,160,0.12)" }}>
              <Lock size={28} className="text-[#7C6FA0]" />
            </div>
          </motion.div>
          <h2 className="text-xl font-bold text-foreground mb-1">Wallet Locked</h2>
          {email && <p className="text-sm text-muted-foreground">{email}</p>}
        </div>

        {/* PIN dots */}
        <motion.div
          animate={shake ? { x: [-10, 10, -8, 8, -5, 5, 0] } : {}}
          transition={{ duration: 0.5 }}
          className="flex justify-center gap-3 mb-8"
        >
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <motion.div
              key={i}
              animate={{
                scale: pin.length > i ? 1.15 : 1,
                background: pin.length > i ? "#7C6FA0" : "hsl(var(--muted))",
              }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className="w-4 h-4 rounded-full border border-border"
            />
          ))}
        </motion.div>

        {/* Lockout state */}
        <AnimatePresence>
          {lockedOut && (
            <motion.div
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 px-4 py-3 rounded-xl bg-red-500/8 border border-red-500/20 flex items-center gap-2"
            >
              <AlertTriangle size={14} className="text-red-500 shrink-0" />
              <p className="text-xs text-red-500">Too many attempts. Try again in <strong>{remaining}s</strong></p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {KEYS.flat().map((key, idx) => {
            if (key === "") return <div key={idx} />;
            const isDelete = key === "⌫";
            return (
              <motion.button
                key={key + idx}
                onClick={() => isDelete ? handleDelete() : handleDigit(key)}
                disabled={lockedOut || loading}
                whileHover={!lockedOut && !loading ? { scale: 1.05, background: "rgba(124,111,160,0.2)" } : {}}
                whileTap={!lockedOut && !loading ? { scale: 0.93 } : {}}
                className="h-14 rounded-2xl flex items-center justify-center font-semibold text-lg text-foreground transition-all disabled:opacity-30"
                style={{ background: "var(--input-bg)", border: "1px solid var(--panel-border)" }}
              >
                {isDelete ? <Delete size={18} className="text-muted-foreground" /> : key}
              </motion.button>
            );
          })}
        </div>

        {/* Biometric button */}
        {hasBiometric && (
          <motion.button
            onClick={handleBiometric}
            disabled={biometricLoading || lockedOut}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="w-full py-3.5 rounded-2xl border border-[#7C6FA0]/30 flex items-center justify-center gap-2.5 text-sm font-semibold text-[#7C6FA0] hover:bg-[#7C6FA0]/8 transition-all disabled:opacity-40 mb-4"
          >
            {biometricLoading ? (
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                <Fingerprint size={20} />
              </motion.div>
            ) : (
              <Fingerprint size={20} />
            )}
            {biometricLoading ? "Verifying…" : "Use Biometric / Device PIN"}
          </motion.button>
        )}

        {/* Sign out */}
        <button
          onClick={() => { logout(); toast("Signed out", { icon: "👋" }); }}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors py-2"
        >
          <LogOut size={11} /> Sign out of Q5 Wallet
        </button>

        <p className="text-center text-[11px] text-muted-foreground/40 mt-3">
          {attempts > 0 ? `${MAX_ATTEMPTS - attempts} attempt${MAX_ATTEMPTS - attempts === 1 ? "" : "s"} remaining` : "Enter your 6-digit PIN to unlock"}
        </p>
      </motion.div>
    </div>
  );
}


// ── Compact lock indicator for navbar ────────────────────────────────────
export function LockBadge() {
  const { isLocked, lock } = useWallet();
  if (!isLocked) return null;
  return (
    <div className="flex items-center gap-1 text-xs text-amber-500 border border-amber-400/30 rounded px-1.5 py-0.5">
      <Lock size={10} /> Locked
    </div>
  );
}

// ── Security status pill ─────────────────────────────────────────────────
export function PinStatusBadge() {
  const { hasPin, hasBiometric } = useWallet();
  if (!hasPin) return null;
  return (
    <span className="flex items-center gap-1 text-[11px] text-green-600">
      <ShieldCheck size={11} />
      {hasBiometric ? "PIN + Biometric" : "PIN enabled"}
    </span>
  );
}
