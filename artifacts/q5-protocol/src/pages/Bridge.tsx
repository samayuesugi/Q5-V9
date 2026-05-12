import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWallet } from "@/lib/walletContext";
import { Button } from "@/components/ui/button";
import {
  ArrowUpDown, ChevronDown, Wallet, Settings2,
  Check, Loader2, Info, Zap, AlertTriangle, RefreshCw,
  TrendingUp, Shield, Clock,
} from "lucide-react";

// ── Token list ────────────────────────────────────────────────────────────
const SWAP_TOKENS = [
  { symbol: "ETH",   name: "Ethereum",      logo: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",                                     color: "#627EEA", price: 3350 },
  { symbol: "USDC",  name: "USD Coin",       logo: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",                                        color: "#2775CA", price: 1 },
  { symbol: "USDT",  name: "Tether",         logo: "https://assets.coingecko.com/coins/images/325/small/Tether.png",                                       color: "#26A17B", price: 1 },
  { symbol: "WBTC",  name: "Wrapped BTC",    logo: "https://assets.coingecko.com/coins/images/7598/small/wrapped_bitcoin_wbtc.png",                        color: "#F7931A", price: 97500 },
  { symbol: "cbBTC", name: "Coinbase BTC",   logo: "https://assets.coingecko.com/coins/images/35963/small/cbbtc.png",                                      color: "#F7931A", price: 97400 },
  { symbol: "WETH",  name: "Wrapped ETH",    logo: "https://assets.coingecko.com/coins/images/2518/small/weth.png",                                        color: "#627EEA", price: 3350 },
  { symbol: "DAI",   name: "Dai",            logo: "https://assets.coingecko.com/coins/images/9956/small/Badge_Dai.png",                                   color: "#F5AC37", price: 1 },
  { symbol: "cbETH", name: "Coinbase ETH",   logo: "https://assets.coingecko.com/coins/images/27008/small/cbeth.png",                                      color: "#0052FF", price: 3540 },
  { symbol: "AERO",  name: "Aerodrome",      logo: "https://assets.coingecko.com/coins/images/31745/small/token.png",                                      color: "#FF3B57", price: 0.82 },
  { symbol: "VIRTUAL", name: "Virtuals Protocol", logo: "https://assets.coingecko.com/coins/images/34613/small/virtual.png",                               color: "#7B61FF", price: 1.84 },
];

type Token = typeof SWAP_TOKENS[0];

// ── Mock DEX routes ───────────────────────────────────────────────────────
type SwapRoute = {
  protocol: string;
  logo: string;
  logoColor: string;
  outputAmount: string;
  priceImpact: string;
  fee: string;
  tag?: "best" | "fast" | "cheapest";
  path: string[];
};

function buildSwapRoutes(from: Token, to: Token, amount: string): SwapRoute[] {
  const amt = parseFloat(amount) || 0;
  if (amt <= 0) return [];

  const fromUsd = amt * from.price;
  const toOut = fromUsd / to.price;
  const impact = fromUsd > 50000 ? "1.2%" : fromUsd > 10000 ? "0.4%" : "0.06%";

  return [
    {
      protocol: "Aerodrome",
      logo: "https://assets.coingecko.com/coins/images/31745/small/token.png",
      logoColor: "#FF3B57",
      outputAmount: (toOut * 0.9991).toFixed(from.price < 2 ? 2 : 6),
      priceImpact: impact,
      fee: "0.05%",
      tag: "best",
      path: [from.symbol, to.symbol],
    },
    {
      protocol: "Uniswap V3",
      logo: "https://assets.coingecko.com/coins/images/12504/small/uni.jpg",
      logoColor: "#FF007A",
      outputAmount: (toOut * 0.9985).toFixed(from.price < 2 ? 2 : 6),
      priceImpact: impact,
      fee: "0.30%",
      tag: "fast",
      path: from.symbol === "USDC" || to.symbol === "USDC"
        ? [from.symbol, to.symbol]
        : [from.symbol, "USDC", to.symbol],
    },
    {
      protocol: "Curve",
      logo: "https://assets.coingecko.com/coins/images/12124/small/Curve.png",
      logoColor: "#FF0000",
      outputAmount: (toOut * 0.9997).toFixed(from.price < 2 ? 2 : 6),
      priceImpact: "0.01%",
      fee: "0.04%",
      tag: "cheapest",
      path: [from.symbol, to.symbol],
    },
    {
      protocol: "Balancer",
      logo: "https://assets.coingecko.com/coins/images/11683/small/Balancer.png",
      logoColor: "#1E1E1E",
      outputAmount: (toOut * 0.9979).toFixed(from.price < 2 ? 2 : 6),
      priceImpact: impact,
      fee: "0.10%",
      path: [from.symbol, "WETH", to.symbol],
    },
  ];
}

// ── Token logo with fallback ──────────────────────────────────────────────
function TLogo({ token, size = 28 }: { token: Token; size?: number }) {
  const [err, setErr] = useState(false);
  if (err) return (
    <div className="rounded-full flex items-center justify-center text-white font-bold shrink-0"
      style={{ width: size, height: size, background: token.color, fontSize: size * 0.32 }}>
      {token.symbol.slice(0, 2)}
    </div>
  );
  return (
    <img src={token.logo} alt={token.symbol} width={size} height={size}
      className="rounded-full object-contain shrink-0"
      style={{ width: size, height: size }}
      onError={() => setErr(true)} />
  );
}

// ── Token picker dropdown ────────────────────────────────────────────────
function TokenPicker({
  selected, onSelect, exclude, label,
}: { selected: Token; onSelect: (t: Token) => void; exclude: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const options = SWAP_TOKENS.filter(t => t.symbol !== exclude &&
    (search === "" || t.symbol.toLowerCase().includes(search.toLowerCase()) || t.name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="relative">
      <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider mb-1.5">{label}</p>
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-primary/20 bg-muted/30 hover:border-primary/50 hover:bg-primary/5 transition-all w-full"
      >
        <TLogo token={selected} size={26} />
        <div className="flex-1 text-left">
          <div className="font-bold text-sm text-foreground leading-tight">{selected.symbol}</div>
          <div className="text-[10px] text-muted-foreground truncate">{selected.name}</div>
        </div>
        <ChevronDown size={14} className={`text-muted-foreground transition-transform shrink-0 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => { setOpen(false); setSearch(""); }} />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.13 }}
              className="absolute z-50 top-full mt-1.5 w-64 rounded-xl overflow-hidden shadow-2xl"
              style={{ background: "var(--modal-bg)", border: "1px solid var(--panel-border)", backdropFilter: "blur(20px)" }}
            >
              <div className="p-2 border-b border-border/30">
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search token…"
                  className="w-full px-3 py-1.5 rounded-lg bg-muted/50 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                  autoFocus
                />
              </div>
              <div className="max-h-60 overflow-y-auto py-1">
                {options.map(t => (
                  <button
                    key={t.symbol}
                    onClick={() => { onSelect(t); setOpen(false); setSearch(""); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-primary/10 transition-colors text-left ${t.symbol === selected.symbol ? "bg-primary/10" : ""}`}
                  >
                    <TLogo token={t} size={22} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-foreground">{t.symbol}</div>
                      <div className="text-[10px] text-muted-foreground truncate">{t.name}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-muted-foreground">${t.price.toLocaleString()}</div>
                    </div>
                    {t.symbol === selected.symbol && <Check size={11} className="text-primary shrink-0" />}
                  </button>
                ))}
                {options.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-6">No tokens found</p>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Route card ────────────────────────────────────────────────────────────
const TAG_STYLE: Record<string, string> = {
  best:     "bg-primary/10 text-primary border-primary/30",
  fast:     "bg-blue-500/10 text-blue-400 border-blue-500/30",
  cheapest: "bg-green-500/10 text-green-500 border-green-500/30",
};
const TAG_ICON: Record<string, React.ReactNode> = {
  best:     <TrendingUp size={9} />,
  fast:     <Zap size={9} />,
  cheapest: <Shield size={9} />,
};

function RouteCard({ route, toSymbol, selected, onSelect }: {
  route: SwapRoute; toSymbol: string; selected: boolean; onSelect: () => void;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      onClick={onSelect}
      className={`w-full text-left glass-card p-3.5 transition-all duration-200 ${
        selected ? "border-primary/60 shadow-lg shadow-primary/10 bg-primary/5" : "hover:border-primary/30"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 p-1"
          style={{ background: `${route.logoColor}20`, border: `1.5px solid ${route.logoColor}40` }}>
          <img src={route.logo} alt={route.protocol} className="w-5 h-5 rounded-full object-contain"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-0.5">
            <span className="font-bold text-sm text-foreground">{route.protocol}</span>
            {route.tag && (
              <span className={`flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${TAG_STYLE[route.tag]}`}>
                {TAG_ICON[route.tag]}
                {route.tag === "best" ? "Best Rate" : route.tag === "fast" ? "Fastest" : "Cheapest"}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span>Fee {route.fee}</span>
            <span>Impact {route.priceImpact}</span>
            <span className="text-muted-foreground/50">{route.path.join(" → ")}</span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="font-bold text-sm text-green-500">{route.outputAmount}</div>
          <div className="text-[10px] text-muted-foreground">{toSymbol}</div>
        </div>

        {selected && (
          <div className="shrink-0">
            <Check size={14} className="text-primary" />
          </div>
        )}
      </div>
    </motion.button>
  );
}

// ── Not connected ────────────────────────────────────────────────────────
function NotConnected() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6"
    >
      <div className="w-24 h-24 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mb-8 glow-primary">
        <ArrowUpDown className="w-12 h-12 text-primary" />
      </div>
      <h2 className="text-3xl font-bold mb-3">Token Swap</h2>
      <p className="text-muted-foreground text-lg max-w-md mb-8">
        Swap any token on Base Chain at the best rate across Aerodrome, Uniswap, Curve, and more.
      </p>
      <Button
        onClick={() => window.location.href = "/wallet"}
        className="bg-primary text-white hover:bg-primary/90 glow-primary h-11 px-8 rounded-xl"
      >
        <Wallet size={16} className="mr-2" /> Create / Open Wallet
      </Button>
    </motion.div>
  );
}

// ── Slippage settings ─────────────────────────────────────────────────────
const SLIPPAGE_OPTIONS = ["0.1", "0.5", "1.0"];

function SlippagePanel({ slippage, setSlippage, open }: { slippage: string; setSlippage: (s: string) => void; open: boolean }) {
  const [custom, setCustom] = useState("");
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.18 }}
          className="overflow-hidden"
        >
          <div className="pt-3 pb-1">
            <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider mb-2">Slippage Tolerance</p>
            <div className="flex items-center gap-2">
              {SLIPPAGE_OPTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => { setSlippage(s); setCustom(""); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    slippage === s && !custom ? "bg-primary text-white border-primary" : "border-primary/20 text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  {s}%
                </button>
              ))}
              <div className="relative flex-1">
                <input
                  value={custom}
                  onChange={e => { const v = e.target.value; setCustom(v); if (v) setSlippage(v); }}
                  placeholder="Custom"
                  className="w-full px-3 py-1.5 rounded-lg bg-muted/50 border border-primary/20 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                />
                {custom && <span className="absolute right-2.5 top-1.5 text-xs text-muted-foreground">%</span>}
              </div>
            </div>
            {parseFloat(slippage) > 2 && (
              <p className="text-[10px] text-amber-500 mt-1.5 flex items-center gap-1">
                <AlertTriangle size={10} /> High slippage — you may receive a worse rate.
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Main Swap page ────────────────────────────────────────────────────────
export default function SwapPage() {
  const { isConnected } = useWallet();

  const [fromToken, setFromToken] = useState<Token>(SWAP_TOKENS[0]);   // ETH
  const [toToken,   setToToken]   = useState<Token>(SWAP_TOKENS[1]);   // USDC
  const [fromAmt,   setFromAmt]   = useState("1.0");
  const [routes,    setRoutes]    = useState<SwapRoute[]>([]);
  const [selRoute,  setSelRoute]  = useState<number | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [swapping,  setSwapping]  = useState(false);
  const [done,      setDone]      = useState(false);
  const [slippage,  setSlippage]  = useState("0.5");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const toAmt = selRoute !== null && routes[selRoute] ? routes[selRoute].outputAmount : "";
  const rate = fromToken && toToken
    ? (fromToken.price / toToken.price).toLocaleString(undefined, { maximumFractionDigits: 6 })
    : "";
  const usdValue = parseFloat(fromAmt) > 0 ? (parseFloat(fromAmt) * fromToken.price).toLocaleString("en-US", { style: "currency", currency: "USD" }) : null;

  const getRoutes = useCallback(() => {
    const amt = parseFloat(fromAmt);
    if (!amt || amt <= 0 || fromToken.symbol === toToken.symbol) return;
    setLoading(true);
    setRoutes([]);
    setSelRoute(null);
    setDone(false);
    setTimeout(() => {
      const r = buildSwapRoutes(fromToken, toToken, fromAmt);
      setRoutes(r);
      setSelRoute(0);
      setLoading(false);
    }, 900);
  }, [fromAmt, fromToken, toToken]);

  useEffect(() => {
    if (!isConnected) return;
    const t = setTimeout(getRoutes, 600);
    return () => clearTimeout(t);
  }, [fromAmt, fromToken, toToken, isConnected, getRoutes]);

  function flipTokens() {
    setFromToken(toToken);
    setToToken(fromToken);
    setRoutes([]);
    setSelRoute(null);
    setDone(false);
  }

  function executeSwap() {
    if (selRoute === null) return;
    setSwapping(true);
    setTimeout(() => { setSwapping(false); setDone(true); }, 2000);
  }

  if (!isConnected) return <NotConnected />;

  const sameToken = fromToken.symbol === toToken.symbol;

  return (
    <div className="max-w-5xl mx-auto pt-10 pb-20 px-6">
      {/* Header */}
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gradient mb-1">Swap</h1>
          <p className="text-muted-foreground text-sm">Best rates across Aerodrome, Uniswap V3, Curve, and Balancer on Base</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* ── Left: Swap form ── */}
        <div className="lg:col-span-3 space-y-4">
          <div className="glass-card p-5 space-y-3">
            {/* Settings bar */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground font-medium">Slippage: {slippage}%</span>
              <button
                onClick={() => setSettingsOpen(v => !v)}
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-all ${settingsOpen ? "border-primary/50 text-primary bg-primary/10" : "border-primary/20 text-muted-foreground hover:text-primary hover:border-primary/40"}`}
              >
                <Settings2 size={14} />
              </button>
            </div>

            <SlippagePanel slippage={slippage} setSlippage={setSlippage} open={settingsOpen} />

            {/* From */}
            <div className="rounded-2xl border border-primary/15 bg-muted/20 p-4 space-y-3">
              <TokenPicker selected={fromToken} onSelect={t => { setFromToken(t); setDone(false); }} exclude={toToken.symbol} label="You Pay" />
              <div className="relative">
                <input
                  type="number"
                  value={fromAmt}
                  onChange={e => { setFromAmt(e.target.value); setDone(false); }}
                  className="w-full text-3xl font-bold bg-transparent text-foreground focus:outline-none placeholder:text-muted-foreground/40"
                  placeholder="0.0"
                  min="0"
                />
                {usdValue && (
                  <p className="text-xs text-muted-foreground mt-0.5">≈ {usdValue}</p>
                )}
              </div>
            </div>

            {/* Flip button */}
            <div className="flex justify-center">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={flipTokens}
                className="w-10 h-10 rounded-xl border border-primary/25 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/10 transition-all duration-200 hover:rotate-180"
              >
                <ArrowUpDown size={16} />
              </motion.button>
            </div>

            {/* To */}
            <div className="rounded-2xl border border-primary/15 bg-muted/20 p-4 space-y-3">
              <TokenPicker selected={toToken} onSelect={t => { setToToken(t); setDone(false); }} exclude={fromToken.symbol} label="You Receive" />
              <div className="text-3xl font-bold text-foreground/80">
                {loading
                  ? <span className="text-muted-foreground/50 text-2xl flex items-center gap-2"><Loader2 size={20} className="animate-spin" /> Fetching…</span>
                  : toAmt
                    ? <span className="text-green-500">{toAmt}</span>
                    : <span className="text-muted-foreground/30">0.0</span>}
              </div>
              {toAmt && !loading && (
                <p className="text-xs text-muted-foreground">
                  1 {fromToken.symbol} ≈ {rate} {toToken.symbol}
                </p>
              )}
            </div>

            {sameToken && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/20 text-xs text-amber-500">
                <AlertTriangle size={12} /> Select different tokens to swap.
              </div>
            )}

            {/* Swap button */}
            {done ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-green-500/10 border border-green-500/30 text-green-500 font-bold"
              >
                <Check size={18} /> Swap Confirmed!
              </motion.div>
            ) : (
              <Button
                onClick={executeSwap}
                disabled={!toAmt || loading || swapping || sameToken}
                className="w-full h-12 rounded-xl font-bold text-base glow-primary bg-primary hover:bg-primary/90 text-white disabled:opacity-40"
              >
                {swapping
                  ? <><Loader2 size={18} className="animate-spin mr-2" /> Confirming…</>
                  : !toAmt || loading
                    ? "Enter an amount"
                    : `Swap ${fromToken.symbol} → ${toToken.symbol}`}
              </Button>
            )}
          </div>

          {/* Rate info strip */}
          {toAmt && !loading && selRoute !== null && routes[selRoute] && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card px-5 py-3.5 grid grid-cols-3 gap-4 text-center"
            >
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">Price Impact</p>
                <p className={`text-sm font-bold ${parseFloat(routes[selRoute].priceImpact) > 1 ? "text-amber-400" : "text-green-500"}`}>
                  {routes[selRoute].priceImpact}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">Protocol Fee</p>
                <p className="text-sm font-bold text-foreground">{routes[selRoute].fee}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">Slippage</p>
                <p className="text-sm font-bold text-foreground">{slippage}%</p>
              </div>
            </motion.div>
          )}
        </div>

        {/* ── Right: Routes + info ── */}
        <div className="lg:col-span-2 space-y-4">
          {/* Routes */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Zap size={14} className="text-primary" /> Routes
              </h3>
              {routes.length > 0 && (
                <button onClick={getRoutes} className="text-[10px] text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors">
                  <RefreshCw size={10} /> Refresh
                </button>
              )}
            </div>

            {loading && (
              <div className="flex flex-col items-center justify-center py-10 gap-3">
                <Loader2 size={22} className="animate-spin text-primary" />
                <p className="text-xs text-muted-foreground">Finding best routes…</p>
              </div>
            )}

            {!loading && routes.length === 0 && (
              <div className="flex flex-col items-center justify-center py-10 text-center gap-2">
                <ArrowUpDown size={22} className="text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">Enter an amount to see routes</p>
              </div>
            )}

            {!loading && routes.length > 0 && (
              <div className="space-y-2">
                {routes.map((r, i) => (
                  <RouteCard
                    key={r.protocol}
                    route={r}
                    toSymbol={toToken.symbol}
                    selected={selRoute === i}
                    onSelect={() => setSelRoute(i)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Info panel */}
          <div className="glass-card p-4 space-y-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Info size={14} className="text-primary" /> How Swaps Work
            </h3>
            <div className="space-y-2.5 text-xs text-muted-foreground">
              <div className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Zap size={10} className="text-primary" />
                </div>
                <p>Routes are aggregated in real time from top Base Chain DEXs to ensure the best output.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Shield size={10} className="text-primary" />
                </div>
                <p>Slippage tolerance protects you from price movement between signing and execution.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Clock size={10} className="text-primary" />
                </div>
                <p>All swaps settle on-chain within 1–3 seconds on Base — no bridging delays.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
