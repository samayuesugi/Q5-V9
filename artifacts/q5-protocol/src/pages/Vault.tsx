import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TokenLogo } from "@/components/TokenLogo";
import { Skeleton } from "@/components/ui/skeleton";
import { useWallet } from "@/lib/walletContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell,
  LineChart, Line,
} from "recharts";
import {
  TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownLeft,
  Package2, ChevronDown, ChevronUp, ShieldAlert, Zap, BarChart3,
  Lock, Unlock, ArrowUpDown, Activity, Star, AlertTriangle, FlaskConical,
  ExternalLink, Code2, ShieldCheck, DollarSign,
} from "lucide-react";
import { toast } from "sonner";

// ── Mock portfolio chart data ─────────────────────────────
const makePortfolioData = (points: number[], labels: string[]) =>
  labels.map((label, i) => ({ label, value: points[i] }));

const chartDataSets: Record<string, { label: string; value: number }[]> = {
  "1D": makePortfolioData(
    [98200, 98750, 97900, 99100, 100200, 99800, 100513],
    ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00", "Now"]
  ),
  "1W": makePortfolioData(
    [94000, 95500, 96200, 94800, 97100, 99200, 100513],
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Now"]
  ),
  "1M": makePortfolioData(
    [82000, 84500, 87000, 83000, 90000, 93000, 96000, 98200, 100513],
    ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8", "Now"]
  ),
  "ALL": makePortfolioData(
    [50000, 60000, 55000, 72000, 68000, 85000, 91000, 100513],
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Now"]
  ),
};

// ── Asset allocation ──────────────────────────────────────
const assetAllocation = [
  { name: "USDC",  value: 45, amount: 45231, color: "#2775CA", change:  0.0  },
  { name: "WETH",  value: 35, amount: 35180, color: "#627EEA", change:  2.41 },
  { name: "cbBTC", value: 20, amount: 20102, color: "#F7931A", change: -1.18 },
];

const totalPortfolio = 100513;
const depositedAmount = 87000;
const portfolioGrowth = totalPortfolio - depositedAmount;
const portfolioGrowthPct = ((portfolioGrowth / depositedAmount) * 100).toFixed(2);

// ── Historical APY data per strategy ─────────────────────
const apyHistory: Record<string, { month: string; apy: number }[]> = {
  correlation: [
    { month: "Nov", apy: 18.2 }, { month: "Dec", apy: 22.1 }, { month: "Jan", apy: 19.8 },
    { month: "Feb", apy: 26.4 }, { month: "Mar", apy: 23.7 }, { month: "Apr", apy: 24.5 },
  ],
  "stable-yield": [
    { month: "Nov", apy: 7.1 }, { month: "Dec", apy: 7.8 }, { month: "Jan", apy: 8.0 },
    { month: "Feb", apy: 8.3 }, { month: "Mar", apy: 8.1 }, { month: "Apr", apy: 8.2 },
  ],
  momentum: [
    { month: "Nov", apy: 38.0 }, { month: "Dec", apy: 51.2 }, { month: "Jan", apy: 29.4 },
    { month: "Feb", apy: 55.0 }, { month: "Mar", apy: 42.1 }, { month: "Apr", apy: 45.0 },
  ],
};

// ── Strategy Crates ───────────────────────────────────────
const strategyCrates = [
  {
    id: "correlation",
    name: "Correlation & Decoupling",
    status: "LIVE",
    fee: "15%",
    risk: "Medium-High",
    riskColor: "text-orange-400",
    apy: "24.5%",
    drawdown: "-12.3%",
    sharpe: "1.84",
    tvl: "$4.2M",
    contract: "0xabcdef1234567890abcdef1234567890abcdef12",
    auditUrl: "https://github.com",
    auditFirm: "Audit in progress",
    description:
      "Monitors real-time correlation between BTC and broad market indexes. When decoupling events are detected, algorithmically rebalances into high-beta altcoins to capture outsized upside, while maintaining a stablecoin reserve for downside protection.",
    deployed: true,
    active: true,
  },
  {
    id: "stable-yield",
    name: "Stable Yield Optimizer",
    status: "SOON",
    fee: "10%",
    risk: "Low",
    riskColor: "text-green-400",
    apy: "8.2%",
    drawdown: "-2.1%",
    sharpe: "3.21",
    tvl: "—",
    contract: "0x0000000000000000000000000000000000000000",
    auditUrl: "https://github.com",
    auditFirm: "Not deployed",
    description:
      "Optimizes yield across USDC, USDT, and DAI money markets. Automatically rotates deposits to the highest-APY lending pool, with risk controls to avoid protocols below a minimum TVL or audit score threshold.",
    deployed: false,
    active: false,
  },
  {
    id: "momentum",
    name: "Momentum Capture",
    status: "SOON",
    fee: "18%",
    risk: "High",
    riskColor: "text-red-400",
    apy: "45.0%",
    drawdown: "-28.5%",
    sharpe: "1.22",
    tvl: "—",
    contract: "0x0000000000000000000000000000000000000000",
    auditUrl: "https://github.com",
    auditFirm: "Not deployed",
    description:
      "Rides strong trending markets using multi-timeframe momentum signals. Enters high-conviction breakouts and exits when trend reversal is detected, with a strict stop-loss mechanism protecting against flash crashes.",
    deployed: false,
    active: false,
  },
];

// ── Donut centre label ────────────────────────────────────
function DonutLabel({ cx, cy, totalValue }: { cx: number; cy: number; totalValue: number }) {
  return (
    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
      <tspan x={cx} dy="-0.6em" fontSize="13" fill="var(--color-muted-foreground)">Total</tspan>
      <tspan x={cx} dy="1.4em" fontSize="18" fontWeight="bold" fill="var(--color-foreground)">
        ${(totalValue / 1000).toFixed(1)}k
      </tspan>
    </text>
  );
}

// ── Custom tooltip ────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (active && payload?.length) {
    return (
      <div className="glass-card px-4 py-3 text-sm shadow-xl">
        <p className="text-muted-foreground mb-1">{label}</p>
        <p className="font-bold text-foreground text-base">
          ${payload[0].value.toLocaleString()}
        </p>
      </div>
    );
  }
  return null;
}

// ── Dashboard skeleton ────────────────────────────────────
function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto pt-8 pb-24 px-4 md:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="flex gap-3">
          <Skeleton className="h-10 w-28 rounded-xl" />
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="glass-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded-full" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        ))}
      </div>

      {/* Chart + allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-8 w-32" />
            </div>
            <Skeleton className="h-9 w-40 rounded-lg" />
          </div>
          <Skeleton className="h-[220px] w-full rounded-xl" />
        </div>
        <div className="glass-card p-6 space-y-4">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-[180px] w-full rounded-xl" />
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-border/30">
              <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-2 w-3/4" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strategy crates */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 mb-5">
          <Skeleton className="h-6 w-6 rounded" />
          <div className="space-y-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-72" />
          </div>
        </div>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="glass-card p-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-12 w-12 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-64" />
              </div>
              <div className="hidden md:flex gap-6">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="space-y-1 text-center">
                    <Skeleton className="h-4 w-12 mx-auto" />
                    <Skeleton className="h-3 w-10 mx-auto" />
                  </div>
                ))}
              </div>
              <Skeleton className="h-5 w-5 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Section animation wrapper ─────────────────────────────
const sectionVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.03, duration: 0.2, ease: "easeOut" as const },
  }),
};

// ── Not connected ─────────────────────────────────────────
function NotConnected() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6"
    >
      <div className="w-24 h-24 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mb-8 glow-primary">
        <Wallet className="w-12 h-12 text-primary" />
      </div>
      <h2 className="text-3xl font-bold mb-3 text-foreground">Get Started</h2>
      <p className="text-muted-foreground text-lg max-w-md mb-8">
        Create or connect your wallet to access your Q5 dashboard — portfolio value, asset breakdown, and strategy controls.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 items-center">
        <Button
          onClick={() => window.location.href = "/wallet"}
          className="bg-primary text-white hover:bg-primary/90 glow-primary px-7 h-11 rounded-xl"
          data-testid="button-connect-wallet"
        >
          <Wallet size={16} className="mr-2" />
          Create / Open Wallet
        </Button>
        <Button
          variant="outline"
          className="flex items-center gap-2 border-primary/30 text-primary hover:bg-primary/10 px-6 h-11 rounded-xl"
          data-testid="button-try-demo"
        >
          <FlaskConical size={16} />
          Try Demo
        </Button>
      </div>
      <p className="text-xs text-muted-foreground/40 mt-5">Demo uses simulated data — no real funds involved.</p>
    </motion.div>
  );
}

// ── Main export ───────────────────────────────────────────
export default function Vault() {
  const { isConnected } = useWallet();
  const [timeRange, setTimeRange] = useState<"1D" | "1W" | "1M" | "ALL">("1M");
  const [openCrate, setOpenCrate] = useState<string | null>(null);
  const [riskTolerance, setRiskTolerance] = useState([15]);
  const [rebalanceSpeed, setRebalanceSpeed] = useState("Medium");
  const [stablePref, setStablePref] = useState("USDC");
  const [depositToken, setDepositToken] = useState("USDC");
  const [showDeposit, setShowDeposit] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isConnected) return;
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 0);
    return () => clearTimeout(t);
  }, [isConnected]);

  if (!isConnected) return <NotConnected />;
  if (loading) return <DashboardSkeleton />;

  const chartData = chartDataSets[timeRange];
  const isProfit = portfolioGrowth >= 0;

  return (
    <div className="max-w-7xl mx-auto pt-8 pb-24 px-4 md:px-8">
      {/* ── Page header ── */}
      <motion.div
        custom={0} variants={sectionVariants} initial="hidden" animate="visible"
        className="flex flex-wrap items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-3xl font-black text-gradient">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Real-time overview of your Q5 positions</p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="border-primary/40 text-primary hover:bg-primary/10 gap-2"
            onClick={() => setShowDeposit(!showDeposit)}
            data-testid="button-toggle-deposit"
          >
            <ArrowDownLeft size={15} /> Deposit
          </Button>
          <Button
            variant="outline"
            className="border-primary/20 text-muted-foreground hover:text-primary hover:bg-primary/10 gap-2"
            data-testid="button-withdraw"
          >
            <ArrowUpLeft size={15} /> Withdraw
          </Button>
        </div>
      </motion.div>

      {/* ── Quick deposit panel ── */}
      <AnimatePresence>
        {showDeposit && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-6"
          >
            <div className="glass-card p-6 border-primary/30">
              <h3 className="font-bold mb-4 flex items-center gap-2 text-lg">
                <ArrowDownLeft size={18} className="text-primary" /> Quick Deposit
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="text-xs text-muted-foreground mb-2 block">Token</label>
                  <Select defaultValue={depositToken} onValueChange={setDepositToken}>
                    <SelectTrigger className="h-11 border-primary/30" data-testid="select-token">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USDC">USDC</SelectItem>
                      <SelectItem value="WETH">WETH</SelectItem>
                      <SelectItem value="cbBTC">cbBTC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-2 block">Amount</label>
                  <Input placeholder="0.00" type="number" className="h-11 border-primary/30" data-testid="input-deposit-amount" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-2 block">Strategy</label>
                  <Select defaultValue="correlation">
                    <SelectTrigger className="h-11 border-primary/30" data-testid="select-strategy">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="correlation">Correlation & Decoupling</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  className="bg-primary text-white glow-primary h-11"
                  data-testid="button-deposit"
                  onClick={() => {
                    toast.success("Deposit submitted!", {
                      description: "Your transaction has been submitted to the network.",
                    });
                  }}
                >
                  Deposit
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Top stat strip ── */}
      <motion.div custom={1} variants={sectionVariants} initial="hidden" animate="visible"
        className="mb-6 rounded-xl border overflow-hidden"
        style={{ borderColor: "var(--panel-border)", background: "var(--panel-bg)" }}
      >
        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0"
          style={{ "--tw-divide-opacity": 1, borderColor: "var(--panel-divider)" } as React.CSSProperties}>
          {[
            {
              label: "Total Value",
              value: `$${totalPortfolio.toLocaleString()}`,
              sub: isProfit ? `+${portfolioGrowthPct}% all-time` : `${portfolioGrowthPct}% all-time`,
              subColor: isProfit ? "text-green-400" : "text-red-400",
            },
            {
              label: "Deposited",
              value: `$${depositedAmount.toLocaleString()}`,
              sub: "Your principal",
              subColor: "text-muted-foreground",
            },
            {
              label: "Net Profit",
              value: `+$${portfolioGrowth.toLocaleString()}`,
              sub: "After fees",
              subColor: "text-green-400",
            },
            {
              label: "Active Strategy",
              value: "Correlation",
              sub: "15% perf fee · LIVE",
              subColor: "text-primary",
            },
          ].map((stat) => (
            <div key={stat.label} className="px-5 py-4" style={{ borderColor: "var(--panel-divider)" }}>
              <div className="text-[11px] text-muted-foreground/70 uppercase tracking-wide font-medium mb-1.5">
                {stat.label}
              </div>
              <div className="text-xl font-bold tracking-tight text-foreground">{stat.value}</div>
              <div className={`text-xs mt-0.5 ${stat.subColor}`}>{stat.sub}</div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ── Chart + Allocation ── */}
      <motion.div custom={2} variants={sectionVariants} initial="hidden" animate="visible"
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6"
      >
        {/* Portfolio chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <div>
              <h2 className="text-lg font-bold">Portfolio Performance</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-2xl font-black">${totalPortfolio.toLocaleString()}</span>
                <span className={`flex items-center gap-0.5 text-sm font-semibold ${isProfit ? "text-green-400" : "text-red-400"}`}>
                  {isProfit ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  +{portfolioGrowthPct}%
                </span>
              </div>
            </div>
            <div className="flex gap-1 p-1 rounded-lg border border-primary/20 bg-muted/40">
              {(["1D", "1W", "1M", "ALL"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTimeRange(t)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                    timeRange === t ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                  data-testid={`button-timerange-${t}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7C6FA0" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#7C6FA0" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={["auto", "auto"]} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} width={48} />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#7C6FA0"
                strokeWidth={2.5}
                fill="url(#portfolioGradient)"
                dot={false}
                activeDot={{ r: 5, fill: "#6B7A3A", stroke: "#fff", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Asset allocation */}
        <div className="glass-card p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold">Asset Allocation</h2>

          {/* Donut chart with centred label via absolute positioning */}
          <div className="relative flex justify-center">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={assetAllocation}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={4}
                  dataKey="value"
                  labelLine={false}
                  strokeWidth={0}
                >
                  {assetAllocation.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      opacity={0.92}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload?.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="glass-card px-3 py-2 text-xs shadow-xl flex items-center gap-2">
                          <TokenLogo symbol={d.name} size={18} />
                          <div>
                            <p className="font-bold text-foreground">{d.name}</p>
                            <p className="text-muted-foreground">${d.amount.toLocaleString()}</p>
                            <p className="text-primary font-semibold">{d.value}%</p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Absolute centre label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs text-muted-foreground">Total</span>
              <span className="text-xl font-black text-foreground">${(totalPortfolio / 1000).toFixed(1)}k</span>
            </div>
          </div>

          {/* Asset rows */}
          <div className="space-y-2 flex-1">
            {assetAllocation.map((asset) => (
              <div
                key={asset.name}
                className="flex items-center gap-3 p-3 rounded-xl border border-border/30 bg-muted/30 hover:bg-muted/50 transition-colors"
                data-testid={`row-asset-${asset.name.toLowerCase()}`}
              >
                {/* Token logo */}
                <div
                  className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center p-1 shadow-sm"
                  style={{ background: `${asset.color}22`, border: `1.5px solid ${asset.color}50` }}
                >
                  <TokenLogo symbol={asset.name} size={26} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-sm text-foreground">{asset.name}</span>
                    <span className="font-bold text-sm text-foreground">${asset.amount.toLocaleString()}</span>
                  </div>
                  {/* Mini bar */}
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${asset.value}%`, backgroundColor: asset.color }}
                    />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-muted-foreground">{asset.value}%</span>
                    <span className={`text-xs font-medium ${asset.change > 0 ? "text-green-500" : asset.change < 0 ? "text-red-500" : "text-muted-foreground"}`}>
                      {asset.change > 0 ? "+" : ""}{asset.change.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-2.5 rounded-xl bg-primary/5 border border-primary/10 text-xs text-muted-foreground text-center">
            Managed by Correlation &amp; Decoupling strategy
          </div>
        </div>
      </motion.div>

      {/* ── Strategy Crates ── */}
      <motion.div custom={3} variants={sectionVariants} initial="hidden" animate="visible"
        className="mb-2"
      >
        <div className="flex items-center gap-3 mb-5">
          <Package2 size={22} className="text-primary" />
          <div>
            <h2 className="text-xl font-bold">Strategy Crates</h2>
            <p className="text-sm text-muted-foreground">Select and configure algorithmic strategies for your vault</p>
          </div>
        </div>

        <div className="space-y-4">
          {strategyCrates.map((crate) => {
            const isOpen = openCrate === crate.id;
            return (
              <motion.div
                key={crate.id}
                layout
                className={`glass-card overflow-hidden transition-all duration-200 ${crate.active ? "border-primary/40" : ""} ${!crate.deployed ? "opacity-80" : ""}`}
              >
                {/* Crate header */}
                <button
                  className="w-full p-6 flex items-center justify-between gap-4 text-left"
                  onClick={() => setOpenCrate(isOpen ? null : crate.id)}
                  data-testid={`button-crate-${crate.id}`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Crate icon */}
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      crate.active ? "bg-primary/20 border border-primary/40" :
                      crate.deployed ? "bg-primary/10 border border-primary/20" :
                      "bg-muted border border-border"
                    }`}>
                      {crate.deployed ? (
                        isOpen ? <Unlock size={20} className="text-primary" /> : <Package2 size={20} className="text-primary" />
                      ) : (
                        <Lock size={20} className="text-muted-foreground" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-bold text-base truncate">{crate.name}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          crate.status === "LIVE"
                            ? "bg-green-500/20 text-green-400 border border-green-500/30"
                            : "bg-muted text-muted-foreground border border-border"
                        }`}>
                          {crate.status}
                        </span>
                        {crate.active && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/30 shrink-0">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <TrendingUp size={11} className="text-green-400" />
                          APY {crate.apy}
                        </span>
                        <span className="flex items-center gap-1">
                          <ShieldAlert size={11} />
                          Risk: <span className={crate.riskColor}>{crate.risk}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Zap size={11} className="text-primary" />
                          {crate.fee} perf fee
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="hidden md:grid grid-cols-3 gap-6 text-center">
                      {[
                        { label: "Hist. APY", value: crate.apy, color: "text-green-400" },
                        { label: "Max DD", value: crate.drawdown, color: "text-orange-400" },
                        { label: "Sharpe", value: crate.sharpe, color: "text-foreground" },
                      ].map((m) => (
                        <div key={m.label}>
                          <div className={`font-bold text-sm ${m.color}`}>{m.value}</div>
                          <div className="text-xs text-muted-foreground">{m.label}</div>
                        </div>
                      ))}
                    </div>
                    <div className="text-muted-foreground">
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>
                </button>

                {/* Crate body */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-6 border-t border-primary/10 pt-5">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          {/* Left: description + metrics + detail */}
                          <div>
                            <p className="text-muted-foreground text-sm leading-relaxed mb-5">{crate.description}</p>

                            {/* Key metrics */}
                            <div className="rounded-xl border overflow-hidden mb-5"
                              style={{ borderColor: "var(--panel-border)", background: "var(--panel-bg)" }}>
                              <div className="grid grid-cols-4 divide-x"
                                style={{ borderColor: "var(--panel-divider)" }}>
                                {[
                                  { label: "APY", value: crate.apy, color: "text-green-400" },
                                  { label: "Max DD", value: crate.drawdown, color: "text-orange-400" },
                                  { label: "Sharpe", value: crate.sharpe, color: "text-foreground" },
                                  { label: "TVL", value: crate.tvl, color: "text-primary" },
                                ].map((m) => (
                                  <div key={m.label} className="px-3 py-3 text-center"
                                    style={{ borderColor: "var(--panel-divider)" }}>
                                    <div className={`text-base font-bold ${m.color}`}>{m.value}</div>
                                    <div className="text-[11px] text-muted-foreground/70 uppercase tracking-wide mt-0.5">{m.label}</div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Historical APY chart */}
                            <div className="mb-5">
                              <h5 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
                                <BarChart3 size={12} /> 6-Month APY History
                              </h5>
                              <div className="h-24 w-full rounded-xl border border-primary/10 bg-primary/5 overflow-hidden px-2 py-1">
                                <ResponsiveContainer width="100%" height="100%">
                                  <LineChart data={apyHistory[crate.id]} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
                                    <XAxis dataKey="month" tick={{ fill: "var(--color-muted-foreground)", fontSize: 9 }} axisLine={false} tickLine={false} />
                                    <Tooltip
                                      content={({ active, payload, label }) => {
                                        if (active && payload?.length) {
                                          return (
                                            <div className="glass-card px-2 py-1.5 text-xs shadow-xl">
                                              <p className="font-bold text-green-400">{payload[0].value}% APY</p>
                                            </div>
                                          );
                                        }
                                        return null;
                                      }}
                                    />
                                    <Line type="monotone" dataKey="apy" stroke="#22c55e" strokeWidth={2} dot={{ r: 3, fill: "#22c55e", strokeWidth: 0 }} activeDot={{ r: 4 }} />
                                  </LineChart>
                                </ResponsiveContainer>
                              </div>
                            </div>

                            {/* Contract + audit */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/40">
                                <div className="flex items-center gap-2">
                                  <Code2 size={13} className="text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">Contract</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs text-foreground">
                                    {crate.contract.slice(0, 8)}...{crate.contract.slice(-6)}
                                  </span>
                                  {crate.deployed && (
                                    <a
                                      href={`https://sepolia.basescan.org/address/${crate.contract}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-primary hover:text-primary/80"
                                    >
                                      <ExternalLink size={12} />
                                    </a>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/40">
                                <div className="flex items-center gap-2">
                                  <ShieldCheck size={13} className="text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">Audit</span>
                                </div>
                                <a
                                  href={crate.auditUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1 text-xs text-amber-500 hover:text-amber-400 transition-colors"
                                >
                                  {crate.auditFirm} <ExternalLink size={11} />
                                </a>
                              </div>

                              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/40">
                                <div className="flex items-center gap-2">
                                  <DollarSign size={13} className="text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">Performance Fee</span>
                                </div>
                                <span className="text-xs font-semibold text-foreground">{crate.fee} on profits</span>
                              </div>
                            </div>

                            {!crate.deployed && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/40 border border-border rounded-xl p-3 mt-4">
                                <AlertTriangle size={14} className="text-orange-400 shrink-0" />
                                This strategy is under development and not yet available.
                              </div>
                            )}
                          </div>

                          {/* Right: risk config */}
                          <div className={`${!crate.deployed ? "opacity-40 pointer-events-none" : ""}`}>
                            <h4 className="font-bold mb-4 flex items-center gap-2 text-sm">
                              <ShieldAlert size={15} className="text-primary" /> Risk Parameters
                            </h4>

                            <div className="space-y-5">
                              <div>
                                <div className="flex justify-between mb-2 text-sm">
                                  <span className="text-muted-foreground">Drawdown Tolerance</span>
                                  <span className="font-bold text-primary">{riskTolerance[0]}%</span>
                                </div>
                                <Slider
                                  value={riskTolerance}
                                  onValueChange={setRiskTolerance}
                                  max={50} step={1}
                                  data-testid="slider-risk"
                                />
                                <div className="flex gap-2 mt-2">
                                  {[5, 10, 20, 30].map((v) => (
                                    <button
                                      key={v}
                                      onClick={() => setRiskTolerance([v])}
                                      className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${riskTolerance[0] === v ? "bg-primary text-white border-primary" : "border-primary/30 text-muted-foreground hover:border-primary/60"}`}
                                      data-testid={`button-risk-${v}`}
                                    >
                                      {v}%
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <label className="text-sm text-muted-foreground block mb-2">Rebalance Speed</label>
                                <div className="flex gap-1.5 p-1 rounded-lg border border-primary/20 bg-black/10">
                                  {["Slow", "Medium", "Fast"].map((s) => (
                                    <button
                                      key={s}
                                      onClick={() => setRebalanceSpeed(s)}
                                      className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${rebalanceSpeed === s ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
                                      data-testid={`button-speed-${s.toLowerCase()}`}
                                    >
                                      {s}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <label className="text-sm text-muted-foreground block mb-2">Stable Preference</label>
                                <div className="flex gap-1.5 p-1 rounded-lg border border-primary/20 bg-black/10">
                                  {["USDC", "USDT", "DAI", "Mix"].map((p) => (
                                    <button
                                      key={p}
                                      onClick={() => setStablePref(p)}
                                      className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${stablePref === p ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
                                      data-testid={`button-stable-${p.toLowerCase()}`}
                                    >
                                      {p}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <Button
                              className={`w-full mt-5 h-11 font-bold ${crate.active ? "bg-green-600 hover:bg-green-700 text-white" : "bg-primary hover:bg-primary/90 text-white glow-primary"}`}
                              disabled={!crate.deployed}
                              data-testid={`button-activate-${crate.id}`}
                              onClick={() => {
                                if (!crate.active && crate.deployed) {
                                  toast.success("Strategy activated!", {
                                    description: `${crate.name} is now managing your vault.`,
                                  });
                                }
                              }}
                            >
                              {crate.active ? (
                                <span className="flex items-center gap-2"><Star size={15} /> Currently Active</span>
                              ) : (
                                <span className="flex items-center gap-2"><Unlock size={15} /> Activate Strategy</span>
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

function ArrowUpLeft({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="17" y1="17" x2="7" y2="7" />
      <polyline points="7 17 7 7 17 7" />
    </svg>
  );
}
