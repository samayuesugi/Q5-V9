import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutDashboard, ArrowDownLeft, Send } from "lucide-react";
import { useWallet } from "@/lib/walletContext";
import { AuthScreen } from "@/components/wallet/AuthScreen";
import { LockScreen } from "@/components/wallet/LockScreen";
import { WalletDashboard } from "@/components/wallet/WalletDashboard";
import { ReceivePanel } from "@/components/wallet/ReceivePanel";
import { SendPanel } from "@/components/wallet/SendPanel";
import { TxHistory } from "@/components/wallet/TxHistory";
import { usePrices } from "@/hooks/usePrices";

type Tab = "overview" | "receive" | "send";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ size: number; className?: string }> }[] = [
  { id: "overview",  label: "Overview",  icon: LayoutDashboard },
  { id: "receive",   label: "Receive",   icon: ArrowDownLeft },
  { id: "send",      label: "Send",      icon: Send },
];

const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];

export default function WalletPage() {
  const { isLoggedIn, isLocked, address, selectedChainId } = useWallet();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const { prices, loading: pricesLoading } = usePrices();

  if (!isLoggedIn || !address) return <AuthScreen />;
  if (isLocked) return <LockScreen onUnlock={() => setActiveTab("overview")} />;

  return (
    <div className="max-w-3xl mx-auto pt-6 md:pt-10 pb-20 px-4 sm:px-6 md:px-8">
      {/* ── Page header ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease }}
        className="mb-7"
      >
        <div className="flex items-center gap-3 mb-1">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-[0_0_8px_2px_rgba(74,222,128,0.5)]" />
          <span className="text-xs font-semibold text-green-400/80 uppercase tracking-wider">Connected</span>
        </div>
        <h1 className="text-3xl font-black text-foreground tracking-tight">
          Q5 <span className="text-gradient">Wallet</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">Self-custodial · 16 networks · Real-time balances</p>
      </motion.div>

      {/* ── Premium tab bar ── */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease, delay: 0.05 }}
        className="relative flex gap-0.5 p-1 rounded-2xl mb-7 overflow-hidden"
        style={{
          background: "rgba(15,12,26,0.6)",
          border: "1px solid rgba(124,111,160,0.18)",
          backdropFilter: "blur(20px)",
        }}
      >
        {/* Background shimmer */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "linear-gradient(135deg, rgba(124,111,160,0.04) 0%, transparent 60%)" }} />

        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="relative flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 z-10"
              style={{
                color: isActive ? "white" : "rgba(160,150,190,0.6)",
              }}
            >
              {isActive && (
                <motion.div
                  layoutId="wallet-tab-pill"
                  className="absolute inset-0 rounded-xl"
                  style={{
                    background: "linear-gradient(135deg, rgba(124,111,160,0.55) 0%, rgba(90,79,128,0.45) 100%)",
                    border: "1px solid rgba(124,111,160,0.4)",
                    boxShadow: "0 4px 16px rgba(124,111,160,0.25), inset 0 1px 0 rgba(255,255,255,0.08)",
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 35 }}
                />
              )}
              <Icon size={13} className="relative z-10 shrink-0" />
              <span className="relative z-10 hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </motion.div>

      {/* ── Tab content ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease }}
        >
          {activeTab === "overview" && (
            <div className="space-y-4">
              <WalletDashboard prices={prices} pricesLoading={pricesLoading} />
              <TxHistory address={address} />
            </div>
          )}
          {activeTab === "receive" && (
            <ReceivePanel address={address} chainId={selectedChainId} />
          )}
          {activeTab === "send" && (
            <SendPanel chainId={selectedChainId} prices={prices} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
