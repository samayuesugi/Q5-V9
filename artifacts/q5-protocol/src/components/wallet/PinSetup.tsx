import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck, Delete, ArrowRight, Fingerprint, CheckCircle2,
  X, AlertTriangle, Lock,
} from "lucide-react";
import { useWallet } from "@/lib/walletContext";
import { isBiometricAvailable } from "@/lib/walletLock";
import { toast } from "sonner";

const PIN_LENGTH = 6;

type SetupStage = "enter" | "confirm" | "biometric" | "done";

interface PinSetupProps {
  onComplete?: () => void;
  onCancel?: () => void;
}

export function PinSetup({ onComplete, onCancel }: PinSetupProps) {
  const { setupPin, setupBiometric, email } = useWallet();
  const [stage, setStage] = useState<SetupStage>("enter");
  const [first, setFirst] = useState("");
  const [confirm, setConfirm] = useState("");
  const [shake, setShake] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [biometricError, setBiometricError] = useState("");
  const canBiometric = isBiometricAvailable();

  const activePin = stage === "enter" ? first : confirm;
  const setActivePin = stage === "enter"
    ? (v: string | ((p: string) => string)) => setFirst(typeof v === "function" ? v(first) : v)
    : (v: string | ((p: string) => string)) => setConfirm(typeof v === "function" ? v(confirm) : v);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  const handleDigit = useCallback((d: string) => {
    setActivePin((prev) => prev.length < PIN_LENGTH ? prev + d : prev);
  }, [stage, first, confirm]);

  const handleDelete = useCallback(() => {
    setActivePin((prev) => prev.slice(0, -1));
  }, [stage]);

  // Auto-advance
  useEffect(() => {
    if (activePin.length !== PIN_LENGTH) return;

    if (stage === "enter") {
      setTimeout(() => setStage("confirm"), 120);
    } else if (stage === "confirm") {
      if (confirm === first) {
        // Confirmed!
        (async () => {
          await setupPin(first);
          if (canBiometric) {
            setStage("biometric");
          } else {
            setStage("done");
            setTimeout(() => { onComplete?.(); toast.success("PIN set — wallet is now protected"); }, 500);
          }
        })();
      } else {
        triggerShake();
        setTimeout(() => {
          setConfirm("");
          toast.error("PINs don't match — try again");
        }, 500);
      }
    }
  }, [activePin, stage, first, confirm]);

  // Keyboard support
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") handleDigit(e.key);
      else if (e.key === "Backspace") handleDelete();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleDigit, handleDelete]);

  const handleBiometric = async () => {
    setBiometricError("");
    setBiometricLoading(true);
    try {
      const ok = await setupBiometric();
      if (ok) {
        setStage("done");
        setTimeout(() => { onComplete?.(); toast.success("PIN + Biometric enabled"); }, 500);
      } else {
        setBiometricError("Biometric setup failed — your device may not support it in this browser");
      }
    } finally {
      setBiometricLoading(false);
    }
  };

  const skipBiometric = () => {
    setStage("done");
    setTimeout(() => { onComplete?.(); toast.success("PIN set — wallet is now protected"); }, 300);
  };

  const KEYS = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    ["", "0", "⌫"],
  ];

  if (stage === "done") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-4 py-6 text-center"
      >
        <div className="w-14 h-14 rounded-full bg-green-500/10 border border-green-500/25 flex items-center justify-center">
          <CheckCircle2 size={28} className="text-green-400" />
        </div>
        <p className="text-base font-bold text-white">PIN configured!</p>
        <p className="text-xs text-white/40">Your wallet will auto-lock after inactivity.</p>
      </motion.div>
    );
  }

  if (stage === "biometric") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center gap-5 py-4 text-center"
      >
        <div className="w-16 h-16 rounded-2xl bg-[#7C6FA0]/10 border border-[#7C6FA0]/25 flex items-center justify-center">
          <Fingerprint size={32} className="text-[#7C6FA0]" />
        </div>
        <div>
          <h3 className="text-base font-bold text-white mb-1">Enable Biometric Unlock</h3>
          <p className="text-xs text-white/40 max-w-xs">
            Use your device's fingerprint, face scan, or PIN as a fast alternative to your 6-digit wallet PIN.
          </p>
        </div>
        {biometricError && (
          <div className="w-full rounded-xl bg-red-500/8 border border-red-500/20 px-3 py-2.5 flex items-start gap-2">
            <AlertTriangle size={13} className="text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs text-red-400">{biometricError}</p>
          </div>
        )}
        <motion.button
          onClick={handleBiometric}
          disabled={biometricLoading}
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          className="w-full py-3.5 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 disabled:opacity-50"
          style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)" }}
        >
          {biometricLoading ? (
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
              <Fingerprint size={16} />
            </motion.div>
          ) : <Fingerprint size={16} />}
          {biometricLoading ? "Setting up…" : "Enable Biometric"}
        </motion.button>
        <button onClick={skipBiometric} className="text-xs text-white/30 hover:text-white/60 transition-colors">
          Skip for now →
        </button>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Stage header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-1">
          {stage === "enter"
            ? <><Lock size={15} className="text-[#7C6FA0]" /><span className="font-bold text-white text-sm">Set a 6-digit PIN</span></>
            : <><ShieldCheck size={15} className="text-[#7C6FA0]" /><span className="font-bold text-white text-sm">Confirm your PIN</span></>}
        </div>
        <p className="text-xs text-white/40">
          {stage === "enter" ? "This protects your wallet on this device" : "Enter the same PIN again to confirm"}
        </p>
      </div>

      {/* Dots */}
      <motion.div
        animate={shake ? { x: [-10, 10, -8, 8, -5, 5, 0] } : {}}
        transition={{ duration: 0.5 }}
        className="flex justify-center gap-3"
      >
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <motion.div
            key={i}
            animate={{
              scale: activePin.length > i ? 1.2 : 1,
              background: activePin.length > i ? "#7C6FA0" : "rgba(255,255,255,0.12)",
            }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className="w-3.5 h-3.5 rounded-full border border-white/20"
          />
        ))}
      </motion.div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-2.5 w-full max-w-[240px]">
        {KEYS.flat().map((key, idx) => {
          if (key === "") return <div key={idx} />;
          const isDelete = key === "⌫";
          return (
            <motion.button
              key={key + idx}
              onClick={() => isDelete ? handleDelete() : handleDigit(key)}
              whileHover={{ scale: 1.06, background: "rgba(124,111,160,0.2)" }}
              whileTap={{ scale: 0.91 }}
              className="h-12 rounded-xl border border-white/8 flex items-center justify-center font-semibold text-lg text-white"
              style={{ background: "rgba(255,255,255,0.04)" }}
            >
              {isDelete ? <Delete size={17} className="text-white/60" /> : key}
            </motion.button>
          );
        })}
      </div>

      {onCancel && (
        <button onClick={onCancel} className="text-xs text-white/25 hover:text-white/50 transition-colors flex items-center gap-1">
          <X size={11} /> Cancel
        </button>
      )}
    </div>
  );
}
