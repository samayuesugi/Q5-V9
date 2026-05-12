"""Technical analysis indicators — pure Python, no external deps."""
from typing import List, Dict, Any


def ema(prices: List[float], period: int) -> List[float]:
    if len(prices) < period:
        return [prices[-1]] * len(prices) if prices else []
    k = 2 / (period + 1)
    result = [sum(prices[:period]) / period]
    for p in prices[period:]:
        result.append(p * k + result[-1] * (1 - k))
    return [result[0]] * (period - 1) + result


def rsi(prices: List[float], period: int = 14) -> float:
    if len(prices) < period + 1:
        return 50.0
    deltas = [prices[i] - prices[i - 1] for i in range(1, len(prices))]
    gains = [max(d, 0) for d in deltas]
    losses = [max(-d, 0) for d in deltas]
    avg_gain = sum(gains[-period:]) / period
    avg_loss = sum(losses[-period:]) / period
    if avg_loss == 0:
        return 100.0
    rs = avg_gain / avg_loss
    return 100 - (100 / (1 + rs))


def macd(prices: List[float]) -> Dict[str, float]:
    if len(prices) < 26:
        return {"macd": 0.0, "signal": 0.0, "histogram": 0.0}
    ema12 = ema(prices, 12)
    ema26 = ema(prices, 26)
    macd_line = [ema12[i] - ema26[i] for i in range(len(prices))]
    if len(macd_line) < 9:
        signal = macd_line[-1]
    else:
        signal_ema = ema(macd_line, 9)
        signal = signal_ema[-1]
    m = macd_line[-1]
    return {"macd": m, "signal": signal, "histogram": m - signal}


def bollinger_bands(prices: List[float], period: int = 20, std_mult: float = 2.0) -> Dict[str, float]:
    if len(prices) < period:
        p = prices[-1] if prices else 0
        return {"upper": p, "middle": p, "lower": p, "width": 0.0, "pct_b": 0.5}
    window = prices[-period:]
    middle = sum(window) / period
    variance = sum((p - middle) ** 2 for p in window) / period
    std = variance ** 0.5
    upper = middle + std_mult * std
    lower = middle - std_mult * std
    width = (upper - lower) / middle if middle else 0
    current = prices[-1]
    pct_b = (current - lower) / (upper - lower) if (upper - lower) else 0.5
    return {"upper": upper, "middle": middle, "lower": lower, "width": width, "pct_b": pct_b}


def support_resistance(prices: List[float], window: int = 5) -> Dict[str, float]:
    if len(prices) < window * 2:
        return {"support": min(prices) if prices else 0, "resistance": max(prices) if prices else 0}
    pivots_high = []
    pivots_low = []
    for i in range(window, len(prices) - window):
        chunk = prices[i - window: i + window + 1]
        if prices[i] == max(chunk):
            pivots_high.append(prices[i])
        if prices[i] == min(chunk):
            pivots_low.append(prices[i])
    resistance = max(pivots_high[-3:]) if pivots_high else max(prices[-20:])
    support = min(pivots_low[-3:]) if pivots_low else min(prices[-20:])
    return {"support": support, "resistance": resistance}


def volume_analysis(volumes: List[float]) -> Dict[str, Any]:
    if not volumes or len(volumes) < 7:
        return {"trend": "neutral", "spike": False, "avg_7d": 0, "current": 0}
    avg_7d = sum(volumes[-7:]) / 7
    avg_30d = sum(volumes[-30:]) / len(volumes[-30:]) if len(volumes) >= 30 else avg_7d
    current = volumes[-1]
    spike = current > avg_30d * 2.0
    trend = "increasing" if avg_7d > avg_30d * 1.1 else "decreasing" if avg_7d < avg_30d * 0.9 else "stable"
    return {"trend": trend, "spike": spike, "avg_7d": avg_7d, "avg_30d": avg_30d, "current": current}


def compute_all(prices: List[float], volumes: List[float] = None) -> Dict[str, Any]:
    if not prices:
        return {}
    ema20_arr = ema(prices, 20)
    ema50_arr = ema(prices, 50)
    ema200_arr = ema(prices, 200)
    rsi_val = rsi(prices)
    macd_val = macd(prices)
    bb = bollinger_bands(prices)
    sr = support_resistance(prices)
    vol = volume_analysis(volumes or []) if volumes else {}

    ema20 = ema20_arr[-1]
    ema50 = ema50_arr[-1]
    ema200 = ema200_arr[-1]
    current = prices[-1]

    golden_cross = len(ema20_arr) > 1 and len(ema50_arr) > 1 and \
        ema20_arr[-2] < ema50_arr[-2] and ema20 > ema50
    death_cross = len(ema20_arr) > 1 and len(ema50_arr) > 1 and \
        ema20_arr[-2] > ema50_arr[-2] and ema20 < ema50

    above_200 = current > ema200
    trend_strength = "strong bull" if current > ema20 > ema50 > ema200 else \
                     "strong bear" if current < ema20 < ema50 < ema200 else \
                     "bull" if ema20 > ema50 else "bear"

    pct_from_support = ((current - sr["support"]) / sr["support"] * 100) if sr["support"] else 0
    pct_from_resistance = ((sr["resistance"] - current) / current * 100) if current else 0

    return {
        "rsi": rsi_val,
        "macd": macd_val,
        "ema20": ema20,
        "ema50": ema50,
        "ema200": ema200,
        "bollinger": bb,
        "support": sr["support"],
        "resistance": sr["resistance"],
        "pct_from_support": pct_from_support,
        "pct_from_resistance": pct_from_resistance,
        "golden_cross": golden_cross,
        "death_cross": death_cross,
        "above_200ema": above_200,
        "trend_strength": trend_strength,
        "volume": vol,
    }
