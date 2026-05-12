"""Q5 Intelligence Oracle — report generator.

Produces structured markdown analysis from oracle snapshot data.
Streams tokens word-by-word via async generator.
No LLM involved — pure deterministic rule engine.
"""
import asyncio
from typing import Any, AsyncGenerator, Dict, Optional


def _fmt(n: float, decimals: int = 2) -> str:
    if n >= 1e9:
        return f"${n / 1e9:.2f}B"
    if n >= 1e6:
        return f"${n / 1e6:.2f}M"
    if n >= 1e3:
        return f"${n:,.{decimals}f}"
    return f"${n:.{max(decimals, 4 if n < 1 else decimals)}f}"


def _pct(n: float) -> str:
    sign = "+" if n >= 0 else ""
    return f"{sign}{n:.2f}%"


def _rsi_label(rsi: float) -> str:
    if rsi >= 80:
        return "extremely overbought — reversal risk is high"
    if rsi >= 70:
        return "overbought — momentum may be exhausting"
    if rsi >= 60:
        return "mildly elevated — uptrend intact, watch for pullback"
    if rsi >= 45:
        return "neutral zone — no strong directional bias"
    if rsi >= 30:
        return "mildly oversold — potential accumulation zone"
    if rsi >= 20:
        return "oversold — historically a buy zone, but trend may continue"
    return "extremely oversold — capitulation territory"


def _trend_label(trend: str) -> str:
    labels = {
        "strong bull": "strongly bullish — all EMAs aligned upward",
        "bull": "bullish — short-term EMA above long-term",
        "bear": "bearish — short-term EMA below long-term",
        "strong bear": "strongly bearish — all EMAs aligned downward",
    }
    return labels.get(trend, "neutral")


def _macd_signal(macd_data: Dict) -> str:
    m = macd_data.get("macd", 0)
    h = macd_data.get("histogram", 0)
    if m > 0 and h > 0:
        return "bullish — MACD above signal line with positive histogram"
    if m > 0 and h < 0:
        return "bullish momentum fading — histogram turning negative"
    if m < 0 and h < 0:
        return "bearish — MACD below signal line"
    if m < 0 and h > 0:
        return "bearish momentum weakening — potential reversal building"
    return "neutral"


def _bb_signal(bb: Dict, price: float) -> str:
    pct_b = bb.get("pct_b", 0.5)
    width = bb.get("width", 0)
    upper = bb.get("upper", price)
    lower = bb.get("lower", price)
    if pct_b > 0.95:
        return f"price touching upper band ({_fmt(upper)}) — overbought on Bollinger"
    if pct_b < 0.05:
        return f"price near lower band ({_fmt(lower)}) — oversold on Bollinger"
    squeeze = width < 0.05
    if squeeze:
        return "bands are tightening (squeeze) — volatility expansion imminent"
    return f"price mid-band at {pct_b * 100:.0f}%ile — normal range"


def _congestion_label(c: str) -> str:
    return {"low": "low — fast and cheap to transact", "medium": "moderate — normal activity", "high": "high — network under load"}.get(c, "unknown")


def build_full_report(snap: Dict[str, Any]) -> str:
    coin = snap["coin_name"]
    price = snap["price_usd"]
    ind = snap.get("indicators", {})
    chain = snap.get("chain_stats", {})
    tvl_data = snap.get("chain_tvl", {})
    protocols = snap.get("top_protocols", [])
    question = snap.get("question")

    rsi_val = ind.get("rsi", 50)
    macd_data = ind.get("macd", {})
    bb = ind.get("bollinger", {})
    ema20 = ind.get("ema20", price)
    ema50 = ind.get("ema50", price)
    ema200 = ind.get("ema200", price)
    support = ind.get("support", price * 0.95)
    resistance = ind.get("resistance", price * 1.05)
    trend = ind.get("trend_strength", "neutral")
    golden_cross = ind.get("golden_cross", False)
    death_cross = ind.get("death_cross", False)
    above_200 = ind.get("above_200ema", True)
    pct_support = ind.get("pct_from_support", 0)
    pct_resist = ind.get("pct_from_resistance", 0)
    vol_analysis = ind.get("volume", {})

    sections = []

    if question:
        sections.append(f"# Q5 Oracle: {coin} — Query Analysis\n")
        sections.append(f"**Query:** _{question}_\n")
        sections.append(_answer_question(question, snap))
        sections.append("\n---\n")
        sections.append("## Supporting Data\n")

    else:
        sections.append(f"# Q5 Oracle Intelligence: {coin}\n")
        sections.append(
            f"Comprehensive on-chain + market analysis as of block **{chain.get('block_number', 'N/A')}** on Base Mainnet.\n"
        )

    sections.append("\n## Price Action\n")
    sections.append(
        f"- Current price: **{_fmt(price, 4 if price < 1 else 2)}** | "
        f"24h range: {_fmt(snap['low_24h'])} – {_fmt(snap['high_24h'])}\n"
    )
    sections.append(
        f"- Performance: **{_pct(snap['pct_24h'])} (24h)** · {_pct(snap['pct_7d'])} (7d) · {_pct(snap['pct_30d'])} (30d)\n"
    )
    if snap["ath"]:
        sections.append(
            f"- Distance from ATH ({_fmt(snap['ath'])} on {snap['ath_date']}): **{_pct(snap['pct_from_ath'])}**\n"
        )
    sections.append(
        f"- Market cap: **{_fmt(snap['market_cap'])}** | 24h volume: **{_fmt(snap['volume_24h'])}**\n"
    )

    vol_vs_mcap = (snap["volume_24h"] / snap["market_cap"] * 100) if snap["market_cap"] else 0
    if vol_vs_mcap > 20:
        sections.append(f"- Volume/MCap ratio: **{vol_vs_mcap:.1f}%** — unusually high liquidity event, watch for volatility\n")
    elif vol_vs_mcap > 10:
        sections.append(f"- Volume/MCap ratio: {vol_vs_mcap:.1f}% — elevated volume, increased market interest\n")
    else:
        sections.append(f"- Volume/MCap ratio: {vol_vs_mcap:.1f}% — normal\n")

    sections.append("\n## Technical Indicators\n")
    sections.append(f"- **RSI(14): {rsi_val:.1f}** — {_rsi_label(rsi_val)}\n")
    sections.append(f"- **MACD:** {_macd_signal(macd_data)}\n")
    sections.append(f"- **Bollinger Bands:** {_bb_signal(bb, price)}\n")
    sections.append(
        f"- **EMA Stack:** EMA20={_fmt(ema20, 2)} · EMA50={_fmt(ema50, 2)} · EMA200={_fmt(ema200, 2)}\n"
    )
    sections.append(f"- **Trend regime:** {_trend_label(trend)}\n")
    if golden_cross:
        sections.append("- **Golden Cross detected** — EMA20 just crossed above EMA50, historically bullish signal\n")
    if death_cross:
        sections.append("- **Death Cross detected** — EMA20 just crossed below EMA50, historically bearish signal\n")
    sections.append(f"- Price is **{'above' if above_200 else 'below'} EMA200** — long-term trend is **{'bullish' if above_200 else 'bearish'}**\n")

    sections.append("\n## Support & Resistance\n")
    sections.append(f"- **Key support:** {_fmt(support)} ({pct_support:.1f}% below current)\n")
    sections.append(f"- **Key resistance:** {_fmt(resistance)} ({pct_resist:.1f}% above current)\n")

    risk_reward = pct_resist / abs(pct_support) if pct_support else 0
    if risk_reward > 2:
        sections.append(f"- Risk/reward ratio: **{risk_reward:.1f}x** — favorable setup, more upside than downside to key levels\n")
    elif risk_reward > 1:
        sections.append(f"- Risk/reward ratio: {risk_reward:.1f}x — moderate setup\n")
    else:
        sections.append(f"- Risk/reward ratio: {risk_reward:.1f}x — limited upside vs. downside to key levels, caution advised\n")

    if vol_analysis:
        sections.append("\n## Volume Analysis\n")
        vt = vol_analysis.get("trend", "stable")
        vspike = vol_analysis.get("spike", False)
        avg7 = vol_analysis.get("avg_7d", 0)
        avg30 = vol_analysis.get("avg_30d", 0)
        sections.append(f"- 7d avg volume: **{_fmt(avg7)}** vs 30d avg: **{_fmt(avg30)}**\n")
        sections.append(f"- Volume trend: **{vt}**\n")
        if vspike:
            sections.append("- **Volume spike detected** — current volume is 2× the 30-day average, indicating a significant market event or catalyst\n")
        if vt == "increasing" and snap["pct_24h"] > 0:
            sections.append("- Rising volume with rising price = **bullish confirmation** — smart money is likely participating\n")
        elif vt == "increasing" and snap["pct_24h"] < 0:
            sections.append("- Rising volume with falling price = **bearish distribution** — selling pressure is accelerating\n")
        elif vt == "decreasing" and snap["pct_24h"] > 0:
            sections.append("- Falling volume with rising price = **low conviction rally** — may not be sustainable without volume support\n")

    if chain:
        sections.append("\n## Base Chain On-Chain Data\n")
        sections.append(f"- **Block:** #{chain.get('block_number', 'N/A'):,} | Block time: {chain.get('block_time_ms', 2000) / 1000:.1f}s\n")
        sections.append(f"- **Gas price:** {chain.get('gas_gwei', 0):.6f} Gwei — congestion is **{_congestion_label(chain.get('congestion', 'low'))}**\n")
        sections.append(f"- **Txs in last block:** {chain.get('tx_in_last_block', 0)}\n")
        usdc = snap.get("usdc_supply_on_base", 0)
        if usdc > 0:
            sections.append(f"- **USDC supply on Base:** {_fmt(usdc)} — stablecoin liquidity on-chain\n")

    if tvl_data and tvl_data.get("tvl"):
        sections.append("\n## Base Chain DeFi Activity (DeFiLlama)\n")
        tvl = tvl_data["tvl"]
        c24 = tvl_data.get("change_24h_pct", 0)
        c7d = tvl_data.get("change_7d_pct", 0)
        c30d = tvl_data.get("change_30d_pct", 0)
        sections.append(f"- **Base Chain TVL:** {_fmt(tvl)} ({_pct(c24)} 24h · {_pct(c7d)} 7d · {_pct(c30d)} 30d)\n")
        if c7d > 5:
            sections.append("- **TVL growing** — capital is flowing into Base DeFi, positive macro signal for on-chain assets\n")
        elif c7d < -5:
            sections.append("- **TVL declining** — capital outflow from Base DeFi, risk-off environment\n")
        else:
            sections.append("- TVL stable — Base DeFi ecosystem holding steady\n")

    if protocols:
        sections.append("\n## Top Protocols on Base\n")
        for p in protocols:
            c1d = p.get("change_1d", 0) or 0
            arrow = "▲" if c1d >= 0 else "▼"
            sections.append(
                f"- **{p['name']}** ({p['category']}) — TVL: {_fmt(p['tvl'])} {arrow} {abs(c1d):.1f}% 24h\n"
            )

    sections.append("\n## Oracle Signal\n")
    signal, confidence, rationale = _compute_signal(snap)
    sections.append(f"- **Signal: {signal}** (Confidence: {confidence})\n")
    sections.append(f"- {rationale}\n")

    sections.append("\n---\n")
    sections.append("_Q5 Intelligence Oracle — data sourced from Base Chain RPC, DeFiLlama, and CoinGecko. Not financial advice._\n")

    return "".join(sections)


def _compute_signal(snap: Dict[str, Any]):
    ind = snap.get("indicators", {})
    rsi_val = ind.get("rsi", 50)
    trend = ind.get("trend_strength", "neutral")
    golden = ind.get("golden_cross", False)
    death = ind.get("death_cross", False)
    macd_d = ind.get("macd", {})
    bb = ind.get("bollinger", {})
    pct_24h = snap.get("pct_24h", 0)
    tvl_change = snap.get("chain_tvl", {}).get("change_7d_pct", 0)

    bull_score = 0
    bear_score = 0

    if rsi_val < 30:
        bull_score += 2
    elif rsi_val < 45:
        bull_score += 1
    elif rsi_val > 70:
        bear_score += 2
    elif rsi_val > 60:
        bear_score += 1

    if trend in ("strong bull", "bull"):
        bull_score += 2
    elif trend in ("strong bear", "bear"):
        bear_score += 2

    if golden:
        bull_score += 3
    if death:
        bear_score += 3

    macd_v = macd_d.get("macd", 0)
    macd_h = macd_d.get("histogram", 0)
    if macd_v > 0 and macd_h > 0:
        bull_score += 1
    elif macd_v < 0 and macd_h < 0:
        bear_score += 1

    pct_b = bb.get("pct_b", 0.5)
    if pct_b < 0.1:
        bull_score += 1
    elif pct_b > 0.9:
        bear_score += 1

    if tvl_change > 5:
        bull_score += 1
    elif tvl_change < -5:
        bear_score += 1

    total = bull_score + bear_score
    if total == 0:
        return "NEUTRAL", "Low", "Insufficient data to form a directional bias."

    bull_pct = bull_score / total * 100
    if bull_pct >= 70:
        signal = "ACCUMULATE"
        conf = "High" if bull_pct >= 85 else "Medium"
        rationale = (
            f"Multiple bullish confluences: RSI at {rsi_val:.1f}, trend={trend}, "
            f"MACD positive, Base TVL {_pct(tvl_change)} 7d. "
            "Favors long positions with stop below support."
        )
    elif bull_pct >= 55:
        signal = "CAUTIOUS BUY"
        conf = "Low-Medium"
        rationale = (
            f"More bullish signals than bearish but no strong conviction. "
            f"RSI={rsi_val:.1f}, trend={trend}. "
            "Consider scaling in slowly."
        )
    elif bull_pct <= 30:
        signal = "REDUCE"
        conf = "High" if bull_pct <= 15 else "Medium"
        rationale = (
            f"Multiple bearish confluences: RSI={rsi_val:.1f}, trend={trend}. "
            f"Base TVL {_pct(tvl_change)} 7d. "
            "Favors reducing exposure."
        )
    elif bull_pct <= 45:
        signal = "CAUTIOUS SELL"
        conf = "Low-Medium"
        rationale = f"More bearish than bullish signals. RSI={rsi_val:.1f}. Monitor closely."
    else:
        signal = "HOLD"
        conf = "Medium"
        rationale = "Balanced signals — no clear directional edge. Wait for a catalyst."

    return signal, conf, rationale


def _answer_question(question: str, snap: Dict) -> str:
    q = question.lower()
    ind = snap.get("indicators", {})
    price = snap["price_usd"]
    rsi_val = ind.get("rsi", 50)
    support = ind.get("support", price * 0.95)
    resistance = ind.get("resistance", price * 1.05)
    trend = ind.get("trend_strength", "neutral")
    ath = snap.get("ath", 0)
    pct_from_ath = snap.get("pct_from_ath", 0)
    pct_24h = snap.get("pct_24h", 0)
    pct_7d = snap.get("pct_7d", 0)
    prices = snap.get("prices", [])

    coin = snap["coin_name"]

    if any(w in q for w in ["buy", "good time", "entry", "accumulate"]):
        signal, conf, rationale = _compute_signal(snap)
        return (
            f"Based on current oracle data for **{coin}**:\n\n"
            f"- **Signal: {signal}** (Confidence: {conf})\n"
            f"- RSI at **{rsi_val:.1f}** — {_rsi_label(rsi_val)}\n"
            f"- Trend: **{_trend_label(trend)}**\n"
            f"- Support at **{_fmt(support)}**, giving a floor to buy against\n\n"
            f"{rationale}\n\n"
            "Always use stop-losses and size positions appropriately. This is oracle data, not financial advice."
        )

    if any(w in q for w in ["support", "resistance", "level", "floor", "ceiling"]):
        pct_s = ind.get("pct_from_support", 0)
        pct_r = ind.get("pct_from_resistance", 0)
        return (
            f"Key price levels for **{coin}** based on 30-day pivot analysis:\n\n"
            f"- **Support:** {_fmt(support)} — {pct_s:.1f}% below current price ({_fmt(price)})\n"
            f"- **Resistance:** {_fmt(resistance)} — {pct_r:.1f}% above current price\n"
            f"- A break below {_fmt(support)} would be bearish and could trigger further selling.\n"
            f"- A break above {_fmt(resistance)} with volume would be a bullish confirmation.\n"
        )

    if any(w in q for w in ["drop", "fall", "crash", "dump", "down", "dip"]):
        if prices and len(prices) >= 2:
            max_price = max(prices)
            drop_idx = prices.index(max_price)
            end_price = min(prices[drop_idx:]) if drop_idx < len(prices) else prices[-1]
            drop_pct = ((end_price - max_price) / max_price * 100) if max_price else 0
            return (
                f"Analyzing the biggest price decline for **{coin}** over the charted period:\n\n"
                f"- Peak price in window: **{_fmt(max_price)}**\n"
                f"- Subsequent trough: **{_fmt(end_price)}**\n"
                f"- Maximum drawdown: **{_pct(drop_pct)}**\n\n"
                f"Current 24h change is **{_pct(pct_24h)}** and 7d is **{_pct(pct_7d)}**. "
                f"RSI at **{rsi_val:.1f}** — {_rsi_label(rsi_val)}.\n"
            )

    if any(w in q for w in ["ath", "all-time high", "high", "peak", "record"]):
        return (
            f"**{coin}** all-time high comparison:\n\n"
            f"- ATH: **{_fmt(ath)}** (reached {snap.get('ath_date', 'N/A')})\n"
            f"- Current price: **{_fmt(price)}**\n"
            f"- Distance from ATH: **{_pct(pct_from_ath)}**\n\n"
            + (
                "Still significantly below ATH — recovery potential exists but macro conditions need to align."
                if pct_from_ath < -50 else
                "Relatively close to ATH — could face strong resistance near all-time highs."
                if pct_from_ath > -20 else
                "In mid-recovery phase — watch for breakout attempts toward previous highs."
            )
        )

    if any(w in q for w in ["chain", "on-chain", "base", "tvl", "defi", "protocol"]):
        chain_stats = snap.get("chain_stats", {})
        tvl = snap.get("chain_tvl", {})
        protocols = snap.get("top_protocols", [])
        return (
            f"**Base Chain on-chain oracle data:**\n\n"
            f"- Block: #{chain_stats.get('block_number', 0):,} | Gas: {chain_stats.get('gas_gwei', 0):.6f} Gwei\n"
            f"- Network congestion: **{chain_stats.get('congestion', 'N/A')}**\n"
            f"- Base Chain TVL: **{_fmt(tvl.get('tvl', 0))}** ({_pct(tvl.get('change_7d_pct', 0))} 7d)\n"
            + ("- Top protocols: " + ", ".join(f"**{p['name']}** ({_fmt(p['tvl'])})" for p in protocols[:3]) + "\n" if protocols else "")
        )

    signal, conf, rationale = _compute_signal(snap)
    return (
        f"Oracle analysis for **{coin}** at **{_fmt(price)}**:\n\n"
        f"- Signal: **{signal}** | Confidence: {conf}\n"
        f"- RSI: **{rsi_val:.1f}** — {_rsi_label(rsi_val)}\n"
        f"- Trend: **{_trend_label(trend)}**\n"
        f"- Support: {_fmt(support)} | Resistance: {_fmt(resistance)}\n\n"
        f"{rationale}\n"
    )


async def stream_report(snap: Dict[str, Any]) -> AsyncGenerator[str, None]:
    report = build_full_report(snap)
    words = report.split(" ")
    chunk_size = 3
    delay = 0.018

    for i in range(0, len(words), chunk_size):
        chunk = " ".join(words[i:i + chunk_size])
        if i + chunk_size < len(words):
            chunk += " "
        yield chunk
        await asyncio.sleep(delay)
