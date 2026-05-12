/** Q5 Oracle report generator — rule-based, no LLM. */
import type { OracleSnapshot } from "./oracle.js";
import type { TechIndicators } from "./indicators.js";

function fmt(n: number, decimals = 2): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${n.toLocaleString("en-US", { maximumFractionDigits: decimals })}`;
  return `$${n.toFixed(n < 1 ? 6 : decimals)}`;
}

function pct(n: number): string { return `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`; }

function rsiLabel(r: number): string {
  if (r >= 80) return "extremely overbought — reversal risk is high";
  if (r >= 70) return "overbought — momentum may be exhausting";
  if (r >= 60) return "mildly elevated — uptrend intact, watch for pullback";
  if (r >= 45) return "neutral zone — no strong directional bias";
  if (r >= 30) return "mildly oversold — potential accumulation zone";
  if (r >= 20) return "oversold — historically a buy zone, but trend may continue";
  return "extremely oversold — capitulation territory";
}

function trendLabel(t: TechIndicators["trendStrength"]): string {
  const m: Record<string, string> = {
    "strong bull": "strongly bullish — all EMAs aligned upward",
    "bull":         "bullish — short-term EMA above long-term",
    "bear":         "bearish — short-term EMA below long-term",
    "strong bear":  "strongly bearish — all EMAs aligned downward",
    "neutral":      "neutral — mixed EMA signals",
  };
  return m[t] ?? "neutral";
}

function macdSignal(m: TechIndicators["macd"]): string {
  if (m.macd > 0 && m.histogram > 0) return "bullish — MACD above signal line with positive histogram";
  if (m.macd > 0 && m.histogram < 0) return "bullish momentum fading — histogram turning negative";
  if (m.macd < 0 && m.histogram < 0) return "bearish — MACD below signal line";
  if (m.macd < 0 && m.histogram > 0) return "bearish momentum weakening — potential reversal building";
  return "neutral";
}

function bbSignal(bb: TechIndicators["bollinger"], price: number): string {
  if (bb.pctB > 0.95) return `price touching upper band (${fmt(bb.upper)}) — overbought on Bollinger`;
  if (bb.pctB < 0.05) return `price near lower band (${fmt(bb.lower)}) — oversold on Bollinger`;
  if (bb.width < 0.05) return "bands tightening (squeeze) — volatility expansion imminent";
  return `price at ${(bb.pctB * 100).toFixed(0)}th %ile of band — normal range`;
}

function congestionLabel(c: string): string {
  return { low: "low — fast and cheap to transact", medium: "moderate — normal activity", high: "high — network under load" }[c] ?? "unknown";
}

export interface OracleSignal { signal: string; confidence: string; rationale: string; }

export function computeSignal(snap: OracleSnapshot): OracleSignal {
  const ind = snap.indicators;
  let bull = 0; let bear = 0;

  if (ind.rsi < 30) bull += 2; else if (ind.rsi < 45) bull += 1;
  else if (ind.rsi > 70) bear += 2; else if (ind.rsi > 60) bear += 1;

  if (ind.trendStrength === "strong bull") bull += 2;
  else if (ind.trendStrength === "bull") bull += 1;
  else if (ind.trendStrength === "strong bear") bear += 2;
  else if (ind.trendStrength === "bear") bear += 1;

  if (ind.goldenCross) bull += 3;
  if (ind.deathCross) bear += 3;
  if (ind.macd.macd > 0 && ind.macd.histogram > 0) bull += 1;
  else if (ind.macd.macd < 0 && ind.macd.histogram < 0) bear += 1;
  if (ind.bollinger.pctB < 0.1) bull += 1; else if (ind.bollinger.pctB > 0.9) bear += 1;
  if (snap.chainTvl.change7dPct > 5) bull += 1; else if (snap.chainTvl.change7dPct < -5) bear += 1;

  const total = bull + bear;
  if (total === 0) return { signal: "NEUTRAL", confidence: "Low", rationale: "Insufficient data to form a directional bias." };

  const bullPct = bull / total * 100;
  if (bullPct >= 70) return {
    signal: "ACCUMULATE", confidence: bullPct >= 85 ? "High" : "Medium",
    rationale: `Multiple bullish confluences: RSI=${ind.rsi.toFixed(1)}, trend=${ind.trendStrength}, MACD positive, Base TVL ${pct(snap.chainTvl.change7dPct)} 7d. Favors long positions with stop below ${fmt(ind.support)}.`,
  };
  if (bullPct >= 55) return {
    signal: "CAUTIOUS BUY", confidence: "Low-Medium",
    rationale: `More bullish signals than bearish but no strong conviction. RSI=${ind.rsi.toFixed(1)}, trend=${ind.trendStrength}. Consider scaling in slowly.`,
  };
  if (bullPct <= 30) return {
    signal: "REDUCE", confidence: bullPct <= 15 ? "High" : "Medium",
    rationale: `Multiple bearish confluences: RSI=${ind.rsi.toFixed(1)}, trend=${ind.trendStrength}, Base TVL ${pct(snap.chainTvl.change7dPct)} 7d. Favors reducing exposure.`,
  };
  if (bullPct <= 45) return {
    signal: "CAUTIOUS SELL", confidence: "Low-Medium",
    rationale: `More bearish than bullish signals. RSI=${ind.rsi.toFixed(1)}. Monitor closely.`,
  };
  return { signal: "HOLD", confidence: "Medium", rationale: "Balanced signals — no clear directional edge. Wait for a catalyst or breakout confirmation." };
}

function answerQuestion(q: string, snap: OracleSnapshot): string {
  const ql = q.toLowerCase();
  const ind = snap.indicators;
  const price = snap.priceUsd;

  if (/buy|good time|entry|accumulate/.test(ql)) {
    const sig = computeSignal(snap);
    return `Based on oracle data for **${snap.coinName}**:\n\n- **Signal: ${sig.signal}** (Confidence: ${sig.confidence})\n- RSI at **${ind.rsi.toFixed(1)}** — ${rsiLabel(ind.rsi)}\n- Trend: **${trendLabel(ind.trendStrength)}**\n- Support at **${fmt(ind.support)}**, giving a floor to buy against\n\n${sig.rationale}\n\nAlways use stop-losses and size positions appropriately. Not financial advice.`;
  }
  if (/support|resistance|level|floor|ceiling/.test(ql)) {
    return `Key price levels for **${snap.coinName}** (30-day pivot analysis):\n\n- **Support:** ${fmt(ind.support)} — ${ind.pctFromSupport.toFixed(1)}% below current price (${fmt(price)})\n- **Resistance:** ${fmt(ind.resistance)} — ${ind.pctFromResistance.toFixed(1)}% above current\n- A break below ${fmt(ind.support)} = bearish, potential cascade selling\n- A break above ${fmt(ind.resistance)} with volume = bullish confirmation\n`;
  }
  if (/drop|fall|crash|dump|down|dip/.test(ql)) {
    const prices = snap.prices;
    if (prices.length >= 2) {
      const peak = Math.max(...prices);
      const peakIdx = prices.indexOf(peak);
      const trough = Math.min(...prices.slice(peakIdx));
      const dropPct = peak ? (trough - peak) / peak * 100 : 0;
      return `Biggest drawdown for **${snap.coinName}** in charted period:\n\n- Peak: **${fmt(peak)}**\n- Subsequent trough: **${fmt(trough)}**\n- Max drawdown: **${pct(dropPct)}**\n\nCurrent 24h: **${pct(snap.pct24h)}** | 7d: **${pct(snap.pct7d)}**. RSI at **${ind.rsi.toFixed(1)}** — ${rsiLabel(ind.rsi)}.\n`;
    }
  }
  if (/ath|all.time high|peak|record/.test(ql)) {
    const distLabel = snap.pctFromAth < -50
      ? "Still significantly below ATH — recovery potential exists but macro conditions need to align."
      : snap.pctFromAth > -20
      ? "Close to ATH — could face strong resistance near previous all-time highs."
      : "Mid-recovery phase — watch for breakout attempts toward previous highs.";
    return `**${snap.coinName}** ATH comparison:\n\n- ATH: **${fmt(snap.ath)}** (${snap.athDate})\n- Current: **${fmt(price)}**\n- Distance from ATH: **${pct(snap.pctFromAth)}**\n\n${distLabel}\n`;
  }
  if (/chain|on.chain|base|tvl|defi|protocol/.test(ql)) {
    const cs = snap.chainStats;
    const tvl = snap.chainTvl;
    const protos = snap.topProtocols.slice(0, 3).map(p => `**${p.name}** (${fmt(p.tvl)})`).join(", ");
    return `**Base Chain on-chain oracle data:**\n\n- Block: #${cs.blockNumber.toLocaleString()} | Gas: ${cs.gasGwei.toFixed(6)} Gwei\n- Network congestion: **${cs.congestion}**\n- Base Chain TVL: **${fmt(tvl.tvl)}** (${pct(tvl.change7dPct)} 7d)\n${protos ? `- Top protocols: ${protos}\n` : ""}`;
  }

  const sig = computeSignal(snap);
  return `Oracle analysis for **${snap.coinName}** at **${fmt(price)}**:\n\n- Signal: **${sig.signal}** | Confidence: ${sig.confidence}\n- RSI: **${ind.rsi.toFixed(1)}** — ${rsiLabel(ind.rsi)}\n- Trend: **${trendLabel(ind.trendStrength)}**\n- Support: ${fmt(ind.support)} | Resistance: ${fmt(ind.resistance)}\n\n${sig.rationale}\n`;
}

export function buildReport(snap: OracleSnapshot): string {
  const ind = snap.indicators;
  const price = snap.priceUsd;
  const cs = snap.chainStats;
  const tvl = snap.chainTvl;
  const sig = computeSignal(snap);
  const lines: string[] = [];

  if (snap.question) {
    lines.push(`# Q5 Oracle: ${snap.coinName} — Query\n`);
    lines.push(`**Query:** _${snap.question}_\n\n`);
    lines.push(answerQuestion(snap.question, snap));
    lines.push("\n---\n\n## Supporting Oracle Data\n");
  } else {
    lines.push(`# Q5 Oracle Intelligence: ${snap.coinName}\n`);
    lines.push(`Comprehensive on-chain + market analysis. Base block **#${cs.blockNumber.toLocaleString()}**.\n\n`);
  }

  lines.push("## Price Action\n");
  lines.push(`- Current price: **${fmt(price, price < 1 ? 6 : 2)}** | 24h range: ${fmt(snap.low24h)} – ${fmt(snap.high24h)}\n`);
  lines.push(`- Performance: **${pct(snap.pct24h)} (24h)** · ${pct(snap.pct7d)} (7d) · ${pct(snap.pct30d)} (30d)\n`);
  if (snap.ath) lines.push(`- Distance from ATH (${fmt(snap.ath)} on ${snap.athDate}): **${pct(snap.pctFromAth)}**\n`);
  lines.push(`- Market cap: **${fmt(snap.marketCap)}** | 24h volume: **${fmt(snap.volume24h)}**\n`);
  const volMcap = snap.marketCap ? snap.volume24h / snap.marketCap * 100 : 0;
  if (volMcap > 20) lines.push(`- Volume/MCap: **${volMcap.toFixed(1)}%** — unusually high, expect volatility\n`);
  else if (volMcap > 10) lines.push(`- Volume/MCap: ${volMcap.toFixed(1)}% — elevated liquidity event\n`);

  lines.push("\n## Technical Indicators\n");
  lines.push(`- **RSI(14): ${ind.rsi.toFixed(1)}** — ${rsiLabel(ind.rsi)}\n`);
  lines.push(`- **MACD:** ${macdSignal(ind.macd)}\n`);
  lines.push(`- **Bollinger Bands:** ${bbSignal(ind.bollinger, price)}\n`);
  lines.push(`- **EMA Stack:** EMA20=${fmt(ind.ema20)} · EMA50=${fmt(ind.ema50)} · EMA200=${fmt(ind.ema200)}\n`);
  lines.push(`- **Trend regime:** ${trendLabel(ind.trendStrength)}\n`);
  if (ind.goldenCross) lines.push("- **⚡ Golden Cross detected** — EMA20 crossed above EMA50, historically bullish signal\n");
  if (ind.deathCross) lines.push("- **⚠️ Death Cross detected** — EMA20 crossed below EMA50, historically bearish signal\n");
  lines.push(`- Price is **${ind.above200ema ? "above" : "below"} EMA200** — long-term trend is **${ind.above200ema ? "bullish" : "bearish"}**\n`);

  lines.push("\n## Support & Resistance\n");
  lines.push(`- **Key support:** ${fmt(ind.support)} (${ind.pctFromSupport.toFixed(1)}% below current)\n`);
  lines.push(`- **Key resistance:** ${fmt(ind.resistance)} (${ind.pctFromResistance.toFixed(1)}% above current)\n`);
  const rr = ind.pctFromSupport ? ind.pctFromResistance / Math.abs(ind.pctFromSupport) : 0;
  lines.push(`- Risk/reward ratio: **${rr.toFixed(1)}x** — ${rr > 2 ? "favorable long setup" : rr > 1 ? "moderate setup" : "limited upside vs. downside, caution"}\n`);

  const vol = ind.volume;
  if (vol.avg7d > 0) {
    lines.push("\n## Volume Analysis\n");
    lines.push(`- 7d avg: **${fmt(vol.avg7d)}** vs 30d avg: **${fmt(vol.avg30d)}**\n`);
    lines.push(`- Volume trend: **${vol.trend}**\n`);
    if (vol.spike) lines.push("- **Volume spike detected** — 2× 30-day average, significant market event\n");
    if (vol.trend === "increasing" && snap.pct24h > 0) lines.push("- Rising volume + rising price = **bullish confirmation** — smart money participating\n");
    else if (vol.trend === "increasing" && snap.pct24h < 0) lines.push("- Rising volume + falling price = **bearish distribution** — selling pressure accelerating\n");
    else if (vol.trend === "decreasing" && snap.pct24h > 0) lines.push("- Falling volume + rising price = **low conviction rally** — needs volume support to sustain\n");
  }

  lines.push("\n## Base Chain On-Chain Data\n");
  lines.push(`- **Block:** #${cs.blockNumber.toLocaleString()} | Block time: ${(cs.blockTimeMs / 1000).toFixed(1)}s\n`);
  lines.push(`- **Gas price:** ${cs.gasGwei.toFixed(6)} Gwei — congestion: **${congestionLabel(cs.congestion)}**\n`);
  lines.push(`- **Txs in last block:** ${cs.txInLastBlock}\n`);
  if (cs.usdcSupplyOnBase > 0) lines.push(`- **USDC supply on Base:** ${fmt(cs.usdcSupplyOnBase)} — on-chain stablecoin liquidity\n`);

  if (tvl.tvl > 0) {
    lines.push("\n## Base Chain DeFi (DeFiLlama)\n");
    lines.push(`- **Base Chain TVL:** ${fmt(tvl.tvl)} (${pct(tvl.change24hPct)} 24h · ${pct(tvl.change7dPct)} 7d · ${pct(tvl.change30dPct)} 30d)\n`);
    if (tvl.change7dPct > 5) lines.push("- **TVL growing** — capital flowing into Base DeFi, positive macro signal\n");
    else if (tvl.change7dPct < -5) lines.push("- **TVL declining** — capital outflow from Base DeFi, risk-off environment\n");
    else lines.push("- TVL stable — Base DeFi ecosystem holding steady\n");
  }

  if (snap.topProtocols.length > 0) {
    lines.push("\n## Top Protocols on Base\n");
    for (const p of snap.topProtocols) {
      const arrow = (p.change1d ?? 0) >= 0 ? "▲" : "▼";
      lines.push(`- **${p.name}** (${p.category}) — TVL: ${fmt(p.tvl)} ${arrow} ${Math.abs(p.change1d ?? 0).toFixed(1)}% 24h\n`);
    }
  }

  lines.push("\n## Oracle Signal\n");
  lines.push(`- **Signal: ${sig.signal}** | Confidence: ${sig.confidence}\n`);
  lines.push(`- ${sig.rationale}\n`);

  lines.push("\n---\n");
  lines.push("_Q5 Intelligence Oracle — data sourced from Base Chain RPC, DeFiLlama, and CoinGecko. Not financial advice._\n");

  return lines.join("");
}
