import { useState } from "react";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { Copy, CheckCircle2, ExternalLink, Info } from "lucide-react";
import { SUPPORTED_CHAINS, getChainById } from "@/lib/chainConfig";
import { toast } from "sonner";

interface ReceivePanelProps {
  address: `0x${string}`;
  chainId: number;
}

function ChainLogo({ chain, size }: { chain: { logoUrl: string; name: string; color: string; nativeSymbol: string }; size: number }) {
  const [err, setErr] = useState(false);
  if (err || !chain.logoUrl) {
    return (
      <div className="rounded-full flex items-center justify-center text-white font-bold shrink-0"
        style={{ width: size, height: size, background: chain.color, fontSize: size * 0.5 }}>
        {chain.nativeSymbol[0]}
      </div>
    );
  }
  return (
    <img src={chain.logoUrl} alt={chain.name} width={size} height={size}
      className="rounded-full object-contain shrink-0" style={{ width: size, height: size }}
      onError={() => setErr(true)} />
  );
}

export function ReceivePanel({ address, chainId }: ReceivePanelProps) {
  const [copied, setCopied] = useState(false);
  const [selectedChainId, setSelectedChainId] = useState(chainId);
  const chain = getChainById(selectedChainId) ?? SUPPORTED_CHAINS[0];

  const copyAddress = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
    toast.success("Address copied to clipboard");
  };

  const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease }}
      className="max-w-md mx-auto space-y-4"
    >
      {/* Chain selector */}
      <div className="rounded-2xl overflow-hidden"
        style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)", backdropFilter: "blur(20px)" }}>
        <div className="px-5 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
          <p className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest mb-3">Select Network</p>
          <div className="flex flex-wrap gap-2">
            {SUPPORTED_CHAINS.map(c => {
              const isActive = selectedChainId === c.id;
              return (
                <button key={c.id} onClick={() => setSelectedChainId(c.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200"
                  style={{
                    borderWidth: 1,
                    borderStyle: "solid",
                    borderColor: isActive ? `${c.color}60` : "rgba(255,255,255,0.07)",
                    background: isActive ? `${c.color}15` : "rgba(255,255,255,0.03)",
                    color: isActive ? c.color : "rgba(160,150,190,0.55)",
                    boxShadow: isActive ? `0 0 12px ${c.color}20` : "none",
                  }}>
                  <ChainLogo chain={c} size={13} />
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* QR + address */}
        <div className="px-6 py-7 flex flex-col items-center gap-6">
          {/* QR card */}
          <div className="relative">
            <div className="absolute -inset-3 rounded-3xl blur-2xl opacity-25" style={{ background: chain.color }} />
            <div className="relative p-5 rounded-2xl shadow-2xl"
              style={{ background: "white", border: `3px solid ${chain.color}40` }}>
              <QRCodeSVG
                value={address}
                size={188}
                bgColor="#ffffff"
                fgColor="#0f0c1a"
                level="M"
                imageSettings={{
                  src: chain.logoUrl || "",
                  height: 34,
                  width: 34,
                  excavate: true,
                }}
              />
            </div>
          </div>

          {/* Network badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
            style={{ background: `${chain.color}15`, border: `1px solid ${chain.color}40` }}>
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: chain.color }} />
            <span className="text-xs font-semibold" style={{ color: chain.color }}>{chain.name} Network</span>
          </div>

          {/* Address row */}
          <div className="w-full">
            <div className="flex items-center gap-2 rounded-xl px-4 py-3.5"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <code className="flex-1 font-mono text-xs text-foreground/70 break-all leading-relaxed">{address}</code>
              <button onClick={copyAddress}
                className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg transition-all"
                style={{ color: copied ? undefined : "rgba(160,150,190,0.5)" }}
                onMouseEnter={e => { if (!copied) (e.currentTarget as HTMLButtonElement).style.color = "#9D8FC0"; }}
                onMouseLeave={e => { if (!copied) (e.currentTarget as HTMLButtonElement).style.color = "rgba(160,150,190,0.5)"; }}>
                {copied ? <CheckCircle2 size={15} className="text-green-400" /> : <Copy size={15} />}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="w-full flex flex-col gap-2.5">
            <motion.button
              onClick={copyAddress}
              whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
              className="w-full py-3.5 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all"
              style={{
                background: copied
                  ? "linear-gradient(135deg, rgba(74,222,128,0.3) 0%, rgba(34,197,94,0.2) 100%)"
                  : "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)",
                border: copied ? "1px solid rgba(74,222,128,0.4)" : "none",
                boxShadow: copied ? "none" : "0 8px 24px rgba(124,111,160,0.35)",
                color: copied ? "rgb(74,222,128)" : "white",
              }}>
              {copied
                ? <><CheckCircle2 size={15} /> Copied!</>
                : <><Copy size={15} /> Copy Address</>}
            </motion.button>

            <a href={`${chain.explorerBase}${address}`} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground/40 hover:text-muted-foreground transition-colors py-1">
              <ExternalLink size={11} /> View on {chain.name} Explorer
            </a>
          </div>
        </div>
      </div>

      {/* Info note */}
      <div className="flex items-start gap-3 rounded-xl px-4 py-3.5"
        style={{ background: "rgba(124,111,160,0.07)", border: "1px solid rgba(124,111,160,0.15)" }}>
        <Info size={13} className="text-primary/50 shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground/50 leading-relaxed">
          All EVM-compatible chains share the same address. Non-EVM chains (Bitcoin, Solana, TON, etc.) use separate addresses. Only send tokens supported on the selected network.
        </p>
      </div>
    </motion.div>
  );
}
