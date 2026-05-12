import { motion } from "framer-motion";
import { Q5Logo } from "@/components/Q5Logo";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { Wallet, Shield, Zap, TrendingUp } from "lucide-react";
import { useLocation } from "wouter";

const features = [
  { icon: Shield,     label: "Non-Custodial", desc: "Your keys, your assets — always." },
  { icon: Zap,        label: "16 Networks",   desc: "EVM & non-EVM: Base, Ethereum, Solana, Arbitrum, BNB, Polygon & more." },
  { icon: TrendingUp, label: "Yield Strategies", desc: "Automated compounding returns." },
];

export default function ConnectPage() {
  const [, navigate] = useLocation();

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 overflow-hidden">
      <AnimatedBackground />

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-center gap-3 mb-10"
      >
        <Q5Logo className="w-12 h-12" />
        <span className="text-3xl font-black text-gradient tracking-tight">Q5 Protocol</span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="glass-card w-full max-w-md p-8 flex flex-col items-center text-center gap-6 border border-primary/20"
      >
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl animate-pulse" />
          <div className="relative w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
            <Wallet size={28} className="text-primary" />
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Access your wallet</h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Sign in or create your Q5 self-custodial wallet to access vaults, portfolio tracking, and governance.
          </p>
        </div>

        <button
          onClick={() => navigate("/wallet")}
          className="w-full py-3.5 rounded-xl bg-primary text-white font-semibold text-base hover:bg-primary/90 glow-primary transition-all duration-200 flex items-center justify-center gap-2"
          data-testid="button-connect-wallet-gate"
        >
          <Wallet size={18} />
          Open Q5 Wallet
        </button>

        <p className="text-xs text-muted-foreground/60">
          Self-custodial — your keys never leave your device. No extensions required.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.22, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-wrap justify-center gap-3 mt-8"
      >
        {features.map(({ icon: Icon, label, desc }) => (
          <div key={label}
            className="flex items-center gap-2 glass-card px-4 py-2 rounded-full border border-primary/15 text-sm"
          >
            <Icon size={14} className="text-primary shrink-0" />
            <span className="font-medium text-foreground">{label}</span>
            <span className="text-muted-foreground hidden sm:inline">— {desc}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
