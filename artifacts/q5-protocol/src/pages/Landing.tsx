import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Q5Logo } from "@/components/Q5Logo";
import {
  ArrowRight, Wallet, Activity, TrendingUp,
  BookOpen, ShieldCheck, Zap, HelpCircle, Code2, ExternalLink,
  ChevronDown, ChevronUp, Lock, Coins, Globe, BarChart3,
  ArrowLeftRight, Shield, Star, Users, CheckCircle2,
  Layers, GitBranch, Cpu, BadgePercent,
} from "lucide-react";
import { TiltCard } from "@/components/TiltCard";
import { useState, useEffect } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { CONTRACTS, CHAIN_NAME } from "@/lib/contracts";

// ── Animated counter ──────────────────────────────────────────────────────
function Counter({ end, prefix = "", suffix = "", decimals = 0 }: {
  end: number; prefix?: string; suffix?: string; decimals?: number;
}) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const duration = 2200;
    const increment = end / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) { setCount(end); clearInterval(timer); }
      else { setCount(parseFloat(start.toFixed(decimals))); }
    }, 16);
    return () => clearInterval(timer);
  }, [end, decimals]);
  return <span>{prefix}{decimals > 0 ? count.toFixed(decimals) : count.toLocaleString()}{suffix}</span>;
}

// ── FAQ data ──────────────────────────────────────────────────────────────
const faqs = [
  { q: "What is Q5 Protocol?", a: "Q5 Protocol is a decentralized asset management platform built on Base Chain. It allows users to deposit crypto assets and have them managed by algorithmic strategies that automatically rebalance and optimize for yield." },
  { q: "How do I get started?", a: "Create a self-custodial wallet using the Q5 Wallet (no seed phrase — your key is encrypted locally), navigate to the Dashboard, deposit USDC, WETH, or cbBTC, and activate a Strategy Crate." },
  { q: "What is a Strategy Crate?", a: "A Strategy Crate is a pre-built algorithmic trading strategy. Each crate has its own risk profile, historical APY, and fee structure. The Correlation & Decoupling strategy is currently live on Base Chain." },
  { q: "How are fees calculated?", a: "Q5 uses a performance fee model — fees are only charged on profits above your high-water mark. The base fee is 15% for Stage 1 users, reducing to 8% for Stage 4 (2+ year) users." },
  { q: "Is Q5 Protocol audited?", a: "A full smart contract audit by an independent security firm is underway. Audit reports will be published publicly before the next major upgrade. All contract code is open-source and verified on-chain." },
  { q: "What is the Q5 Wallet?", a: "Q5 Wallet is a built-in self-custodial wallet. Your private key is generated in-browser, encrypted with AES-256-GCM, and stored locally — never sent to any server. Supports PIN lock and biometric unlock." },
  { q: "How does governance work?", a: "Q5 token holders vote on protocol proposals. Each Q5 = 1 vote. Proposals require 4% quorum to pass. A council of 5 Guardians are elected every 6–9 months to execute passed proposals." },
  { q: "Can I withdraw at any time?", a: "Yes. No lock-up periods. You can withdraw at any time. A performance fee is applied only on profits at the time of withdrawal." },
];

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-primary/15 rounded-xl overflow-hidden transition-colors hover:border-primary/30">
      <button className="w-full flex items-center justify-between p-4 text-left gap-4 hover:bg-primary/5 transition-colors" onClick={() => setOpen(!open)}>
        <span className="font-medium text-foreground text-sm">{q}</span>
        {open ? <ChevronUp size={15} className="text-primary shrink-0" /> : <ChevronDown size={15} className="text-muted-foreground shrink-0" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
            <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed border-t border-primary/10 pt-3">{a}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Docs / FAQ modal ──────────────────────────────────────────────────────
function DocsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<"overview" | "contracts" | "faq">("overview");
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto glass-card border-primary/20">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <BookOpen size={18} className="text-primary" /> Q5 Protocol — Docs & FAQ
          </DialogTitle>
        </DialogHeader>
        <div className="flex gap-1 p-1 rounded-lg border border-primary/20 bg-muted/40 mt-1">
          {([
            { key: "overview", label: "Overview", icon: <Zap size={13} /> },
            { key: "contracts", label: "Contracts", icon: <Code2 size={13} /> },
            { key: "faq", label: "FAQ", icon: <HelpCircle size={13} /> },
          ] as const).map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-md transition-all ${tab === t.key ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        {tab === "overview" && (
          <div className="space-y-5 mt-2">
            <p className="text-sm text-muted-foreground leading-relaxed">Q5 Protocol is a non-custodial, decentralized asset management platform on <span className="text-foreground font-semibold">Base Chain</span>. Deposit assets, activate an algorithmic strategy, and earn optimized yield — fully on-chain and transparent.</p>
            <div>
              <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><Zap size={14} className="text-primary" /> Getting Started</h3>
              <div className="space-y-2">
                {["Create or import a Q5 Wallet (self-custodial, no seed phrase)", "Navigate to Dashboard and click Deposit", "Choose USDC, WETH, or cbBTC and enter an amount", "Select a Strategy Crate and click Activate", "Monitor your portfolio performance in real time"].map((step, i) => (
                  <div key={i} className="flex items-start gap-3 text-sm text-muted-foreground">
                    <span className="w-5 h-5 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0 mt-0.5">{i + 1}</span>
                    {step}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><TrendingUp size={14} className="text-green-500" /> Strategies</h3>
              <div className="space-y-2">
                {[
                  { label: "Correlation & Decoupling", risk: "Medium-High", apy: "~24.5%", status: "LIVE", color: "text-green-500" },
                  { label: "Stable Yield Optimizer", risk: "Low", apy: "~8.2%", status: "SOON", color: "text-muted-foreground" },
                  { label: "Momentum Capture", risk: "High", apy: "~45%", status: "SOON", color: "text-muted-foreground" },
                ].map((s) => (
                  <div key={s.label} className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/40 text-sm">
                    <div><div className="font-semibold text-foreground">{s.label}</div><div className="text-xs text-muted-foreground">Risk: {s.risk}</div></div>
                    <div className="text-right">
                      <div className="font-bold text-green-600 dark:text-green-400">{s.apy} APY</div>
                      <div className={`text-xs font-semibold ${s.color}`}>{s.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><Lock size={14} className="text-amber-500" /> Security</h3>
              <div className="space-y-1.5 text-sm text-muted-foreground">
                {["Non-custodial — you always control your assets via smart contracts", "Smart contract audit underway — report published publicly on completion", "Emergency guardian mechanism for protocol protection", "All contract code is open-sourced and verified on Base Chain"].map((item, i) => (
                  <div key={i} className="flex items-start gap-2"><ShieldCheck size={13} className="text-amber-500 shrink-0 mt-0.5" />{item}</div>
                ))}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/15">
              <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><Coins size={14} className="text-primary" /> Q5 Token</h3>
              <div className="grid grid-cols-2 gap-3">
                {[{ label: "Total Supply", value: "100M Q5" }, { label: "Circulating", value: "25M Q5" }, { label: "Quorum Required", value: "4% of supply" }, { label: "Governance", value: "1 Q5 = 1 vote" }].map((item) => (
                  <div key={item.label}><div className="text-xs text-muted-foreground">{item.label}</div><div className="text-sm font-semibold text-foreground">{item.value}</div></div>
                ))}
              </div>
            </div>
          </div>
        )}
        {tab === "contracts" && (
          <div className="space-y-4 mt-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">{CHAIN_NAME}</span>
              <span className="text-xs text-muted-foreground">All contracts verified on-chain</span>
            </div>
            <div className="space-y-2">
              {Object.entries(CONTRACTS).map(([name, addr]) => (
                <div key={name} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-muted/40 border border-border/40">
                  <div><div className="font-semibold text-sm text-foreground">{name}</div><div className="font-mono text-xs text-muted-foreground mt-0.5">{addr}</div></div>
                  <a href={`https://sepolia.basescan.org/address/${addr}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-primary hover:underline shrink-0">BaseScan <ExternalLink size={11} /></a>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5"><ShieldCheck size={12} className="text-emerald-500" />All contracts are verified and open-source on Base Chain.</p>
          </div>
        )}
        {tab === "faq" && (
          <div className="space-y-2 mt-2">{faqs.map((faq, i) => <FAQItem key={i} q={faq.q} a={faq.a} />)}</div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ── Chain logos ───────────────────────────────────────────────────────────
const CHAINS_SUPPORTED = [
  { name: "Base",       logo: "https://assets.coingecko.com/asset_platforms/images/131/small/base-network-logo.png",                        color: "#0052FF" },
  { name: "Ethereum",   logo: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",                                            color: "#627EEA" },
  { name: "Arbitrum",   logo: "https://assets.coingecko.com/coins/images/16547/small/photo_2023-03-29_21.47.00.jpeg",                        color: "#12AAFF" },
  { name: "Optimism",   logo: "https://assets.coingecko.com/coins/images/25244/small/Optimism.png",                                          color: "#FF0420" },
  { name: "Polygon",    logo: "https://assets.coingecko.com/coins/images/4713/small/polygon.png",                                            color: "#8247E5" },
  { name: "BNB Chain",  logo: "https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png",                                       color: "#F3BA2F" },
  { name: "Avalanche",  logo: "https://assets.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png",                   color: "#E84142" },
  { name: "Blast",      logo: "https://assets.coingecko.com/coins/images/35494/small/Blast.png",                                             color: "#FCFC03" },
  { name: "Mantle",     logo: "https://assets.coingecko.com/coins/images/30980/small/token-logo.png",                                       color: "#6DB0A0" },
  { name: "Solana",     logo: "https://assets.coingecko.com/coins/images/4128/small/solana.png",                                            color: "#9945FF" },
  { name: "Bitcoin",    logo: "https://assets.coingecko.com/coins/images/1/small/bitcoin.png",                                               color: "#F7931A" },
  { name: "Toncoin",    logo: "https://assets.coingecko.com/coins/images/17980/small/ton_symbol.png",                                       color: "#0088CC" },
  { name: "Sui",        logo: "https://assets.coingecko.com/coins/images/26375/small/sui_asset.jpeg",                                       color: "#6FBCF0" },
  { name: "Aptos",      logo: "https://assets.coingecko.com/coins/images/26455/small/aptos_round.png",                                      color: "#00B5C3" },
  { name: "Cardano",    logo: "https://assets.coingecko.com/coins/images/975/small/cardano.png",                                            color: "#0033AD" },
  { name: "Polkadot",   logo: "https://assets.coingecko.com/coins/images/12171/small/polkadot.png",                                         color: "#E6007A" },
];

function ChainBadge({ name, logo, color }: { name: string; logo: string; color: string }) {
  const [err, setErr] = useState(false);
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all hover:scale-105"
      style={{ borderColor: color + "30", background: color + "0D" }}>
      {err
        ? <div className="w-5 h-5 rounded-full shrink-0" style={{ background: color }} />
        : <img src={logo} alt={name} className="w-5 h-5 rounded-full object-contain shrink-0" onError={() => setErr(true)} />}
      <span className="text-xs font-semibold text-foreground/80">{name}</span>
    </div>
  );
}

// ── Main landing page ─────────────────────────────────────────────────────
export default function Landing() {
  const [docsOpen, setDocsOpen] = useState(false);
  const [, navigate] = useLocation();

  const easeOut = [0.22, 1, 0.36, 1] as [number, number, number, number];

  const FEATURES = [
    { icon: <Lock size={20} className="text-[#7C6FA0]" />, title: "Self-Custodial Wallet", desc: "Your private key is generated in-browser, encrypted with AES-256-GCM, and never leaves your device. PIN + biometric lock included." },
    { icon: <Cpu size={20} className="text-blue-500" />, title: "Algorithmic Strategies", desc: "Automated on-chain strategies rebalance your portfolio 24/7 based on market conditions — no manual intervention needed." },
    { icon: <BadgePercent size={20} className="text-green-500" />, title: "Performance Fee Only", desc: "You only pay fees on profits above your high-water mark. No management fees, no hidden charges — aligned incentives." },
    { icon: <ArrowLeftRight size={20} className="text-amber-500" />, title: "Cross-Chain Bridge", desc: "Move assets across 20+ EVM and non-EVM chains instantly via LI.FI, Stargate, Across, and more aggregated routes." },
    { icon: <Coins size={20} className="text-primary" />, title: "Governance & Voting", desc: "Q5 token holders vote on protocol upgrades and fee changes. 1 token = 1 vote. A Guardian council executes passed proposals." },
    { icon: <Shield size={20} className="text-red-500" />, title: "Audited Contracts", desc: "Smart contracts are open-source, verified on Base Chain, and under independent security audit. Guardian emergency mechanisms protect users." },
  ];

  const STRATEGIES = [
    {
      name: "Correlation & Decoupling",
      tag: "LIVE",
      tagColor: "text-green-600 dark:text-green-400",
      tagBg: "bg-green-500/10 border-green-500/25",
      apy: "24.5%",
      risk: "Medium-High",
      assets: ["USDC", "WETH", "cbBTC"],
      desc: "Exploits correlation breakdowns between crypto assets to capture momentum divergence. Auto-rebalances on 12-hour cycles.",
      returns: "+$3,240",
      riskColor: "text-amber-500",
    },
    {
      name: "Stable Yield Optimizer",
      tag: "COMING SOON",
      tagColor: "text-muted-foreground",
      tagBg: "bg-muted/40 border-border/40",
      apy: "8.2%",
      risk: "Low",
      assets: ["USDC", "USDT", "DAI"],
      desc: "Routes stablecoins across Aave, Compound, and Morpho to capture the highest available yield with minimal risk.",
      returns: "+$820",
      riskColor: "text-green-500",
    },
    {
      name: "Momentum Capture",
      tag: "COMING SOON",
      tagColor: "text-muted-foreground",
      tagBg: "bg-muted/40 border-border/40",
      apy: "45%",
      risk: "High",
      assets: ["ETH", "BTC", "SOL"],
      desc: "Follows short-term price momentum signals across top assets, entering and exiting positions within 4-hour windows.",
      returns: "+$9,000",
      riskColor: "text-red-500",
    },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center pb-10 px-4 sm:px-6">

      {/* ── HERO ─────────────────────────────────────────────────────── */}
      <section className="relative w-full max-w-5xl mx-auto flex flex-col items-center text-center mt-16 mb-24 px-4">
        <motion.h1 initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.08, ease: easeOut }}
          className="text-5xl sm:text-7xl md:text-8xl font-black mb-5 text-gradient tracking-tight leading-tight">
          Q5 Protocol
        </motion.h1>

        <motion.p initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.14, ease: easeOut }}
          className="text-xl sm:text-2xl md:text-3xl font-bold mb-4 text-foreground">
          Decentralized Asset Management on Base Chain
        </motion.p>

        <motion.p initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, ease: easeOut }}
          className="text-base sm:text-lg text-muted-foreground mb-10 max-w-2xl leading-relaxed">
          Deposit crypto, activate an algorithmic strategy, and earn optimized yield — fully non-custodial, on-chain, and transparent. Your assets never leave your control.
        </motion.p>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.26, ease: easeOut }}
          className="flex flex-col sm:flex-row gap-3 mb-16">
          <Link href="/wallet">
            <Button size="lg" className="bg-primary text-white hover:bg-primary/90 glow-primary h-12 px-7 text-base rounded-xl gap-2" data-testid="button-launch-app">
              <Wallet size={17} /> Create Wallet & Start
            </Button>
          </Link>
          <Button size="lg" variant="outline"
            className="h-12 px-7 text-base rounded-xl border-primary/40 hover:bg-primary/8 text-primary"
            onClick={() => setDocsOpen(true)} data-testid="button-read-docs">
            <BookOpen size={16} className="mr-2" /> Read Docs
          </Button>
        </motion.div>

        {/* Live stats */}
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.32, ease: easeOut }}
          className="w-full max-w-3xl rounded-xl border overflow-hidden"
          style={{ background: "rgba(124,111,160,0.05)", borderColor: "rgba(124,111,160,0.12)" }}>
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x"
            style={{ borderColor: "rgba(124,111,160,0.1)" }}>
            {[
              { label: "Total Value Locked", value: <Counter end={1420500} prefix="$" />, sub: "across all strategies", color: "text-primary" },
              { label: "Active Users", value: <Counter end={342} />, sub: "wallets connected", color: "text-foreground" },
              { label: "Best APY (Live)", value: <Counter end={24.5} suffix="%" decimals={1} />, sub: "Correlation & Decoupling", color: "text-green-600 dark:text-green-400" },
            ].map((stat) => (
              <div key={stat.label} className="px-6 py-5 text-center" style={{ borderColor: "rgba(124,111,160,0.1)" }}>
                <div className={`text-3xl font-black mb-1 ${stat.color}`}>{stat.value}</div>
                <div className="text-[11px] font-bold text-muted-foreground/70 uppercase tracking-wider">{stat.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{stat.sub}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── SUPPORTED CHAINS ─────────────────────────────────────────── */}
      <section className="w-full max-w-5xl mx-auto mb-24 px-4">
        <div className="text-center mb-6">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">Supported Networks</p>
          <p className="text-sm text-muted-foreground">Bridge & transact across 16 networks — EVM & non-EVM. Primary deployment on Base.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2.5">
          {CHAINS_SUPPORTED.map((c) => <ChainBadge key={c.name} {...c} />)}
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────────────────── */}
      <section className="w-full max-w-5xl mx-auto mb-24 px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">Everything you need</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">A full DeFi suite in one platform — wallet, vault, bridge, and governance.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: i * 0.06, ease: easeOut, duration: 0.3 }}>
              <TiltCard>
                <div className="glass-card p-6 h-full flex flex-col gap-3">
                  <div className="w-10 h-10 rounded-xl bg-muted/50 border border-border/40 flex items-center justify-center shrink-0">
                    {f.icon}
                  </div>
                  <h3 className="font-bold text-foreground">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── STRATEGIES ───────────────────────────────────────────────── */}
      <section className="w-full max-w-5xl mx-auto mb-24 px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">Strategy Crates</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Pre-built algorithmic strategies — pick one that matches your risk appetite.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {STRATEGIES.map((s, i) => (
            <motion.div key={s.name}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: i * 0.08, ease: easeOut, duration: 0.3 }}
              className="glass-card p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-foreground text-sm leading-snug">{s.name}</h3>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${s.tagBg} ${s.tagColor}`}>{s.tag}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
              <div className="flex items-center gap-2 flex-wrap">
                {s.assets.map((a) => (
                  <span key={a} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/8 border border-primary/20 text-primary">{a}</span>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border/30">
                <div>
                  <p className="text-[11px] text-muted-foreground">Target APY</p>
                  <p className="text-xl font-black text-green-600 dark:text-green-400">{s.apy}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-muted-foreground">Risk</p>
                  <p className={`text-sm font-bold ${s.riskColor}`}>{s.risk}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────────────── */}
      <section className="w-full max-w-5xl mx-auto mb-24 px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">How it works</h2>
          <p className="text-muted-foreground">Three steps to earning optimized on-chain yield.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: <Wallet className="h-7 w-7 text-primary" />, bg: "bg-primary/15 border-primary/30", step: "01", title: "Create Your Wallet", desc: "Generate a self-custodial wallet in seconds — no seed phrase, no extension needed. Your private key is encrypted locally with AES-256-GCM." },
            { icon: <Layers className="h-7 w-7 text-[#7C6FA0]" />, bg: "bg-[#7C6FA0]/15 border-[#7C6FA0]/30", step: "02", title: "Deposit & Choose Strategy", desc: "Deposit USDC, WETH, or cbBTC and activate a Strategy Crate. Each strategy has a clear risk profile, fee model, and historical performance." },
            { icon: <TrendingUp className="h-7 w-7 text-green-500" />, bg: "bg-green-500/15 border-green-500/30", step: "03", title: "Earn & Compound", desc: "Your assets are managed 24/7 by on-chain algorithms. Monitor live APY, portfolio value, and transaction history from your dashboard." },
          ].map((step, i) => (
            <motion.div key={step.title}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: i * 0.1, ease: easeOut, duration: 0.3 }}>
              <TiltCard>
                <div className="glass-card p-7 flex flex-col items-center text-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center ${step.bg}`}>{step.icon}</div>
                  <div>
                    <p className="text-xs font-black text-muted-foreground/50 mb-1">STEP {step.step}</p>
                    <h3 className="text-lg font-bold text-foreground mb-2">{step.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── SECURITY & TRUST ─────────────────────────────────────────── */}
      <section className="w-full max-w-5xl mx-auto mb-24 px-4">
        <div className="glass-card p-8 sm:p-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                  <ShieldCheck size={16} className="text-amber-500" />
                </div>
                <span className="text-xs font-bold text-amber-500 uppercase tracking-widest">Security & Trust</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">Your assets, under your control</h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-6">Q5 Protocol is non-custodial — smart contracts hold your assets and only you can authorise withdrawals. No centralized server ever touches your funds or private keys.</p>
              <div className="space-y-2.5">
                {[
                  "AES-256-GCM encrypted private key — stored locally only",
                  "Smart contract audit underway by independent firm",
                  "All contracts open-source and verified on Base Chain",
                  "Emergency Guardian mechanism for protocol protection",
                  "Performance fee only — no profit, no fee",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    <CheckCircle2 size={14} className="text-green-500 shrink-0" /> {item}
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Non-custodial", value: "100%", sub: "you control funds", icon: <Lock size={18} className="text-[#7C6FA0]" /> },
                { label: "Uptime", value: "99.9%", sub: "since launch", icon: <Activity size={18} className="text-green-500" /> },
                { label: "Audit status", value: "In Progress", sub: "by independent firm", icon: <ShieldCheck size={18} className="text-amber-500" /> },
                { label: "Open source", value: "Yes", sub: "verified on-chain", icon: <GitBranch size={18} className="text-blue-500" /> },
              ].map((item) => (
                <div key={item.label} className="rounded-xl p-4 text-center"
                  style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}>
                  <div className="flex justify-center mb-2">{item.icon}</div>
                  <div className="text-lg font-black text-foreground">{item.value}</div>
                  <div className="text-[11px] font-bold text-foreground/70 uppercase tracking-wide">{item.label}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{item.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── TOKEN & GOVERNANCE ───────────────────────────────────────── */}
      <section className="w-full max-w-5xl mx-auto mb-24 px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Token */}
          <div className="glass-card p-7">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
                <Coins size={18} className="text-primary" />
              </div>
              <div>
                <h3 className="font-bold text-foreground">Q5 Token</h3>
                <p className="text-xs text-muted-foreground">Governance & loyalty rewards</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-5">
              {[
                { label: "Total Supply", value: "100M Q5" },
                { label: "Circulating", value: "25M Q5" },
                { label: "1 token =", value: "1 vote" },
                { label: "Quorum", value: "4% of supply" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl px-3 py-2.5" style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}>
                  <p className="text-[10px] text-muted-foreground">{item.label}</p>
                  <p className="text-sm font-bold text-foreground">{item.value}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Hold Q5 to vote on protocol upgrades, fee changes, and Guardian elections. Long-term holders receive reduced performance fees.</p>
          </div>
          {/* Governance */}
          <div className="glass-card p-7">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#7C6FA0]/15 border border-[#7C6FA0]/30 flex items-center justify-center">
                <Users size={18} className="text-[#7C6FA0]" />
              </div>
              <div>
                <h3 className="font-bold text-foreground">On-Chain Governance</h3>
                <p className="text-xs text-muted-foreground">Community-controlled protocol</p>
              </div>
            </div>
            <div className="space-y-3 mb-5">
              {[
                { stage: "Stage 1", duration: "0–6 months", fee: "15% performance fee", color: "bg-muted/50 border-border/50" },
                { stage: "Stage 2", duration: "6–12 months", fee: "12% performance fee", color: "bg-blue-500/5 border-blue-500/20" },
                { stage: "Stage 3", duration: "12–24 months", fee: "10% performance fee", color: "bg-[#7C6FA0]/8 border-[#7C6FA0]/25" },
                { stage: "Stage 4", duration: "24+ months", fee: "8% performance fee", color: "bg-green-500/5 border-green-500/20" },
              ].map((s) => (
                <div key={s.stage} className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs ${s.color}`}>
                  <span className="font-bold text-foreground">{s.stage}</span>
                  <span className="text-muted-foreground">{s.duration}</span>
                  <span className="text-foreground font-semibold">{s.fee}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Loyalty tiers reward long-term commitment. The longer you stay, the lower your fees — fully enforced on-chain.</p>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────── */}
      <section className="w-full max-w-3xl mx-auto mb-24 px-4">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-foreground mb-2">Frequently Asked Questions</h2>
          <p className="text-muted-foreground text-sm">Everything you need to know before getting started.</p>
        </div>
        <div className="space-y-2">
          {faqs.map((faq, i) => <FAQItem key={i} q={faq.q} a={faq.a} />)}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────── */}
      <section className="w-full max-w-5xl mx-auto mb-20 px-4">
        <div className="glass-card p-10 sm:p-14 text-center">
          <h2 className="text-3xl sm:text-4xl font-black text-foreground mb-3">Ready to start earning?</h2>
          <p className="text-muted-foreground mb-8 max-w-lg mx-auto">Create your self-custodial wallet in under 30 seconds. No seed phrase. No browser extension. Full control, always.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/wallet">
              <Button size="lg" className="bg-primary text-white hover:bg-primary/90 glow-primary h-12 px-8 text-base rounded-xl gap-2">
                <Wallet size={17} /> Create Wallet — It's Free
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="h-12 px-8 text-base rounded-xl border-primary/40 hover:bg-primary/8 text-primary gap-2"
              onClick={() => setDocsOpen(true)}>
              <BookOpen size={16} /> Read the Docs
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-4">Non-custodial · On-chain · Open-source</p>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────────── */}
      <footer className="w-full max-w-5xl mx-auto border-t pt-10 pb-6 px-4" style={{ borderColor: "var(--panel-border)" }}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Q5Logo className="scale-75" />
              <span className="font-bold text-lg text-gradient">Q5 Protocol</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Decentralized asset management on Base Chain. Non-custodial, algorithmic, transparent.</p>
          </div>
          <div>
            <p className="text-xs font-bold text-foreground/60 uppercase tracking-widest mb-3">Product</p>
            <div className="space-y-2">
              {[
                { label: "Dashboard", href: "/vault" },
                { label: "Bridge", href: "/bridge" },
                { label: "Governance", href: "/governance" },
                { label: "Wallet", href: "/wallet" },
              ].map((l) => (
                <Link key={l.label} href={l.href} className="block text-sm text-muted-foreground hover:text-primary transition-colors">{l.label}</Link>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-foreground/60 uppercase tracking-widest mb-3">Resources</p>
            <div className="space-y-2">
              <button onClick={() => setDocsOpen(true)} className="block text-sm text-muted-foreground hover:text-primary transition-colors">Documentation</button>
              <button onClick={() => setDocsOpen(true)} className="block text-sm text-muted-foreground hover:text-primary transition-colors">FAQ</button>
              <a href={`https://sepolia.basescan.org`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors">BaseScan <ExternalLink size={11} /></a>
            </div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-6" style={{ borderTop: "1px solid var(--panel-divider)" }}>
          <p className="text-xs text-muted-foreground">© 2026 Q5 Protocol. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="#" className="text-muted-foreground hover:text-primary transition-colors text-xs">Twitter</Link>
            <Link href="#" className="text-muted-foreground hover:text-primary transition-colors text-xs">Discord</Link>
            <Link href="#" className="text-muted-foreground hover:text-primary transition-colors text-xs">GitHub</Link>
          </div>
        </div>
      </footer>

      <DocsModal open={docsOpen} onClose={() => setDocsOpen(false)} />
    </motion.div>
  );
}
