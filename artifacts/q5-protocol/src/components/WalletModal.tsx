import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X, Wallet, Copy, CheckCircle2, AlertTriangle,
  Eye, EyeOff, FlaskConical, KeyRound, Sparkles, ArrowLeft, Download,
} from "lucide-react";
import { useDemoWallet } from "@/lib/demoWallet";
import { useTheme } from "@/lib/theme";
import { createPortal } from "react-dom";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { toast } from "sonner";
import { isHex } from "viem";

interface WalletModalProps {
  open: boolean;
  onClose: () => void;
}

type Screen = "home" | "created" | "import";

function truncate(s: string, head = 10, tail = 8) {
  if (s.length <= head + tail + 3) return s;
  return `${s.slice(0, head)}…${s.slice(-tail)}`;
}

export function WalletModal({ open, onClose }: WalletModalProps) {
  const { enableDemo, setCreatedAddress } = useDemoWallet();
  const { theme } = useTheme();

  const [screen, setScreen] = useState<Screen>("home");
  const [privateKey, setPrivateKey] = useState<`0x${string}` | null>(null);
  const [address, setAddress] = useState<`0x${string}` | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);

  const [importKey, setImportKey] = useState("");
  const [showImportKey, setShowImportKey] = useState(false);
  const [importError, setImportError] = useState("");
  const [importedAddress, setImportedAddress] = useState<`0x${string}` | null>(null);

  const handleClose = () => {
    onClose();
    setTimeout(() => {
      setScreen("home");
      setShowKey(false);
      setPrivateKey(null);
      setAddress(null);
      setImportKey("");
      setImportError("");
      setImportedAddress(null);
      setShowImportKey(false);
    }, 350);
  };

  const handleCreate = () => {
    const pk = generatePrivateKey();
    const account = privateKeyToAccount(pk);
    setPrivateKey(pk);
    setAddress(account.address);
    setScreen("created");
  };

  const copy = async (text: string, type: "key" | "addr") => {
    await navigator.clipboard.writeText(text);
    if (type === "key") {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } else {
      setCopiedAddr(true);
      setTimeout(() => setCopiedAddr(false), 2000);
    }
    toast.success("Copied to clipboard");
  };

  const handleEnterApp = () => {
    if (address) {
      setCreatedAddress(address);
      handleClose();
      toast.success("Wallet connected!", { description: truncate(address) });
    }
  };

  const handleDemo = () => {
    enableDemo();
    handleClose();
    toast.success("Demo wallet activated");
  };

  const handleImportKeyChange = (val: string) => {
    setImportKey(val);
    setImportError("");
    setImportedAddress(null);
    const trimmed = val.trim();
    if (trimmed.length === 0) return;
    const hex = trimmed.startsWith("0x") ? trimmed : `0x${trimmed}`;
    if (!isHex(hex) || hex.length !== 66) {
      setImportError("Invalid private key — must be 32 bytes (64 hex chars).");
      return;
    }
    try {
      const account = privateKeyToAccount(hex as `0x${string}`);
      setImportedAddress(account.address);
    } catch {
      setImportError("Could not derive address from this key.");
    }
  };

  const handleImportConnect = () => {
    if (!importedAddress) return;
    setCreatedAddress(importedAddress);
    handleClose();
    toast.success("Wallet imported!", { description: truncate(importedAddress) });
  };

  const backdropClass = theme === "dark"
    ? "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
    : "fixed inset-0 z-50 bg-black/30 backdrop-blur-sm";

  const modalBg = theme === "dark"
    ? "linear-gradient(145deg, rgba(20, 15, 38, 0.82) 0%, rgba(10, 7, 20, 0.88) 100%)"
    : "rgba(255, 255, 255, 0.97)";

  const modalShadow = theme === "dark"
    ? "0 0 0 1px hsl(var(--primary)/0.3), 0 32px 80px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.06)"
    : "0 8px 48px rgba(0,0,0,0.14), 0 1px 3px rgba(0,0,0,0.08), 0 0 0 1px rgba(124,111,160,0.15)";

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className={backdropClass}
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.88, y: 32 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 24 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className="relative w-full max-w-[420px] rounded-2xl overflow-hidden pointer-events-auto"
              style={{ background: modalBg, backdropFilter: "blur(32px)", WebkitBackdropFilter: "blur(32px)", boxShadow: modalShadow }}
            >
              {/* Top accent line */}
              <div
                className="absolute top-0 left-0 right-0 h-px"
                style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary)/0.7), transparent)" }}
              />

              {/* Glow orb */}
              <div
                className="absolute top-0 left-1/2 -translate-x-1/2 w-56 h-28 rounded-full blur-3xl opacity-15 pointer-events-none"
                style={{ background: "hsl(var(--primary))" }}
              />

              {/* ── SCREEN: HOME ─────────────────────────────────────────── */}
              <AnimatePresence mode="wait">
                {screen === "home" && (
                  <motion.div
                    key="home"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Header */}
                    <div className="relative px-6 pt-6 pb-5 flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                          <Wallet size={18} className="text-primary" />
                        </div>
                        <div>
                          <h2 className="text-lg font-bold text-foreground leading-tight">Get Started</h2>
                          <p className="text-xs text-muted-foreground mt-0.5">Q5 Protocol · Base Chain</p>
                        </div>
                      </div>
                      <button
                        onClick={handleClose}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="px-5 pb-6 flex flex-col gap-3">
                      {/* Create Wallet — primary CTA */}
                      <motion.button
                        onClick={handleCreate}
                        whileHover={{ scale: 1.015 }}
                        whileTap={{ scale: 0.975 }}
                        className="relative w-full rounded-xl overflow-hidden group"
                        style={{
                          background: "linear-gradient(135deg, hsl(var(--primary)/0.9) 0%, hsl(var(--primary)) 100%)",
                          boxShadow: "0 4px 24px hsl(var(--primary)/0.35)",
                        }}
                      >
                        {/* Shimmer sweep */}
                        <motion.div
                          className="absolute inset-0 -skew-x-12 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                          style={{ background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.12) 50%, transparent 100%)" }}
                          animate={{ x: ["-120%", "220%"] }}
                          transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.4, ease: "easeInOut" }}
                        />
                        <div className="relative flex items-center gap-4 px-5 py-4">
                          <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                            <Sparkles size={20} className="text-white" />
                          </div>
                          <div className="text-left">
                            <div className="text-white font-bold text-base leading-tight">Create New Wallet</div>
                            <div className="text-white/70 text-xs mt-0.5">Generate a fresh wallet — no extension needed</div>
                          </div>
                        </div>
                      </motion.button>

                      {/* Divider */}
                      <div className="flex items-center gap-3 px-1">
                        <div className="flex-1 h-px bg-border/40" />
                        <span className="text-xs text-muted-foreground">or</span>
                        <div className="flex-1 h-px bg-border/40" />
                      </div>

                      {/* Import Wallet */}
                      <motion.button
                        onClick={() => setScreen("import")}
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex items-center gap-4 px-5 py-3.5 rounded-xl border border-primary/20 hover:border-primary/40 hover:bg-primary/6 transition-all duration-200 w-full text-left"
                      >
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                          <Download size={18} className="text-primary" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-foreground leading-tight">Import Existing Wallet</div>
                          <div className="text-xs text-muted-foreground mt-0.5">Connect with a private key</div>
                        </div>
                      </motion.button>

                      {/* Demo Mode */}
                      <motion.button
                        onClick={handleDemo}
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex items-center gap-4 px-5 py-3.5 rounded-xl border border-amber-400/30 hover:border-amber-400/55 hover:bg-amber-400/6 transition-all duration-200 w-full text-left"
                        data-testid="button-demo-mode"
                      >
                        <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center shrink-0">
                          <FlaskConical size={18} className="text-amber-400" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-amber-400 leading-tight">Try Demo Wallet</div>
                          <div className="text-xs text-muted-foreground mt-0.5">Explore with mock data, no real funds</div>
                        </div>
                      </motion.button>

                      <p className="text-center text-xs text-muted-foreground/60 pt-1">
                        By continuing you agree to Q5 Protocol's Terms of Service
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* ── SCREEN: CREATED ──────────────────────────────────────── */}
                {screen === "created" && privateKey && address && (
                  <motion.div
                    key="created"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Header */}
                    <div className="relative px-6 pt-6 pb-4 flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setScreen("home")}
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                        >
                          <ArrowLeft size={16} />
                        </button>
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                            <KeyRound size={15} className="text-emerald-400" />
                          </div>
                          <div>
                            <h2 className="text-base font-bold text-foreground leading-tight">Wallet Created</h2>
                            <p className="text-xs text-muted-foreground mt-0.5">Save your private key — you won't see it again</p>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={handleClose}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="px-5 pb-6 flex flex-col gap-4">
                      {/* Warning banner */}
                      <div className="flex items-start gap-3 bg-amber-400/8 border border-amber-400/25 rounded-xl px-4 py-3">
                        <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-300/90 leading-relaxed">
                          <strong>Save your private key now.</strong> Anyone with it controls your wallet. Store it offline in a safe place.
                        </p>
                      </div>

                      {/* Address */}
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Wallet Address</label>
                        <div className="flex items-center gap-2 bg-muted/40 border border-border/60 rounded-xl px-4 py-3">
                          <span className="flex-1 font-mono text-sm text-foreground break-all">{address}</span>
                          <button
                            onClick={() => copy(address, "addr")}
                            className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                          >
                            {copiedAddr ? <CheckCircle2 size={14} className="text-emerald-400" /> : <Copy size={14} />}
                          </button>
                        </div>
                      </div>

                      {/* Private key */}
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Private Key</label>
                        <div className="flex items-center gap-2 bg-muted/40 border border-border/60 rounded-xl px-4 py-3">
                          <span className="flex-1 font-mono text-sm text-foreground break-all">
                            {showKey ? privateKey : "•".repeat(32) + privateKey.slice(-6)}
                          </span>
                          <div className="shrink-0 flex items-center gap-1">
                            <button
                              onClick={() => setShowKey((v) => !v)}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                            >
                              {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                            <button
                              onClick={() => copy(privateKey, "key")}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                            >
                              {copiedKey ? <CheckCircle2 size={14} className="text-emerald-400" /> : <Copy size={14} />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Enter app */}
                      <motion.button
                        onClick={handleEnterApp}
                        whileHover={{ scale: 1.015 }}
                        whileTap={{ scale: 0.975 }}
                        className="w-full py-3.5 rounded-xl font-semibold text-sm text-white transition-all"
                        style={{
                          background: "linear-gradient(135deg, hsl(var(--primary)/0.85) 0%, hsl(var(--primary)) 100%)",
                          boxShadow: "0 4px 20px hsl(var(--primary)/0.3)",
                        }}
                      >
                        Enter App
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* ── SCREEN: IMPORT ───────────────────────────────────────── */}
                {screen === "import" && (
                  <motion.div
                    key="import"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Header */}
                    <div className="relative px-6 pt-6 pb-4 flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setScreen("home")}
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                        >
                          <ArrowLeft size={16} />
                        </button>
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                            <Download size={15} className="text-primary" />
                          </div>
                          <div>
                            <h2 className="text-base font-bold text-foreground leading-tight">Import Wallet</h2>
                            <p className="text-xs text-muted-foreground mt-0.5">Paste your private key to connect</p>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={handleClose}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="px-5 pb-6 flex flex-col gap-4">
                      {/* Security warning */}
                      <div className="flex items-start gap-3 bg-rose-500/8 border border-rose-500/20 rounded-xl px-4 py-3">
                        <AlertTriangle size={15} className="text-rose-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-rose-300/90 leading-relaxed">
                          <strong>Never share your private key.</strong> Only paste it on trusted apps — anyone with it has full access to your funds.
                        </p>
                      </div>

                      {/* Private key input */}
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Private Key</label>
                        <div
                          className="flex items-center gap-2 border rounded-xl px-4 py-3 transition-all duration-200"
                          style={{
                            background: "hsl(var(--muted)/0.4)",
                            borderColor: importError
                              ? "hsl(var(--destructive)/0.5)"
                              : importedAddress
                                ? "hsl(160 60% 45% / 0.5)"
                                : "hsl(var(--border)/0.6)",
                          }}
                        >
                          <input
                            type={showImportKey ? "text" : "password"}
                            value={importKey}
                            onChange={(e) => handleImportKeyChange(e.target.value)}
                            placeholder="0x… or 64 hex characters"
                            className="flex-1 bg-transparent font-mono text-sm text-foreground placeholder:text-muted-foreground/50 outline-none min-w-0"
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck={false}
                          />
                          <button
                            onClick={() => setShowImportKey((v) => !v)}
                            className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                          >
                            {showImportKey ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        </div>

                        {/* Error */}
                        {importError && (
                          <motion.p
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-xs text-destructive mt-1.5 flex items-center gap-1.5"
                          >
                            <AlertTriangle size={11} /> {importError}
                          </motion.p>
                        )}

                        {/* Derived address preview */}
                        {importedAddress && !importError && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-3 flex items-center gap-3 bg-emerald-500/8 border border-emerald-500/20 rounded-xl px-4 py-2.5"
                          >
                            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs text-emerald-400 font-medium">Valid key — address derived</p>
                              <p className="font-mono text-xs text-muted-foreground truncate mt-0.5">{importedAddress}</p>
                            </div>
                          </motion.div>
                        )}
                      </div>

                      {/* Connect button */}
                      <motion.button
                        onClick={handleImportConnect}
                        disabled={!importedAddress}
                        whileHover={importedAddress ? { scale: 1.015 } : {}}
                        whileTap={importedAddress ? { scale: 0.975 } : {}}
                        className="w-full py-3.5 rounded-xl font-semibold text-sm text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        style={{
                          background: "linear-gradient(135deg, hsl(var(--primary)/0.85) 0%, hsl(var(--primary)) 100%)",
                          boxShadow: importedAddress ? "0 4px 20px hsl(var(--primary)/0.3)" : "none",
                        }}
                      >
                        Connect Wallet
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
