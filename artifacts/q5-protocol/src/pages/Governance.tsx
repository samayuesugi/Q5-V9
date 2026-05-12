import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Scale, Users, CheckCircle2, XCircle, Clock, TrendingUp, Coins,
  ShieldCheck, Wallet, FlaskConical, Plus, AlertTriangle, ChevronDown,
  ThumbsUp, ThumbsDown, Loader2, Target,
} from "lucide-react";
import { useWallet } from "@/lib/walletContext";
import { toast } from "sonner";

const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];

/* ─── Types ─────────────────────────────────────────────────── */
type ProposalStatus = "ACTIVE" | "PASSED" | "FAILED";

interface Proposal {
  id: string;
  title: string;
  desc: string;
  forVotes: number;
  againstVotes: number;
  endsIn: string;
  status: ProposalStatus;
  category: string;
  quorumRequired: number;
}

/* ─── Mock data ──────────────────────────────────────────────── */
const QUORUM = 1_000_000; // 4% of 25M circulating

const initialProposals: Proposal[] = [
  {
    id: "Q5IP-15",
    title: "Add cbBTC as Supported Asset",
    desc: "Integrating Coinbase Wrapped BTC (cbBTC) as a primary deposit asset for the Correlation & Decoupling strategy, opening up native BTC liquidity on Base Chain. This expands the protocol's asset universe and enables hedged BTC exposure without bridge risk.",
    forVotes: 4_100_000,
    againstVotes: 12_000,
    endsIn: "4d 12h",
    status: "ACTIVE",
    category: "Protocol",
    quorumRequired: QUORUM,
  },
  {
    id: "Q5IP-14",
    title: "Adjust Performance Fee to 12%",
    desc: "Proposal to reduce the baseline performance fee from 15% to 12% for all Stage 1 users to increase competitiveness against newer protocols while maintaining protocol sustainability and treasury runway.",
    forVotes: 2_400_000,
    againstVotes: 450_000,
    endsIn: "2d 4h",
    status: "ACTIVE",
    category: "Economics",
    quorumRequired: QUORUM,
  },
  {
    id: "Q5IP-13",
    title: "Guardian Term Extended to 9 Months",
    desc: "Extend the guardian election cycle from 6 months to 9 months to improve operational continuity and reduce governance overhead during volatile market periods.",
    forVotes: 1_800_000,
    againstVotes: 900_000,
    endsIn: "Ended",
    status: "PASSED",
    category: "Governance",
    quorumRequired: QUORUM,
  },
  {
    id: "Q5IP-12",
    title: "Treasury Diversification — 5% to stETH",
    desc: "Allocate 5% of the protocol treasury into Lido stETH to generate baseline yield on idle assets and reduce single-asset concentration risk.",
    forVotes: 600_000,
    againstVotes: 1_400_000,
    endsIn: "Ended",
    status: "FAILED",
    category: "Risk",
    quorumRequired: QUORUM,
  },
];

const guardians = [
  { addr: "0x7F...3B92", label: "G1", votes: "1.2M", color: "#7C6FA0" },
  { addr: "0x1A...8C44", label: "G2", votes: "980K",  color: "#6B7A3A" },
  { addr: "0x9D...2F11", label: "G3", votes: "840K",  color: "#3B7A6B" },
  { addr: "0x4C...E7A8", label: "G4", votes: "770K",  color: "#7A3B6B" },
  { addr: "0x22...5D6F", label: "G5", votes: "620K",  color: "#7A6B3B" },
];

const CATEGORIES = ["Economics", "Protocol", "Governance", "Risk", "Strategy"];
const VOTING_PERIODS = ["3 days", "5 days", "7 days", "14 days"];

/* ─── Helpers ────────────────────────────────────────────────── */
const categoryStyle: Record<string, string> = {
  Economics: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  Protocol:  "bg-blue-500/10  text-blue-600  dark:text-blue-400  border-blue-500/20",
  Governance:"bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
  Risk:      "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  Strategy:  "bg-green-500/10  text-green-600  dark:text-green-400  border-green-500/20",
};

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

/* ─── Sub-components ─────────────────────────────────────────── */
function CategoryBadge({ cat }: { cat: string }) {
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${categoryStyle[cat] ?? "bg-muted text-muted-foreground border-border"}`}>
      {cat}
    </span>
  );
}

function StatusBadge({ status }: { status: ProposalStatus }) {
  if (status === "ACTIVE") return (
    <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 uppercase tracking-wide">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" /> Live
    </span>
  );
  if (status === "PASSED") return (
    <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 uppercase tracking-wide">
      <ShieldCheck size={10} /> Passed
    </span>
  );
  return (
    <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 uppercase tracking-wide">
      <XCircle size={10} /> Failed
    </span>
  );
}

function AnimatedBar({ pct, color, delay = 0 }: { pct: number; color: string; delay?: number }) {
  return (
    <motion.div
      className={`h-full rounded-full ${color}`}
      initial={{ width: 0 }}
      animate={{ width: `${pct}%` }}
      transition={{ duration: 0.9, ease, delay }}
    />
  );
}

function VoteProgress({ forVotes, againstVotes, quorumRequired }: { forVotes: number; againstVotes: number; quorumRequired: number }) {
  const total   = forVotes + againstVotes;
  const forPct  = total === 0 ? 0 : Math.round((forVotes / total) * 100);
  const agtPct  = 100 - forPct;
  const quorumPct = Math.min(100, Math.round((total / quorumRequired) * 100));
  const quorumMet = total >= quorumRequired;

  return (
    <div className="space-y-3">
      {/* For / Against row */}
      <div className="flex justify-between text-xs font-semibold">
        <span className="flex items-center gap-1.5 text-emerald-500">
          <CheckCircle2 size={11} /> For — {fmt(forVotes)} ({forPct}%)
        </span>
        <span className="flex items-center gap-1.5 text-rose-500">
          Against — {fmt(againstVotes)} ({agtPct}%) <XCircle size={11} />
        </span>
      </div>

      {/* Vote split bar */}
      <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-muted/60">
        <motion.div
          className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
          initial={{ width: 0 }}
          animate={{ width: `${forPct}%` }}
          transition={{ duration: 0.8, ease }}
        />
        <motion.div
          className="h-full bg-gradient-to-r from-rose-400 to-rose-500"
          initial={{ width: 0 }}
          animate={{ width: `${agtPct}%` }}
          transition={{ duration: 0.8, ease, delay: 0.05 }}
        />
      </div>

      {/* Quorum bar */}
      <div>
        <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1.5">
          <span className="flex items-center gap-1">
            <Target size={9} /> Quorum {quorumPct}% reached
          </span>
          <span className={quorumMet ? "text-emerald-500 font-semibold" : ""}>
            {quorumMet ? "✓ Quorum met" : `Need ${fmt(Math.max(0, quorumRequired - total))} more votes`}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full overflow-hidden bg-muted/60">
          <motion.div
            className={`h-full rounded-full ${quorumMet ? "bg-emerald-500" : "bg-primary/60"}`}
            initial={{ width: 0 }}
            animate={{ width: `${quorumPct}%` }}
            transition={{ duration: 0.9, ease, delay: 0.15 }}
          />
        </div>
      </div>
    </div>
  );
}

/* ─── Vote Confirmation Modal ────────────────────────────────── */
function VoteModal({
  proposal,
  direction,
  onConfirm,
  onCancel,
}: {
  proposal: Proposal;
  direction: "for" | "against";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const isFor = direction === "for";

  const handleConfirm = async () => {
    setConfirming(true);
    await new Promise(r => setTimeout(r, 900));
    setConfirming(false);
    onConfirm();
  };

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Backdrop */}
      <motion.div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      />

      {/* Modal */}
      <motion.div
        className="relative w-full max-w-md rounded-2xl overflow-hidden"
        style={{
          background: "var(--modal-bg)",
          border: `1px solid ${isFor ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
          boxShadow: isFor
            ? "0 8px 40px rgba(16,185,129,0.15)"
            : "0 8px 40px rgba(239,68,68,0.15)",
        }}
        initial={{ scale: 0.94, y: 16, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, y: 16, opacity: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
      >
        {/* Top accent */}
        <div className={`h-1 w-full ${isFor ? "bg-gradient-to-r from-emerald-500 to-emerald-400" : "bg-gradient-to-r from-rose-500 to-rose-400"}`} />

        <div className="p-7">
          {/* Icon */}
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-5 mx-auto ${isFor ? "bg-emerald-500/10 border border-emerald-500/20" : "bg-rose-500/10 border border-rose-500/20"}`}>
            {isFor
              ? <ThumbsUp size={24} className="text-emerald-500" />
              : <ThumbsDown size={24} className="text-rose-500" />}
          </div>

          <h2 className="text-xl font-bold text-foreground text-center mb-1">
            Confirm Vote {isFor ? "For" : "Against"}
          </h2>
          <p className="text-xs text-muted-foreground text-center mb-6">This vote will be recorded on-chain and cannot be changed.</p>

          {/* Proposal summary */}
          <div className="rounded-xl p-4 mb-6" style={{ background: "var(--input-bg)", border: "1px solid var(--panel-border)" }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-mono font-bold text-primary">{proposal.id}</span>
              <CategoryBadge cat={proposal.category} />
            </div>
            <p className="text-sm font-semibold text-foreground leading-snug">{proposal.title}</p>
          </div>

          {/* Disclaimer */}
          <div className="flex items-start gap-2.5 rounded-xl p-3.5 mb-6 bg-amber-500/6 border border-amber-500/15">
            <AlertTriangle size={13} className="text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              Votes are weighted by your Q5 token balance at the time of casting. Make sure your tokens are unstaked to maximise voting power.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              disabled={confirming}
              className="flex-1 h-11 rounded-xl border text-sm font-semibold text-muted-foreground hover:text-foreground transition-all"
              style={{ border: "1px solid var(--panel-border)" }}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={confirming}
              className={`flex-1 h-11 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-all ${isFor ? "bg-emerald-500 hover:bg-emerald-600" : "bg-rose-500 hover:bg-rose-600"}`}
              style={{ boxShadow: isFor ? "0 4px 20px rgba(16,185,129,0.4)" : "0 4px 20px rgba(239,68,68,0.4)" }}
            >
              {confirming ? <Loader2 size={16} className="animate-spin" /> : isFor ? <ThumbsUp size={15} /> : <ThumbsDown size={15} />}
              {confirming ? "Submitting…" : `Vote ${isFor ? "For" : "Against"}`}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Proposal Card ──────────────────────────────────────────── */
function ProposalCard({
  proposal,
  myVote,
  onVoteClick,
}: {
  proposal: Proposal;
  myVote?: "for" | "against";
  onVoteClick: (id: string, dir: "for" | "against") => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isActive = proposal.status === "ACTIVE";

  return (
    <motion.div
      layout
      className="rounded-2xl overflow-hidden"
      style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease }}
    >
      {/* Top accent line */}
      <div className={`h-[3px] w-full ${isActive ? "bg-gradient-to-r from-primary via-primary/60 to-secondary" : proposal.status === "PASSED" ? "bg-primary/40" : "bg-rose-500/30"}`} />

      <div className="p-5 sm:p-6">
        {/* Header row */}
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono font-bold text-primary bg-primary/8 px-2 py-0.5 rounded-lg border border-primary/15">{proposal.id}</span>
            <CategoryBadge cat={proposal.category} />
          </div>
          <StatusBadge status={proposal.status} />
        </div>

        {/* Title */}
        <h3 className="text-base font-bold text-foreground mb-2 leading-snug">{proposal.title}</h3>

        {/* Description — expandable */}
        <div className="mb-5">
          <p className={`text-sm text-muted-foreground leading-relaxed ${expanded ? "" : "line-clamp-2"}`}>
            {proposal.desc}
          </p>
          <button
            onClick={() => setExpanded(e => !e)}
            className="flex items-center gap-1 text-[11px] text-primary/70 hover:text-primary mt-1.5 transition-colors font-medium"
          >
            {expanded ? "Show less" : "Read more"}
            <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown size={11} />
            </motion.div>
          </button>
        </div>

        {/* Vote progress */}
        <VoteProgress
          forVotes={myVote === "for" ? proposal.forVotes + 50000 : proposal.forVotes}
          againstVotes={myVote === "against" ? proposal.againstVotes + 50000 : proposal.againstVotes}
          quorumRequired={proposal.quorumRequired}
        />

        {/* Vote buttons (active only) */}
        {isActive && (
          <div className="flex flex-col sm:flex-row gap-2.5 mt-5">
            <button
              onClick={() => !myVote && onVoteClick(proposal.id, "for")}
              disabled={!!myVote}
              className={`flex-1 h-11 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200 border ${
                myVote === "for"
                  ? "bg-emerald-500 text-white border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.35)]"
                  : myVote
                  ? "opacity-35 cursor-not-allowed border-border text-muted-foreground"
                  : "bg-emerald-500/8 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15 hover:border-emerald-500/50"
              }`}
            >
              <CheckCircle2 size={15} />
              {myVote === "for" ? "Voted For" : "Vote For"}
            </button>
            <button
              onClick={() => !myVote && onVoteClick(proposal.id, "against")}
              disabled={!!myVote}
              className={`flex-1 h-11 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200 border ${
                myVote === "against"
                  ? "bg-rose-500 text-white border-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.35)]"
                  : myVote
                  ? "opacity-35 cursor-not-allowed border-border text-muted-foreground"
                  : "bg-rose-500/8 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/15 hover:border-rose-500/50"
              }`}
            >
              <XCircle size={15} />
              {myVote === "against" ? "Voted Against" : "Vote Against"}
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-4">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock size={11} />
            {isActive ? `Ends in ${proposal.endsIn}` : proposal.endsIn}
          </span>
          {myVote && (
            <span className={`text-xs font-semibold flex items-center gap-1 ${myVote === "for" ? "text-emerald-500" : "text-rose-500"}`}>
              {myVote === "for" ? <ThumbsUp size={11} /> : <ThumbsDown size={11} />}
              Your vote recorded
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Create Proposal Modal ──────────────────────────────────── */
function CreateProposalModal({ open, onClose, onSubmit }: {
  open: boolean;
  onClose: () => void;
  onSubmit: (p: Proposal) => void;
}) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("Protocol");
  const [period, setPeriod] = useState("7 days");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !desc.trim()) { toast.error("Please fill in all fields"); return; }
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1200));
    setSubmitting(false);
    const newP: Proposal = {
      id: `Q5IP-${16 + Math.floor(Math.random() * 10)}`,
      title: title.trim(),
      desc: desc.trim(),
      forVotes: 0,
      againstVotes: 0,
      endsIn: period,
      status: "ACTIVE",
      category,
      quorumRequired: QUORUM,
    };
    onSubmit(newP);
    toast.success("Proposal submitted!", { description: `${newP.id} is now live for voting.` });
    setTitle(""); setDesc(""); onClose();
  };

  const inputCls = "w-full px-4 py-2.5 rounded-xl text-sm focus:outline-none transition-all text-foreground placeholder:text-muted-foreground focus:border-[#7C6FA0]/60 bg-[var(--input-bg)] border border-[var(--input-border)]";

  if (!open) return null;

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    >
      <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        className="relative w-full max-w-lg rounded-2xl overflow-hidden"
        style={{ background: "var(--modal-bg)", border: "1px solid var(--modal-border)" }}
        initial={{ scale: 0.94, y: 16, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, y: 16, opacity: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
      >
        <div className="h-[3px] w-full bg-gradient-to-r from-primary to-secondary" />
        <div className="p-6 sm:p-7">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Plus size={18} className="text-primary" />
            </div>
            <div>
              <h2 className="font-bold text-foreground text-lg">Create Proposal</h2>
              <p className="text-xs text-muted-foreground">Submit for Q5 token holders to vote on</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Title</label>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Reduce Stage 1 fee to 12%" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Description</label>
              <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Describe your proposal — motivation, technical spec, expected impact…" rows={4}
                className={`${inputCls} resize-none`} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Category</label>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map(c => (
                    <button key={c} onClick={() => setCategory(c)}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-full border transition-all uppercase tracking-wide ${category === c ? "bg-primary text-white border-primary" : "border-primary/25 text-muted-foreground hover:border-primary/50 hover:text-foreground"}`}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Voting Period</label>
                <div className="flex flex-col gap-1.5">
                  {VOTING_PERIODS.map(p => (
                    <button key={p} onClick={() => setPeriod(p)}
                      className={`px-3 py-1.5 text-xs rounded-xl border transition-all text-left font-semibold ${period === p ? "bg-primary text-white border-primary" : "border-primary/25 text-muted-foreground hover:border-primary/50"}`}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-3.5 rounded-xl flex items-start gap-2.5" style={{ background: "var(--input-bg)", border: "1px solid var(--panel-border)" }}>
              <FlaskConical size={13} className="text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                Requires min <span className="font-bold text-foreground">100 Q5</span> to submit. Quorum threshold is <span className="font-bold text-foreground">4%</span> of circulating supply (~1M Q5).
              </p>
            </div>
            <div className="flex gap-3 pt-1">
              <button onClick={onClose} className="flex-1 h-11 rounded-xl border text-sm font-semibold text-muted-foreground hover:text-foreground transition-all" style={{ border: "1px solid var(--panel-border)" }}>
                Cancel
              </button>
              <button onClick={handleSubmit} disabled={submitting}
                className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all disabled:opacity-50"
                style={{ boxShadow: "0 4px 20px rgba(124,111,160,0.4)" }}>
                {submitting ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                {submitting ? "Submitting…" : "Submit Proposal"}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Main Page ──────────────────────────────────────────────── */
export default function Governance() {
  const { isLoggedIn } = useWallet();
  const [voted, setVoted] = useState<Record<string, "for" | "against">>({});
  const [proposals, setProposals] = useState<Proposal[]>(initialProposals);
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingVote, setPendingVote] = useState<{ id: string; dir: "for" | "against" } | null>(null);
  const [filter, setFilter] = useState<"ALL" | ProposalStatus>("ALL");

  if (!isLoggedIn) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
        <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center mb-6">
          <Scale className="w-10 h-10 text-primary" />
        </div>
        <h2 className="text-2xl font-bold mb-2 text-foreground">Connect to Participate</h2>
        <p className="text-muted-foreground text-sm max-w-sm mb-7">Create or open your wallet to vote on proposals and help shape Q5 Protocol's future.</p>
        <a href="/wallet" className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-all" style={{ boxShadow: "0 4px 20px rgba(124,111,160,0.4)" }}>
          <Wallet size={16} /> Open Wallet
        </a>
      </motion.div>
    );
  }

  const handleVoteClick = (id: string, dir: "for" | "against") => setPendingVote({ id, dir });

  const confirmVote = () => {
    if (!pendingVote) return;
    const { id, dir } = pendingVote;
    setVoted(v => ({ ...v, [id]: dir }));
    const p = proposals.find(x => x.id === id);
    toast.success(`Vote ${dir === "for" ? "For" : "Against"} recorded`, {
      description: `Your vote on "${p?.title}" is on-chain.`,
    });
    setPendingVote(null);
  };

  const pendingProposal = pendingVote ? proposals.find(p => p.id === pendingVote.id) : null;

  const visible = proposals.filter(p => filter === "ALL" || p.status === filter);
  const activeCount = proposals.filter(p => p.status === "ACTIVE").length;

  return (
    <>
      <div className="max-w-6xl mx-auto pt-8 pb-20 px-4 md:px-6">
        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease }}
          className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-5"
        >
          <div>
            <h1 className="text-3xl font-black text-foreground tracking-tight mb-1">
              Q5 <span className="text-gradient">Governance</span>
            </h1>
            <p className="text-sm text-muted-foreground">Shape the protocol's future. Every vote matters.</p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="self-start md:self-auto inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-all shrink-0"
            style={{ boxShadow: "0 4px 20px rgba(124,111,160,0.35)" }}
          >
            <Plus size={15} /> Create Proposal
          </button>
        </motion.div>

        {/* ── Stats strip ── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease, delay: 0.06 }}
          className="rounded-xl border overflow-hidden mb-8"
          style={{ background: "var(--panel-bg)", borderColor: "var(--panel-border)" }}
        >
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0"
            style={{ borderColor: "var(--panel-divider)" }}>
            {[
              { label: "Total Proposals", value: String(proposals.length + 12), color: "text-primary" },
              { label: "Passed",          value: "11",    color: "text-emerald-500" },
              { label: "Active Voters",   value: "2,840", color: "text-secondary" },
              { label: "Quorum Required", value: "4%",    color: "text-amber-500" },
            ].map((s) => (
              <div key={s.label} className="px-5 py-4" style={{ borderColor: "var(--panel-divider)" }}>
                <div className="text-[11px] text-muted-foreground/70 uppercase tracking-wide font-medium mb-1.5">
                  {s.label}
                </div>
                <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
              </div>
            ))}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ── Proposals column ── */}
          <div className="lg:col-span-2">
            {/* Filter tabs */}
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-foreground flex items-center gap-2">
                <Scale size={16} className="text-primary" /> Proposals
                {activeCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    {activeCount} Live
                  </span>
                )}
              </h2>
              <div className="flex gap-1 p-1 rounded-xl" style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}>
                {(["ALL", "ACTIVE", "PASSED", "FAILED"] as const).map(f => (
                  <button key={f} onClick={() => setFilter(f)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all ${filter === f ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}>
                    {f === "ALL" ? "All" : f === "ACTIVE" ? "Live" : f === "PASSED" ? "Passed" : "Failed"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {visible.map((p, i) => (
                  <motion.div key={p.id} layout
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease, delay: i * 0.04 }}>
                    <ProposalCard proposal={p} myVote={voted[p.id]} onVoteClick={handleVoteClick} />
                  </motion.div>
                ))}
              </AnimatePresence>
              {visible.length === 0 && (
                <div className="text-center py-16 text-muted-foreground text-sm">
                  No proposals matching this filter.
                </div>
              )}
            </div>
          </div>

          {/* ── Sidebar ── */}
          <div className="space-y-5">
            {/* Guardians */}
            <motion.div
              initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, ease, delay: 0.12 }}
              className="rounded-2xl overflow-hidden"
              style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}
            >
              <div className="px-5 pt-5 pb-4 flex items-center gap-2" style={{ borderBottom: "1px solid var(--panel-divider)" }}>
                <Users size={14} className="text-secondary" />
                <h3 className="font-bold text-foreground text-sm">Current Guardians</h3>
              </div>

              {/* Term progress ring */}
              <div className="px-5 py-4" style={{ borderBottom: "1px solid var(--panel-divider)" }}>
                <div className="flex items-center gap-4 p-4 rounded-xl" style={{ background: "var(--input-bg)", border: "1px solid var(--panel-border)" }}>
                  <div className="relative w-14 h-14 shrink-0">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 56 56">
                      <circle cx="28" cy="28" r="23" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="4" />
                      <circle cx="28" cy="28" r="23" fill="none" stroke="#6B7A3A" strokeWidth="4"
                        strokeDasharray="144.5" strokeDashoffset="36" strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-base font-black text-foreground leading-none">45</span>
                      <span className="text-[8px] text-muted-foreground leading-none mt-0.5">days</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Term Remaining</p>
                    <p className="text-xs text-muted-foreground">6-month cycle</p>
                    <p className="text-xs font-bold text-secondary mt-1">75% complete</p>
                  </div>
                </div>
              </div>

              <div className="px-4 py-3 space-y-0.5">
                {guardians.map((g, i) => (
                  <div key={i} className="flex items-center justify-between py-2 px-2 rounded-xl hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black text-white shrink-0"
                        style={{ background: g.color }}>
                        {g.label}
                      </div>
                      <span className="font-mono text-xs text-foreground">{g.addr}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-muted-foreground">{g.votes}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Token Stats */}
            <motion.div
              initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, ease, delay: 0.18 }}
              className="rounded-2xl overflow-hidden"
              style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}
            >
              <div className="px-5 pt-5 pb-4 flex items-center gap-2" style={{ borderBottom: "1px solid var(--panel-divider)" }}>
                <Coins size={14} className="text-primary" />
                <h3 className="font-bold text-foreground text-sm">Q5 Token Stats</h3>
              </div>
              <div className="px-5 py-4 space-y-4">
                {/* Voting power */}
                <div className="p-4 rounded-xl" style={{ background: "rgba(124,111,160,0.08)", border: "1px solid rgba(124,111,160,0.18)" }}>
                  <p className="text-[10px] font-bold text-primary uppercase tracking-wide mb-1">Your Voting Power</p>
                  <div className="text-2xl font-black text-foreground">
                    0 <span className="text-sm font-normal text-muted-foreground">Q5</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Acquire Q5 tokens to vote</p>
                </div>
                {/* Supply bars */}
                {[
                  { label: "Total Supply",  value: "100M Q5", pct: 100, color: "bg-primary"     },
                  { label: "Circulating",   value: "25M Q5",  pct: 25,  color: "bg-secondary"   },
                  { label: "Staked",        value: "8.4M Q5", pct: 8.4, color: "bg-emerald-500" },
                ].map((row, i) => (
                  <div key={row.label}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-muted-foreground">{row.label}</span>
                      <span className="font-semibold text-foreground">{row.value}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <AnimatedBar pct={row.pct} color={row.color} delay={0.2 + i * 0.08} />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Your votes */}
            {Object.keys(voted).length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl overflow-hidden"
                style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}
              >
                <div className="px-5 pt-5 pb-4 flex items-center gap-2" style={{ borderBottom: "1px solid var(--panel-divider)" }}>
                  <CheckCircle2 size={14} className="text-emerald-500" />
                  <h3 className="font-bold text-foreground text-sm">Your Votes</h3>
                </div>
                <div className="px-4 py-3 space-y-2">
                  {Object.entries(voted).map(([id, dir]) => {
                    const p = proposals.find(x => x.id === id);
                    return (
                      <div key={id} className="flex items-center gap-2 py-1.5 px-2 rounded-lg">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${dir === "for" ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"}`}>
                          {dir === "for" ? <ThumbsUp size={10} /> : <ThumbsDown size={10} />}
                        </span>
                        <span className="text-xs text-foreground truncate font-medium">{p?.title ?? id}</span>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {pendingProposal && pendingVote && (
          <VoteModal
            key="vote-modal"
            proposal={pendingProposal}
            direction={pendingVote.dir}
            onConfirm={confirmVote}
            onCancel={() => setPendingVote(null)}
          />
        )}
        {createOpen && (
          <CreateProposalModal
            key="create-modal"
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            onSubmit={p => setProposals(prev => [p, ...prev])}
          />
        )}
      </AnimatePresence>
    </>
  );
}
