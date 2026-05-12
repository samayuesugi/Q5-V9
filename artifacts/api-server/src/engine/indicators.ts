/** Technical analysis indicators — pure TypeScript, zero external deps. */

export function ema(prices: number[], period: number): number[] {
  if (prices.length < period) return prices.map(() => prices[prices.length - 1] ?? 0);
  const k = 2 / (period + 1);
  const seed = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  const result: number[] = [seed];
  for (let i = period; i < prices.length; i++) {
    result.push(prices[i] * k + result[result.length - 1] * (1 - k));
  }
  return [...Array(period - 1).fill(result[0]), ...result];
}

export function rsi(prices: number[], period = 14): number {
  if (prices.length < period + 1) return 50;
  const deltas = prices.slice(1).map((p, i) => p - prices[i]);
  const gains = deltas.map(d => Math.max(d, 0));
  const losses = deltas.map(d => Math.max(-d, 0));
  const avgGain = gains.slice(-period).reduce((a, b) => a + b, 0) / period;
  const avgLoss = losses.slice(-period).reduce((a, b) => a + b, 0) / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export interface MACDResult { macd: number; signal: number; histogram: number; }

export function macd(prices: number[]): MACDResult {
  if (prices.length < 26) return { macd: 0, signal: 0, histogram: 0 };
  const ema12 = ema(prices, 12);
  const ema26 = ema(prices, 26);
  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const signalLine = ema(macdLine, 9);
  const m = macdLine[macdLine.length - 1];
  const s = signalLine[signalLine.length - 1];
  return { macd: m, signal: s, histogram: m - s };
}

export interface BBResult { upper: number; middle: number; lower: number; width: number; pctB: number; }

export function bollingerBands(prices: number[], period = 20, stdMult = 2): BBResult {
  const window = prices.slice(-period);
  if (window.length < period) {
    const p = prices[prices.length - 1] ?? 0;
    return { upper: p, middle: p, lower: p, width: 0, pctB: 0.5 };
  }
  const middle = window.reduce((a, b) => a + b, 0) / period;
  const variance = window.reduce((a, b) => a + (b - middle) ** 2, 0) / period;
  const std = Math.sqrt(variance);
  const upper = middle + stdMult * std;
  const lower = middle - stdMult * std;
  const width = middle !== 0 ? (upper - lower) / middle : 0;
  const current = prices[prices.length - 1];
  const pctB = upper !== lower ? (current - lower) / (upper - lower) : 0.5;
  return { upper, middle, lower, width, pctB };
}

export interface SRResult { support: number; resistance: number; }

export function supportResistance(prices: number[], window = 5): SRResult {
  if (prices.length < window * 2) {
    return { support: Math.min(...prices), resistance: Math.max(...prices) };
  }
  const highs: number[] = [];
  const lows: number[] = [];
  for (let i = window; i < prices.length - window; i++) {
    const chunk = prices.slice(i - window, i + window + 1);
    if (prices[i] === Math.max(...chunk)) highs.push(prices[i]);
    if (prices[i] === Math.min(...chunk)) lows.push(prices[i]);
  }
  const resistance = highs.length ? Math.max(...highs.slice(-3)) : Math.max(...prices.slice(-20));
  const support = lows.length ? Math.min(...lows.slice(-3)) : Math.min(...prices.slice(-20));
  return { support, resistance };
}

export interface VolumeAnalysis {
  trend: "increasing" | "decreasing" | "stable";
  spike: boolean;
  avg7d: number;
  avg30d: number;
  current: number;
}

export function volumeAnalysis(volumes: number[]): VolumeAnalysis {
  if (!volumes.length || volumes.length < 7) {
    return { trend: "stable", spike: false, avg7d: 0, avg30d: 0, current: 0 };
  }
  const avg7d = volumes.slice(-7).reduce((a, b) => a + b, 0) / 7;
  const slice30 = volumes.slice(-30);
  const avg30d = slice30.reduce((a, b) => a + b, 0) / slice30.length;
  const current = volumes[volumes.length - 1];
  const spike = current > avg30d * 2;
  const trend: VolumeAnalysis["trend"] =
    avg7d > avg30d * 1.1 ? "increasing" : avg7d < avg30d * 0.9 ? "decreasing" : "stable";
  return { trend, spike, avg7d, avg30d, current };
}

export interface TechIndicators {
  rsi: number;
  macd: MACDResult;
  ema20: number;
  ema50: number;
  ema200: number;
  bollinger: BBResult;
  support: number;
  resistance: number;
  pctFromSupport: number;
  pctFromResistance: number;
  goldenCross: boolean;
  deathCross: boolean;
  above200ema: boolean;
  trendStrength: "strong bull" | "bull" | "bear" | "strong bear" | "neutral";
  volume: VolumeAnalysis;
}

export function computeAll(prices: number[], volumes: number[] = []): TechIndicators {
  const ema20arr = ema(prices, 20);
  const ema50arr = ema(prices, 50);
  const ema200arr = ema(prices, 200);
  const rsiVal = rsi(prices);
  const macdVal = macd(prices);
  const bb = bollingerBands(prices);
  const sr = supportResistance(prices);
  const vol = volumeAnalysis(volumes);

  const current = prices[prices.length - 1];
  const ema20 = ema20arr[ema20arr.length - 1];
  const ema50 = ema50arr[ema50arr.length - 1];
  const ema200 = ema200arr[ema200arr.length - 1];

  const goldenCross =
    ema20arr.length > 1 && ema50arr.length > 1 &&
    ema20arr[ema20arr.length - 2] < ema50arr[ema50arr.length - 2] &&
    ema20 > ema50;
  const deathCross =
    ema20arr.length > 1 && ema50arr.length > 1 &&
    ema20arr[ema20arr.length - 2] > ema50arr[ema50arr.length - 2] &&
    ema20 < ema50;
  const above200ema = current > ema200;

  const trendStrength: TechIndicators["trendStrength"] =
    current > ema20 && ema20 > ema50 && ema50 > ema200 ? "strong bull" :
    current < ema20 && ema20 < ema50 && ema50 < ema200 ? "strong bear" :
    ema20 > ema50 ? "bull" :
    ema20 < ema50 ? "bear" : "neutral";

  const pctFromSupport = sr.support ? (current - sr.support) / sr.support * 100 : 0;
  const pctFromResistance = current ? (sr.resistance - current) / current * 100 : 0;

  return {
    rsi: rsiVal, macd: macdVal,
    ema20, ema50, ema200, bollinger: bb,
    support: sr.support, resistance: sr.resistance,
    pctFromSupport, pctFromResistance,
    goldenCross, deathCross, above200ema,
    trendStrength, volume: vol,
  };
}
