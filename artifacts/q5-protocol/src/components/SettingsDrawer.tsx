import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Shield, Eye, EyeOff, Copy, CheckCircle2, AlertTriangle,
  Lock, KeyRound, LogOut, ChevronRight, Fingerprint,
  Timer, Trash2, ShieldOff, Settings, Wallet,
} from "lucide-react";
import { useWallet } from "@/lib/walletContext";
import { encryptPrivateKey, getAccount, saveAccount } from "@/lib/walletStorage";
import { LOCK_PRESETS, isBiometricAvailable } from "@/lib/walletLock";
import { PinSetup } from "@/components/wallet/PinSetup";
import { toast } from "sonner";

const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
  const {
    getPrivateKey, address, email, logout,
    hasPin, hasBiometric, lockTimeoutMs,
    lock, removePin, setupBiometric, removeBiometric, setLockTimeout,
  } = useWallet();

  const [showKey, setShowKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNew, setConfirmNew] = useState("");
  const [changingPw, setChangingPw] = useState(false);
  const [pwError, setPwError] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);

  const pk = getPrivateKey();
  const canBiometric = isBiometricAvailable();

  const copyKey = async () => {
    if (!pk) return;
    await navigator.clipboard.writeText(pk);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
    toast.success("Private key copied — store it safely");
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    if (newPassword.length < 8) { setPwError("New password must be at least 8 characters"); return; }
    if (newPassword !== confirmNew) { setPwError("Passwords do not match"); return; }
    if (!pk || !email) return;
    setChangingPw(true);
    try {
      const { encryptedKey, salt, iv } = await encryptPrivateKey(pk, newPassword);
      const account = getAccount(email);
      if (!account) throw new Error("Account not found");
      saveAccount({ ...account, encryptedKey, salt, iv });
      toast.success("Password updated successfully");
      setShowChangePassword(false);
      setNewPassword(""); setConfirmNew("");
    } catch (err: any) {
      setPwError(err.message ?? "Failed to update password");
    } finally {
      setChangingPw(false);
    }
  };

  const handleAddBiometric = async () => {
    setBiometricLoading(true);
    try {
      const ok = await setupBiometric();
      if (ok) toast.success("Biometric unlock enabled");
      else toast.error("Biometric setup failed — try again or use a supported browser");
    } finally {
      setBiometricLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    onClose();
    toast.success("Signed out");
  };

  const inputCls =
    "w-full px-4 py-3 rounded-xl text-sm focus:outline-none transition-all " +
    "text-foreground placeholder:text-muted-foreground " +
    "focus:border-[#7C6FA0]/60 " +
    "bg-[var(--input-bg)] border border-[var(--input-border)]";

  const card = "rounded-2xl overflow-hidden";
  const cardStyle = {
    background: "var(--panel-bg)",
    border: "1px solid var(--panel-border)",
    backdropFilter: "blur(16px)",
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="settings-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            key="settings-drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 38 }}
            className="fixed top-0 right-0 bottom-0 z-[70] w-full max-w-[420px] flex flex-col overflow-hidden"
            style={{
              background: "var(--modal-bg)",
              borderLeft: "1px solid var(--modal-border)",
              backdropFilter: "blur(24px)",
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-6 py-5 shrink-0"
              style={{ borderBottom: "1px solid var(--panel-divider)" }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{
                    background: "rgba(124,111,160,0.15)",
                    border: "1.5px solid rgba(124,111,160,0.3)",
                  }}
                >
                  <Settings size={16} className="text-[#7C6FA0]" />
                </div>
                <div>
                  <h2 className="font-bold text-foreground text-base">Settings</h2>
                  {email && <p className="text-[11px] text-muted-foreground">{email}</p>}
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-9 h-9 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">

              {/* ── Identity card ── */}
              {address && (() => {
                const displayName = email?.split("@")[0] ?? "Q5 User";
                const initials = displayName.slice(0, 2).toUpperCase();
                const truncAddr = `${address.slice(0, 8)}…${address.slice(-6)}`;
                const copyAddr = async () => {
                  await navigator.clipboard.writeText(address);
                  setCopiedAddr(true);
                  setTimeout(() => setCopiedAddr(false), 2000);
                  toast.success("Address copied");
                };
                return (
                  <div className="rounded-2xl overflow-hidden"
                    style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}>
                    <div className="h-[3px] w-full" style={{ background: "linear-gradient(90deg, rgba(124,111,160,0.7), rgba(90,79,128,0.3), transparent)" }} />
                    <div className="px-5 py-4 flex items-center gap-4">
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-base text-white"
                          style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)", boxShadow: "0 4px 14px rgba(124,111,160,0.35)" }}>
                          {initials}
                        </div>
                        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 border-2 border-background" />
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-foreground text-sm truncate">{displayName}</p>
                        {email && <p className="text-[11px] text-muted-foreground truncate">{email}</p>}
                        <button onClick={copyAddr} className="flex items-center gap-1.5 mt-1 group">
                          <code className="font-mono text-[10px] text-muted-foreground/50 group-hover:text-muted-foreground transition-colors">{truncAddr}</code>
                          {copiedAddr
                            ? <CheckCircle2 size={10} className="text-green-500 shrink-0" />
                            : <Copy size={10} className="text-muted-foreground/30 group-hover:text-muted-foreground/60 shrink-0 transition-colors" />}
                        </button>
                      </div>
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                        style={{ background: "rgba(124,111,160,0.1)", border: "1px solid rgba(124,111,160,0.18)" }}>
                        <Wallet size={14} className="text-primary/60" />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ── PIN / Lock ── */}
              <div className={card} style={cardStyle}>
                <div
                  className="px-5 pt-5 pb-4 flex items-center gap-3"
                  style={{ borderBottom: "1px solid var(--panel-divider)" }}
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: hasPin ? "rgba(124,111,160,0.15)" : "var(--input-bg)",
                      border: hasPin ? "1.5px solid rgba(124,111,160,0.35)" : "1.5px solid var(--panel-border)",
                    }}
                  >
                    <Lock size={16} className={hasPin ? "text-[#7C6FA0]" : "text-muted-foreground"} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                      PIN Lock
                      {hasPin && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#7C6FA0]/20 text-[#7C6FA0] border border-[#7C6FA0]/30">
                          ACTIVE
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {hasPin ? "Wallet locks automatically on inactivity" : "Add a PIN to lock your wallet"}
                    </p>
                  </div>
                  {hasPin && (
                    <button
                      onClick={() => { lock(); onClose(); }}
                      className="text-xs px-3 py-1.5 rounded-lg border border-[#7C6FA0]/25 text-[#7C6FA0] hover:bg-[#7C6FA0]/10 transition-all font-semibold shrink-0"
                    >
                      Lock Now
                    </button>
                  )}
                </div>

                <div className="px-5 py-4 space-y-3">
                  {!hasPin && !showPinSetup && (
                    <button
                      onClick={() => setShowPinSetup(true)}
                      className="w-full py-3 rounded-xl border border-[#7C6FA0]/25 text-[#7C6FA0] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#7C6FA0]/8 transition-all"
                    >
                      <Lock size={14} /> Set Up PIN Lock
                    </button>
                  )}

                  <AnimatePresence>
                    {showPinSetup && !hasPin && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }} className="overflow-hidden"
                      >
                        <div className="py-2">
                          <PinSetup
                            onComplete={() => { setShowPinSetup(false); toast.success("PIN lock enabled"); }}
                            onCancel={() => setShowPinSetup(false)}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {hasPin && (
                    <div className="space-y-3">
                      <div>
                        <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-2">
                          <Timer size={12} /> Auto-lock after
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {LOCK_PRESETS.map((preset) => (
                            <button
                              key={preset.ms}
                              onClick={() => { setLockTimeout(preset.ms); toast.success(`Auto-lock: ${preset.label}`); }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border"
                              style={{
                                borderColor: lockTimeoutMs === preset.ms ? "rgba(124,111,160,0.5)" : "var(--panel-border)",
                                background: lockTimeoutMs === preset.ms ? "rgba(124,111,160,0.15)" : "transparent",
                                color: lockTimeoutMs === preset.ms ? "#7C6FA0" : "hsl(var(--muted-foreground))",
                              }}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {canBiometric && (
                        <div
                          className="rounded-xl px-4 py-3 flex items-center gap-3"
                          style={{ background: "var(--input-bg)", border: "1px solid var(--panel-divider)" }}
                        >
                          <Fingerprint size={16} className={hasBiometric ? "text-[#7C6FA0]" : "text-muted-foreground"} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-foreground">Biometric unlock</p>
                            <p className="text-[11px] text-muted-foreground">
                              {hasBiometric ? "Fingerprint / Face ID enabled" : "Use your device biometric or PIN"}
                            </p>
                          </div>
                          {hasBiometric ? (
                            <button
                              onClick={() => { removeBiometric(); toast.success("Biometric removed"); }}
                              className="text-xs text-red-500 hover:text-red-400 flex items-center gap-1 shrink-0 transition-colors"
                            >
                              <Trash2 size={12} /> Remove
                            </button>
                          ) : (
                            <button
                              onClick={handleAddBiometric}
                              disabled={biometricLoading}
                              className="text-xs text-[#7C6FA0] hover:text-[#9d90c7] flex items-center gap-1 shrink-0 transition-colors disabled:opacity-50 font-semibold"
                            >
                              {biometricLoading ? "Setting up…" : "Enable"}
                            </button>
                          )}
                        </div>
                      )}

                      <button
                        onClick={handleRemovePin}
                        className="w-full flex items-center justify-center gap-1.5 text-xs text-red-500/60 hover:text-red-500 transition-colors py-1"
                      >
                        <ShieldOff size={12} /> Remove PIN lock
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Private Key ── */}
              <div className={card} style={cardStyle}>
                <div
                  className="px-5 pt-5 pb-4 flex items-center gap-3"
                  style={{ borderBottom: "1px solid var(--panel-divider)" }}
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center">
                    <KeyRound size={16} className="text-amber-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-sm">Private Key</h3>
                    <p className="text-xs text-muted-foreground">Your wallet's master key</p>
                  </div>
                </div>

                <div className="px-5 py-4 space-y-4">
                  <div className="rounded-xl bg-amber-400/6 border border-amber-400/20 px-4 py-3 flex items-start gap-2">
                    <AlertTriangle size={13} className="text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 dark:text-amber-200/70 leading-relaxed">
                      Never share your private key. Anyone with this key has full control of your wallet.
                    </p>
                  </div>

                  {!acknowledged ? (
                    <label className="flex items-start gap-3 cursor-pointer group">
                      <div className="relative mt-0.5">
                        <input
                          type="checkbox" className="sr-only"
                          checked={acknowledged}
                          onChange={e => setAcknowledged(e.target.checked)}
                        />
                        <div className="w-4 h-4 rounded border-2 border-border group-hover:border-[#7C6FA0]/50 flex items-center justify-center transition-all" />
                      </div>
                      <span className="text-xs text-muted-foreground leading-relaxed">
                        I understand the risks and confirm I'm in a secure location
                      </span>
                    </label>
                  ) : (
                    <div className="space-y-3">
                      <div
                        className="rounded-xl px-4 py-3 flex items-start gap-2"
                        style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)" }}
                      >
                        <div className="flex-1 overflow-hidden">
                          <p className="font-mono text-xs text-foreground/70 break-all leading-relaxed">
                            {showKey ? pk : (pk ? "•".repeat(40) + pk.slice(-6) : "—")}
                          </p>
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0 ml-2">
                          <button
                            onClick={() => setShowKey(!showKey)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-all"
                          >
                            {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button
                            onClick={copyKey}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-[#7C6FA0] hover:bg-[#7C6FA0]/10 transition-all"
                          >
                            {copiedKey ? <CheckCircle2 size={14} className="text-green-500" /> : <Copy size={14} />}
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground/60 text-center">
                        Write this down on paper. Store it offline in a secure location.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Change Password ── */}
              <div className={card} style={cardStyle}>
                <button
                  onClick={() => setShowChangePassword(!showChangePassword)}
                  className="w-full px-5 py-4 flex items-center gap-3 hover:bg-muted/20 transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#7C6FA0]/10 border border-[#7C6FA0]/20 flex items-center justify-center shrink-0">
                    <Lock size={16} className="text-[#7C6FA0]" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-foreground text-sm">Change Password</p>
                    <p className="text-xs text-muted-foreground">Update your wallet encryption password</p>
                  </div>
                  <ChevronRight size={14} className={`text-muted-foreground transition-transform ${showChangePassword ? "rotate-90" : ""}`} />
                </button>

                <AnimatePresence>
                  {showChangePassword && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                      style={{ borderTop: "1px solid var(--panel-divider)" }}
                    >
                      <form onSubmit={handleChangePassword} className="px-5 py-4 space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-muted-foreground mb-1.5">New password</label>
                          <input
                            type="password" className={inputCls} placeholder="Min. 8 characters"
                            value={newPassword}
                            onChange={e => { setNewPassword(e.target.value); setPwError(""); }}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-muted-foreground mb-1.5">Confirm new password</label>
                          <input
                            type="password" className={inputCls} placeholder="Repeat password"
                            value={confirmNew}
                            onChange={e => { setConfirmNew(e.target.value); setPwError(""); }}
                          />
                        </div>
                        {pwError && (
                          <p className="text-xs text-red-500 flex items-center gap-1.5">
                            <AlertTriangle size={11} /> {pwError}
                          </p>
                        )}
                        <button
                          type="submit" disabled={changingPw}
                          className="w-full py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-opacity"
                          style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)" }}
                        >
                          {changingPw ? "Updating…" : "Update Password"}
                        </button>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* ── Security Status ── */}
              <div className={card} style={cardStyle}>
                <div
                  className="px-5 py-4 flex items-center gap-3"
                  style={{ borderBottom: "1px solid var(--panel-divider)" }}
                >
                  <div className="w-9 h-9 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center shrink-0">
                    <Shield size={16} className="text-green-500" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">Security Status</p>
                    <p className="text-xs text-muted-foreground">How your wallet is protected</p>
                  </div>
                </div>
                <div className="px-5 py-4 space-y-2.5">
                  {[
                    { label: "Private key encrypted", sub: "AES-256-GCM with PBKDF2", ok: true },
                    { label: "Stored locally only",   sub: "Never sent to any server",  ok: true },
                    { label: "Session in memory",     sub: "Cleared when tab closes",   ok: true },
                    { label: "Self-custodial",        sub: "Only you hold the keys",    ok: true },
                    { label: "PIN auto-lock", sub: hasPin ? `Locks after ${LOCK_PRESETS.find(p => p.ms === lockTimeoutMs)?.label ?? "inactivity"}` : "Not configured", ok: hasPin },
                    { label: "Biometric unlock", sub: hasBiometric ? "Enabled" : "Not configured", ok: hasBiometric },
                  ].map(item => (
                    <div key={item.label} className="flex items-center gap-3">
                      {item.ok
                        ? <CheckCircle2 size={14} className="text-green-500 shrink-0" />
                        : <div className="w-3.5 h-3.5 rounded-full border-2 border-border shrink-0" />}
                      <div>
                        <p className={`text-xs font-medium ${item.ok ? "text-foreground/80" : "text-muted-foreground"}`}>{item.label}</p>
                        <p className="text-[11px] text-muted-foreground">{item.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Sign Out ── */}
              <button
                onClick={handleLogout}
                className="w-full py-3 rounded-xl border border-red-500/20 text-red-500 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-500/8 transition-all mb-2"
              >
                <LogOut size={15} /> Sign Out
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  function handleRemovePin() {
    removePin();
    toast.success("PIN removed — wallet will no longer auto-lock");
  }
}
