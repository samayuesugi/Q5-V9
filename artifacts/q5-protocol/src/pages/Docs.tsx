import { motion } from "framer-motion";
import { useState } from "react";
import {
  BookOpen, ShieldCheck, Zap, HelpCircle, Code2, ArrowRight,
  ChevronDown, ChevronUp, ExternalLink, Lock, TrendingUp, Coins,
} from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CONTRACTS, CHAIN_NAME } from "@/lib/contracts";

const faqs = [
  {
    q: "What is Q5 Protocol?",
    a: "Q5 Protocol is a decentralized asset management platform built on Base Chain. It allows users to deposit crypto assets and have them managed by algorithmic strategies that automatically rebalance and optimize for yield.",
  },
  {
    q: "How do I get started?",
    a: "Connect your wallet (MetaMask, Coinbase Wallet, or any WalletConnect-compatible wallet), navigate to the Dashboard, deposit USDC, WETH, or cbBTC, and select a strategy crate to activate. You can also use Demo Mode to explore risk-free.",
  },
  {
    q: "What is a Strategy Crate?",
    a: "A Strategy Crate is a pre-built algorithmic trading strategy that manages your deposited assets. Each crate has its own risk profile, historical APY, and fee structure. Currently, the Correlation & Decoupling strategy is live on Base Sepolia.",
  },
  {
    q: "How are fees calculated?",
    a: "Q5 uses a performance fee model. Fees are only charged on profits above your high-water mark — you never pay fees on losses. The base fee is 15% for Stage 1 users, reducing as low as 8% for Stage 4 (2+ year) users.",
  },
  {
    q: "What is the Loyalty Tier system?",
    a: "The longer you stay in the protocol, the lower your performance fee: Stage 1 (0–6 months): 15%, Stage 2 (6–12 months): 12%, Stage 3 (1–2 years): 10%, Stage 4 (2+ years): 8%.",
  },
  {
    q: "Is Q5 Protocol audited?",
    a: "Q5 Protocol is currently on Base Sepolia testnet and has not yet undergone a full production audit. Before mainnet launch, a complete smart contract audit will be conducted by an independent security firm. Audit reports will be published here.",
  },
  {
    q: "What is Demo Mode?",
    a: "Demo Mode lets you explore all Q5 Protocol features with a simulated wallet — no real funds, no wallet connection required. It's perfect for testing the interface and understanding how strategies work before committing real assets.",
  },
  {
    q: "How does governance work?",
    a: "Q5 token holders can vote on protocol proposals (fee changes, new assets, strategy additions). Each Q5 token equals one vote. Proposals require 4% quorum to pass. A council of 5 Guardians are elected every 6–9 months to execute passed proposals.",
  },
  {
    q: "What chains does Q5 support?",
    a: "Q5 Protocol is currently deployed on Base Sepolia (testnet). Mainnet deployment on Base Chain is planned after audit completion. Cross-chain support for other EVM networks is on the roadmap.",
  },
  {
    q: "Can I withdraw at any time?",
    a: "Yes. There are no lock-up periods. You can withdraw your deposited assets and any accrued yield at any time. A performance fee is applied only on profits at the time of withdrawal.",
  },
];

const sections = [
  {
    icon: <Zap size={20} className="text-primary" />,
    title: "Getting Started",
    items: [
      { step: "1", text: "Connect your wallet via the top-right Connect Wallet button" },
      { step: "2", text: "Navigate to Dashboard and click Deposit" },
      { step: "3", text: "Choose USDC, WETH, or cbBTC and enter an amount" },
      { step: "4", text: "Select a Strategy Crate and click Activate" },
      { step: "5", text: "Monitor your portfolio performance in real time" },
    ],
  },
  {
    icon: <TrendingUp size={20} className="text-green-500" />,
    title: "Strategies",
    items: [
      { step: "📊", text: "Correlation & Decoupling — Medium-High risk, ~24.5% APY (LIVE)" },
      { step: "🏦", text: "Stable Yield Optimizer — Low risk, ~8.2% APY (Coming Soon)" },
      { step: "🚀", text: "Momentum Capture — High risk, ~45% APY (Coming Soon)" },
    ],
  },
  {
    icon: <Lock size={20} className="text-amber-500" />,
    title: "Security",
    items: [
      { step: "🔒", text: "Non-custodial — you always control your assets via smart contracts" },
      { step: "🛡️", text: "Audits planned by a top-tier security firm before mainnet launch" },
      { step: "⚡", text: "Emergency guardian mechanism for protocol protection" },
      { step: "📋", text: "All contract code will be open-sourced and verified on-chain" },
    ],
  },
];

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="glass-card overflow-hidden">
      <button
        className="w-full flex items-center justify-between p-5 text-left gap-4"
        onClick={() => setOpen(!open)}
      >
        <span className="font-semibold text-foreground text-sm">{q}</span>
        {open ? (
          <ChevronUp size={16} className="text-primary shrink-0" />
        ) : (
          <ChevronDown size={16} className="text-muted-foreground shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed border-t border-primary/10 pt-4">
          {a}
        </div>
      )}
    </div>
  );
}

export default function Docs() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto pt-10 pb-24 px-4 md:px-6"
    >
      {/* Header */}
      <div className="mb-12 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-6">
          <BookOpen size={15} /> Documentation
        </div>
        <h1 className="text-5xl font-black text-gradient mb-4">Q5 Protocol Docs</h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Everything you need to understand, use, and contribute to Q5 Protocol — the decentralized asset management layer on Base Chain.
        </p>
        <div className="flex gap-4 justify-center mt-6">
          <Link href="/vault">
            <Button className="bg-primary text-white glow-primary gap-2">
              Launch App <ArrowRight size={15} />
            </Button>
          </Link>
          <Button variant="outline" className="border-primary/40 text-primary hover:bg-primary/10 gap-2" asChild>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer">
              <Code2 size={15} /> GitHub
            </a>
          </Button>
        </div>
      </div>

      {/* Quick start sections */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        {sections.map((s) => (
          <div key={s.title} className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              {s.icon}
              <h3 className="font-bold text-foreground">{s.title}</h3>
            </div>
            <ul className="space-y-3">
              {s.items.map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-muted-foreground">
                  <span className="w-6 h-6 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0 mt-0.5">
                    {item.step}
                  </span>
                  {item.text}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Contract addresses */}
      <div className="glass-card p-8 mb-16">
        <div className="flex items-center gap-2 mb-6">
          <Code2 size={20} className="text-primary" />
          <h2 className="text-xl font-bold">Contract Addresses</h2>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 ml-2">
            {CHAIN_NAME} — Testnet
          </span>
        </div>
        <div className="space-y-3">
          {Object.entries(CONTRACTS).map(([name, addr]) => (
            <div key={name} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-muted/40 border border-border/40">
              <div>
                <div className="font-semibold text-sm text-foreground">{name}</div>
                <div className="font-mono text-xs text-muted-foreground mt-0.5">{addr}</div>
              </div>
              <a
                href={`https://sepolia.basescan.org/address/${addr}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-primary hover:underline shrink-0"
              >
                View on BaseScan <ExternalLink size={11} />
              </a>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-4 flex items-center gap-1.5">
          <ShieldCheck size={12} className="text-amber-500" />
          These are testnet placeholder addresses. Production addresses will be published after audit.
        </p>
      </div>

      {/* Token info */}
      <div className="glass-card p-8 mb-16">
        <div className="flex items-center gap-2 mb-6">
          <Coins size={20} className="text-primary" />
          <h2 className="text-xl font-bold">Q5 Token</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Supply", value: "100,000,000 Q5" },
            { label: "Circulating", value: "25,000,000 Q5" },
            { label: "Staked", value: "8,400,000 Q5" },
            { label: "Quorum Required", value: "4% of supply" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-primary/5 border border-primary/15 p-4 text-center">
              <div className="font-bold text-foreground text-sm">{item.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{item.label}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 p-4 rounded-xl bg-muted/40 border border-border/40 text-sm text-muted-foreground">
          Q5 tokens grant voting rights in protocol governance. 1 Q5 = 1 vote. Tokens are earned by depositing assets into strategy crates over time.
        </div>
      </div>

      {/* FAQ */}
      <div>
        <div className="flex items-center gap-2 mb-6">
          <HelpCircle size={20} className="text-primary" />
          <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <FAQItem key={i} q={faq.q} a={faq.a} />
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="mt-16 glass-card p-10 text-center border-primary/30">
        <h2 className="text-2xl font-bold mb-3 text-gradient">Ready to get started?</h2>
        <p className="text-muted-foreground mb-6">Deposit assets, activate a strategy, and let Q5 Protocol work for you.</p>
        <Link href="/vault">
          <Button className="bg-primary text-white glow-primary h-12 px-8 rounded-xl text-base gap-2">
            Launch App <ArrowRight size={16} />
          </Button>
        </Link>
      </div>
    </motion.div>
  );
}
