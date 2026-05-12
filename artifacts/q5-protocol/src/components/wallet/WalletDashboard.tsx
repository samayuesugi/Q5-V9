import { useState } from "react";
import { motion } from "framer-motion";
import { ExternalLink, TrendingUp, RefreshCw } from "lucide-react";
import { SUPPORTED_CHAINS } from "@/lib/chainConfig";
import { useWallet } from "@/lib/walletContext";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { type PriceMap, getPriceForToken } from "@/hooks/usePrices";

interface WalletDashboardProps {
  prices: PriceMap;
  pricesLoading: boolean;
}

/* ─── Logo helpers ──────────────────────────────────────────── */
function ChainLogo({ chain, size = 20 }: { chain: (typeof SUPPORTED_CHAINS)[0]; size?: number }) {
  const [err, setErr] = useState(false);
  if (err || !chain.logoUrl) {
    return (
      <div className="rounded-full flex items-center justify-center text-white font-bold shrink-0"
        style={{ width: size, height: size, background: chain.color, fontSize: size * 0.42 }}>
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

function TokenLogoWithChain({
  logoUrl, symbol, size = 36,
  chain,
}: {
  logoUrl: string; symbol: string; size?: number;
  chain: (typeof SUPPORTED_CHAINS)[0];
}) {
  const [err, setErr] = useState(false);
  const badgeSize = Math.round(size * 0.42);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {/* Token logo */}
      {err || !logoUrl ? (
        <div className="rounded-full flex items-center justify-center text-white font-bold"
          style={{ width: size, height: size, background: "#7C6FA0", fontSize: size * 0.35 }}>
          {symbol[0]}
        </div>
      ) : (
        <img src={logoUrl} alt={symbol} width={size} height={size}
          className="rounded-full object-contain"
          style={{ width: size, height: size }}
          onError={() => setErr(true)} />
      )}

      {/* Chain badge — bottom-right overlay */}
      <div className="absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-background overflow-hidden"
        style={{ width: badgeSize, height: badgeSize }}>
        <ChainLogo chain={chain} size={badgeSize} />
      </div>
    </div>
  );
}

/* ─── Per-chain section ─────────────────────────────────────── */
function ChainSection({
  chain, address, prices,
}: {
  chain: (typeof SUPPORTED_CHAINS)[0];
  address: `0x${string}`;
  prices: PriceMap;
}) {
  const { balances, isLoading, refetch } = useTokenBalances(address, chain.id, prices);
  const totalUsd = balances.reduce((s, b) => s + b.usd, 0);

  return (
    <div className="rounded-2xl overflow-hidden transition-all"
      style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)" }}>

      {/* Chain header */}
      <div className="px-4 py-3 flex items-center gap-3"
        style={{ borderBottom: "1px solid var(--panel-divider)" }}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 p-1"
          style={{ background: `${chain.color}15`, border: `1.5px solid ${chain.color}30` }}>
          <ChainLogo chain={chain} size={22} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-foreground">{chain.name}</span>
            {chain.isPrimary && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                style={{ background: `${chain.color}18`, color: chain.color, border: `1px solid ${chain.color}30` }}>
                PRIMARY
              </span>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">{chain.nativeSymbol} · {chain.tokens.length} tokens</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isLoading ? (
            <div className="h-4 w-14 rounded-lg bg-muted/40 animate-pulse" />
          ) : (
            <span className="text-sm font-bold text-foreground tabular-nums">${totalUsd.toFixed(2)}</span>
          )}
          <button onClick={e => { e.stopPropagation(); refetch(); }}
            className="w-6 h-6 flex items-center justify-center rounded-lg text-muted-foreground/40 hover:text-muted-foreground transition-colors">
            <RefreshCw size={11} />
          </button>
          <a href={`${chain.explorerBase}${address}`} target="_blank" rel="noopener noreferrer"
            className="w-6 h-6 flex items-center justify-center rounded-lg text-muted-foreground/40 hover:text-muted-foreground transition-colors">
            <ExternalLink size={11} />
          </a>
        </div>
      </div>

      {/* Token rows — always visible */}
      <div className="px-4 py-3">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(chain.tokens.length)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-muted/30 animate-pulse shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-16 rounded-lg bg-muted/30 animate-pulse" />
                  <div className="h-2.5 w-10 rounded-lg bg-muted/20 animate-pulse" />
                </div>
                <div className="text-right space-y-1.5">
                  <div className="h-3 w-20 rounded-lg bg-muted/30 animate-pulse" />
                  <div className="h-2.5 w-12 rounded-lg bg-muted/20 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : balances.length === 0 ? (
          <p className="text-xs text-muted-foreground/40 text-center py-3">No tokens found</p>
        ) : (
          <div className="space-y-3">
            {balances.map(b => (
              <div key={b.token.symbol} className="flex items-center gap-3">
                <TokenLogoWithChain
                  logoUrl={b.token.logoUrl}
                  symbol={b.token.symbol}
                  chain={chain}
                  size={36}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{b.token.symbol}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{b.token.name ?? b.token.symbol}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-mono font-semibold text-foreground tabular-nums">{b.formatted}</p>
                  {b.usd > 0 && <p className="text-[11px] text-muted-foreground/60">${b.usd.toFixed(2)}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Main dashboard ────────────────────────────────────────── */
export function WalletDashboard({ prices, pricesLoading }: WalletDashboardProps) {
  const { address } = useWallet();

  if (!address) return null;

  const priceTokens = [
    { id: "ethereum",    symbol: "ETH",  color: "#627EEA" },
    { id: "binancecoin", symbol: "BNB",  color: "#F3BA2F" },
    { id: "avalanche-2", symbol: "AVAX", color: "#E84142" },
  ].filter(t => prices[t.id]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-3"
    >
      {/* Live price strip */}
      {!pricesLoading && priceTokens.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap px-1">
          {priceTokens.map(t => (
            <div key={t.id}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px]"
              style={{ background: "var(--input-bg)", border: "1px solid var(--panel-border)" }}>
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: t.color }} />
              <span className="text-muted-foreground">{t.symbol}</span>
              <span className="text-foreground font-semibold tabular-nums">
                ${prices[t.id]!.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </div>
          ))}
          <div className="ml-auto flex items-center gap-1 text-[10px] text-muted-foreground/40">
            <TrendingUp size={10} /> Live
          </div>
        </div>
      )}

      {/* Chain sections — always expanded */}
      <div className="space-y-3">
        {SUPPORTED_CHAINS.map((chain, i) => (
          <motion.div
            key={chain.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1], delay: i * 0.04 }}
          >
            <ChainSection chain={chain} address={address} prices={prices} />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
