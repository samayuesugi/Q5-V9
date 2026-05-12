import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownLeft, ExternalLink, Clock, CheckCircle2, XCircle } from "lucide-react";
import { type TxRecord, getTxHistory } from "@/lib/walletStorage";
import { getChainById } from "@/lib/chainConfig";

interface TxHistoryProps {
  address: `0x${string}`;
}

function shortHash(h: string) {
  return `${h.slice(0, 8)}…${h.slice(-6)}`;
}

function shortAddr(a: string) {
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export function TxHistory({ address }: TxHistoryProps) {
  const [filter, setFilter] = useState<"all" | "send" | "receive">("all");
  const all = getTxHistory(address);
  const filtered = filter === "all" ? all : all.filter(t => t.type === filter);

  if (all.length === 0) {
    return (
      <div className="rounded-2xl px-5 py-10 text-center"
        style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}>
        <Clock size={28} className="text-muted-foreground/40 mx-auto mb-3" />
        <p className="text-sm font-medium text-muted-foreground">No transactions yet</p>
        <p className="text-xs text-muted-foreground/60 mt-1">Sent and received transactions will appear here</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)", backdropFilter: "blur(16px)" }}>
      <div className="px-5 pt-4 pb-3 flex items-center justify-between"
        style={{ borderBottom: "1px solid var(--panel-divider)" }}>
        <h3 className="font-bold text-foreground text-sm">Transaction History</h3>
        <div className="flex gap-1">
          {(["all", "send", "receive"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all capitalize ${filter === f ? "bg-[#7C6FA0]/20 text-[#7C6FA0] border border-[#7C6FA0]/30" : "text-muted-foreground hover:text-foreground"}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-border/40">
        {filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground/60 text-center py-6">No {filter} transactions</p>
        ) : (
          filtered.map((tx, i) => <TxRow key={tx.hash + i} tx={tx} address={address} />)
        )}
      </div>
    </div>
  );
}

function TxRow({ tx, address }: { tx: TxRecord; address: string }) {
  const isSend = tx.type === "send";
  const chain = getChainById(tx.chainId);
  const explorerBase = chain?.explorerBase ?? "";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="px-5 py-3.5 flex items-center gap-3 hover:bg-muted/20 transition-colors"
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isSend ? "bg-red-500/10 border border-red-500/20" : "bg-green-500/10 border border-green-500/20"}`}>
        {isSend ? <ArrowUpRight size={16} className="text-red-500" /> : <ArrowDownLeft size={16} className="text-green-600" />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-semibold text-foreground capitalize">{tx.type}</p>
          <span className="text-xs text-muted-foreground">{tx.tokenSymbol}</span>
          {chain && (
            <span className="text-[10px] text-muted-foreground border border-border/50 rounded px-1">{chain.name}</span>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate">
          {isSend ? `To: ${shortAddr(tx.to)}` : `From: ${shortAddr(tx.from)}`}
          {" · "}{timeAgo(tx.timestamp)}
        </p>
      </div>

      <div className="text-right shrink-0">
        <p className={`text-sm font-bold ${isSend ? "text-red-500" : "text-green-600"}`}>
          {isSend ? "-" : "+"}{tx.amount} {tx.tokenSymbol}
        </p>
        <div className="flex items-center gap-1 justify-end mt-0.5">
          {tx.status === "confirmed" && <CheckCircle2 size={11} className="text-green-500" />}
          {tx.status === "pending" && <Clock size={11} className="text-amber-500 animate-pulse" />}
          {tx.status === "failed" && <XCircle size={11} className="text-red-500" />}
          <span className="text-[11px] text-muted-foreground capitalize">{tx.status}</span>
        </div>
      </div>

      {explorerBase && (
        <a href={`${explorerBase}tx/${tx.hash}`} target="_blank" rel="noopener noreferrer"
          className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted/40 transition-all"
          onClick={e => e.stopPropagation()}>
          <ExternalLink size={12} />
        </a>
      )}
    </motion.div>
  );
}
