import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { Search, Sparkles, TrendingUp, TrendingDown, RefreshCw, Send, ChevronDown } from "lucide-react";
import { useTheme } from "@/lib/theme";

const API = import.meta.env.BASE_URL.replace(/\/$/, "");

interface CoinMarket {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d_in_currency?: number;
  total_volume: number;
}

interface HistoryPoint {
  date: string;
  price: number;
}

function fmt(n: number, decimals = 2) {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${n.toLocaleString("en-US", { maximumFractionDigits: decimals })}`;
  return `$${n.toFixed(n < 1 ? 6 : decimals)}`;
}

function pct(n: number) {
  const pos = n >= 0;
  return (
    <span className={pos ? "text-emerald-400" : "text-red-400"}>
      {pos ? "+" : ""}{n?.toFixed(2)}%
    </span>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-background/95 border border-primary/20 rounded-xl px-3 py-2 text-xs shadow-xl">
      <p className="text-muted-foreground mb-0.5">{label}</p>
      <p className="font-bold text-foreground">{fmt(payload[0].value)}</p>
    </div>
  );
}

function MarkdownContent({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-sm">
      {lines.map((line, i) => {
        if (line.startsWith("## ")) {
          return <h3 key={i} className="text-base font-bold text-foreground mt-4 mb-1 first:mt-0">{line.slice(3)}</h3>;
        }
        if (line.startsWith("# ")) {
          return <h2 key={i} className="text-lg font-black text-foreground mt-4 mb-1 first:mt-0">{line.slice(2)}</h2>;
        }
        if (line.startsWith("- ") || line.startsWith("• ")) {
          const content = line.slice(2);
          return (
            <div key={i} className="flex gap-2">
              <span className="text-primary mt-0.5 shrink-0">·</span>
              <span className="text-muted-foreground" dangerouslySetInnerHTML={{ __html: boldify(content) }} />
            </div>
          );
        }
        if (line.trim() === "") return <div key={i} className="h-1" />;
        return (
          <p key={i} className="text-muted-foreground leading-relaxed"
            dangerouslySetInnerHTML={{ __html: boldify(line) }} />
        );
      })}
    </div>
  );
}

function boldify(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-foreground font-semibold">$1</strong>')
    .replace(/`(.+?)`/g, '<code class="text-primary font-mono text-xs bg-primary/10 px-1 rounded">$1</code>');
}

export default function Intelligence() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const cardBg = isDark
    ? "rgba(20,15,40,0.6)"
    : "rgba(255,255,255,0.85)";
  const tickColor = isDark ? "#888" : "#999";
  const gridColor = isDark ? "rgba(124,111,160,0.08)" : "rgba(124,111,160,0.12)";

  const [coins, setCoins] = useState<CoinMarket[]>([]);
  const [coinsLoading, setCoinsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CoinMarket | null>(null);
  const [marketData, setMarketData] = useState<Record<string, unknown> | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [historyDays, setHistoryDays] = useState(30);
  const [loadingMarket, setLoadingMarket] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [question, setQuestion] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const analysisRef = useRef<HTMLDivElement>(null);
  const rawHistory = useRef<{ prices: [number, number][] }>({ prices: [] });

  useEffect(() => {
    fetch(`${API}/api/intelligence/coins`)
      .then(r => r.json())
      .then((data: CoinMarket[]) => {
        setCoins(data);
        setCoinsLoading(false);
        if (data.length > 0) selectCoin(data[0]);
      })
      .catch(() => setCoinsLoading(false));
  }, []);

  const loadHistory = useCallback(async (coinId: string, days: number) => {
    const r = await fetch(`${API}/api/intelligence/history/${coinId}?days=${days}`);
    const raw = await r.json() as { prices?: [number, number][] };
    if (!raw?.prices?.length) return;
    rawHistory.current = { prices: raw.prices };
    setHistory(
      raw.prices.map(([ts, p]: [number, number]) => ({
        date: new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        price: p,
      }))
    );
  }, []);

  const selectCoin = useCallback(async (coin: CoinMarket) => {
    setSelected(coin);
    setAnalysis("");
    setLoadingMarket(true);
    setDropdownOpen(false);
    try {
      const [mkt] = await Promise.all([
        fetch(`${API}/api/intelligence/market/${coin.id}`).then(r => r.json()),
        loadHistory(coin.id, historyDays),
      ]);
      setMarketData(mkt as Record<string, unknown>);
    } finally {
      setLoadingMarket(false);
    }
  }, [historyDays, loadHistory]);

  const changeHistoryDays = async (days: number) => {
    setHistoryDays(days);
    if (selected) await loadHistory(selected.id, days);
  };

  const runAnalysis = async (q?: string) => {
    if (!selected || !marketData) return;
    setAnalysis("");
    setAnalyzing(true);

    const body = JSON.stringify({
      coin: selected.name,
      marketData,
      history: rawHistory.current,
      question: q || undefined,
    });

    try {
      const res = await fetch(`${API}/api/intelligence/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";
        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          try {
            const json = JSON.parse(part.slice(6)) as { content?: string; done?: boolean; error?: string };
            if (json.content) setAnalysis(prev => prev + json.content);
            if (json.done || json.error) break;
          } catch {}
        }
      }
    } finally {
      setAnalyzing(false);
      setTimeout(() => analysisRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    }
  };

  const handleAsk = () => {
    if (!question.trim()) return;
    runAnalysis(question);
    setQuestion("");
  };

  const filtered = coins.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.symbol.toLowerCase().includes(search.toLowerCase())
  );

  const priceMin = history.length ? Math.min(...history.map(h => h.price)) * 0.995 : 0;
  const priceMax = history.length ? Math.max(...history.map(h => h.price)) * 1.005 : 0;
  const priceChange = history.length >= 2
    ? ((history[history.length - 1].price - history[0].price) / history[0].price) * 100
    : 0;
  const isUp = priceChange >= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 pt-6 pb-24 md:pb-6">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)" }}>
            <Sparkles size={17} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-foreground tracking-tight">
              Q5 <span className="text-gradient">Intelligence</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">Real-time market data · AI-powered analysis · CoinGecko</p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">

        {/* ── Left: Coin Selector ── */}
        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.05 } }}
          className="rounded-2xl border border-primary/15 overflow-hidden flex flex-col h-fit lg:h-[calc(100vh-160px)] lg:sticky lg:top-4"
          style={{ background: cardBg, backdropFilter: "blur(12px)" }}>

          <div className="p-3 border-b border-primary/10">
            <div className="flex items-center gap-2 bg-primary/5 border border-primary/12 rounded-xl px-3 py-2">
              <Search size={13} className="text-muted-foreground shrink-0" />
              <input
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 outline-none"
                placeholder="Search coins…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {coinsLoading ? (
              <div className="p-4 space-y-2">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="h-12 rounded-xl bg-muted/20 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="p-2 space-y-0.5">
                {filtered.map(coin => {
                  const active = selected?.id === coin.id;
                  const pos = coin.price_change_percentage_24h >= 0;
                  return (
                    <button key={coin.id} onClick={() => selectCoin(coin)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150
                        ${active ? "bg-primary/15 border border-primary/20" : "hover:bg-primary/6 border border-transparent"}`}>
                      <img src={coin.image} alt={coin.name} className="w-7 h-7 rounded-full shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold truncate ${active ? "text-primary" : "text-foreground"}`}>
                          {coin.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground uppercase">{coin.symbol}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-foreground">{fmt(coin.current_price)}</p>
                        <p className={`text-[10px] font-semibold ${pos ? "text-emerald-400" : "text-red-400"}`}>
                          {pos ? "+" : ""}{coin.price_change_percentage_24h?.toFixed(2)}%
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>

        {/* ── Right: Chart + Analysis ── */}
        <div className="space-y-4 min-w-0">

          {selected ? (
            <>
              {/* Stats bar */}
              <motion.div key={selected.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-primary/15 p-4"
                style={{ background: cardBg, backdropFilter: "blur(12px)" }}>

                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <img src={selected.image} alt={selected.name} className="w-10 h-10 rounded-full" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-black text-foreground">{selected.name}</h2>
                        <span className="text-xs font-bold uppercase text-muted-foreground bg-primary/8 px-2 py-0.5 rounded-lg">
                          {selected.symbol}
                        </span>
                        <span className="text-xs text-muted-foreground">#{selected.market_cap_rank}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-2xl font-black text-foreground">{fmt(selected.current_price)}</span>
                        <span className="text-sm font-semibold">
                          {pct(selected.price_change_percentage_24h)}
                          <span className="text-muted-foreground font-normal text-xs ml-1">24h</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Market Cap</p>
                      <p className="text-sm font-bold text-foreground">{fmt(selected.market_cap)}</p>
                    </div>
                    <div className="w-px h-8 bg-border/40 mx-1" />
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">24h Volume</p>
                      <p className="text-sm font-bold text-foreground">{fmt(selected.total_volume)}</p>
                    </div>
                    <div className="w-px h-8 bg-border/40 mx-1" />
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">{historyDays}d Change</p>
                      <p className={`text-sm font-bold ${isUp ? "text-emerald-400" : "text-red-400"}`}>
                        {isUp ? "+" : ""}{priceChange.toFixed(2)}%
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Chart */}
              <div className="rounded-2xl border border-primary/15 p-4"
                style={{ background: cardBg, backdropFilter: "blur(12px)" }}>

                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {isUp
                      ? <TrendingUp size={15} className="text-emerald-400" />
                      : <TrendingDown size={15} className="text-red-400" />}
                    <span className="text-sm font-semibold text-foreground">Price History</span>
                  </div>
                  <div className="flex items-center gap-1 bg-primary/6 border border-primary/12 rounded-xl p-1">
                    {[7, 30, 90, 180].map(d => (
                      <button key={d} onClick={() => changeHistoryDays(d)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all
                          ${historyDays === d ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}>
                        {d}d
                      </button>
                    ))}
                  </div>
                </div>

                {history.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={history} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                      <defs>
                        <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor={isUp ? "#34d399" : "#f87171"} stopOpacity={0.25} />
                          <stop offset="95%" stopColor={isUp ? "#34d399" : "#f87171"} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: tickColor }} tickLine={false} axisLine={false}
                        interval={Math.floor(history.length / 5)} />
                      <YAxis domain={[priceMin, priceMax]} tick={{ fontSize: 10, fill: tickColor }}
                        tickLine={false} axisLine={false} width={70}
                        tickFormatter={(v: number) => fmt(v, v < 1 ? 4 : 0)} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="price" stroke={isUp ? "#34d399" : "#f87171"}
                        strokeWidth={2} fill="url(#priceGrad)" dot={false} activeDot={{ r: 4 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[220px] flex items-center justify-center">
                    <RefreshCw size={20} className="animate-spin text-muted-foreground/40" />
                  </div>
                )}
              </div>

              {/* AI Analysis */}
              <div className="rounded-2xl border border-primary/15 overflow-hidden"
                style={{ background: cardBg, backdropFilter: "blur(12px)" }}>

                <div className="flex items-center justify-between px-4 py-3 border-b border-primary/10">
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-primary" />
                    <span className="text-sm font-bold text-foreground">AI Intelligence</span>
                    {analyzing && (
                      <span className="text-[10px] text-primary bg-primary/10 px-2 py-0.5 rounded-full animate-pulse font-semibold">
                        Analyzing…
                      </span>
                    )}
                  </div>
                  <button onClick={() => runAnalysis()}
                    disabled={analyzing || loadingMarket}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white transition-all disabled:opacity-40 hover:opacity-90 active:scale-95"
                    style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)" }}>
                    {analyzing
                      ? <RefreshCw size={12} className="animate-spin" />
                      : <Sparkles size={12} />}
                    {analysis ? "Re-analyze" : "Analyze"}
                  </button>
                </div>

                <div className="px-4 py-4 min-h-[120px]" ref={analysisRef}>
                  <AnimatePresence mode="wait">
                    {analysis ? (
                      <motion.div key="analysis" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <MarkdownContent text={analysis} />
                      </motion.div>
                    ) : !analyzing ? (
                      <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="flex flex-col items-center justify-center py-8 gap-3 text-center">
                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                          style={{ background: "rgba(124,111,160,0.12)", border: "1px solid rgba(124,111,160,0.2)" }}>
                          <Sparkles size={20} className="text-primary/60" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">Ready to analyze {selected.name}</p>
                          <p className="text-xs text-muted-foreground mt-1">Click Analyze for a full AI market report, or ask a specific question below</p>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="flex items-center gap-3 py-8">
                        <div className="flex gap-1">
                          {[0, 1, 2].map(i => (
                            <div key={i} className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce"
                              style={{ animationDelay: `${i * 0.12}s` }} />
                          ))}
                        </div>
                        <span className="text-sm text-muted-foreground">Q5 Intelligence is reading the markets…</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Ask a question */}
                <div className="px-4 pb-4">
                  <div className="flex items-center gap-2 bg-primary/5 border border-primary/12 rounded-xl px-3 py-2">
                    <input
                      className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 outline-none"
                      placeholder={`Ask anything about ${selected.name}…`}
                      value={question}
                      onChange={e => setQuestion(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && handleAsk()}
                      disabled={analyzing}
                    />
                    <button onClick={handleAsk} disabled={!question.trim() || analyzing}
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-white transition-all disabled:opacity-30 hover:scale-105 active:scale-95 shrink-0"
                      style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)" }}>
                      <Send size={12} />
                    </button>
                  </div>

                  {/* Quick questions */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[
                      "What caused the biggest price drop?",
                      "Is it a good time to buy?",
                      "Key support & resistance levels?",
                      "Compare to its all-time high",
                    ].map(q => (
                      <button key={q} onClick={() => { setQuestion(q); }}
                        className="text-[10px] px-2 py-1 rounded-lg bg-primary/6 border border-primary/12 text-muted-foreground hover:text-foreground hover:bg-primary/12 transition-all">
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <div className="text-center">
                <Sparkles size={32} className="mx-auto mb-3 text-primary/30" />
                <p className="text-sm">Select a coin to begin analysis</p>
              </div>
            </div>
          )}

          {/* Mobile coin selector dropdown */}
          <div className="lg:hidden">
            <button onClick={() => setDropdownOpen(!dropdownOpen)}
              className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-2xl border border-primary/15 text-sm font-semibold text-foreground"
              style={{ background: cardBg }}>
              <span>{selected ? `${selected.name} (${selected.symbol.toUpperCase()})` : "Select a coin"}</span>
              <ChevronDown size={15} className={`transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
