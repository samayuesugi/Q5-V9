/** Oracle: assembles a unified intelligence snapshot from all data sources. */
import { computeAll, type TechIndicators } from "./indicators.js";
import { getBaseChainStats, type ChainStats } from "./chain.js";
import { getChainTVL, getTopProtocols, type ChainTVL, type ProtocolInfo } from "./defi.js";

export interface OracleSnapshot {
  coinId: string;
  coinName: string;
  priceUsd: number;
  high24h: number;
  low24h: number;
  ath: number;
  athDate: string;
  atl: number;
  marketCap: number;
  volume24h: number;
  pct24h: number;
  pct7d: number;
  pct30d: number;
  pctFromAth: number;
  prices: number[];
  volumes: number[];
  indicators: TechIndicators;
  chainStats: ChainStats;
  chainTvl: ChainTVL;
  topProtocols: ProtocolInfo[];
  question?: string;
}

function getNum(obj: unknown, key: string): number {
  if (obj && typeof obj === "object" && key in (obj as Record<string, unknown>)) {
    const sub = (obj as Record<string, unknown>)[key];
    if (sub && typeof sub === "object" && "usd" in (sub as Record<string, unknown>)) {
      return ((sub as Record<string, number>).usd) ?? 0;
    }
    return typeof sub === "number" ? sub : 0;
  }
  return 0;
}

export async function buildSnapshot(params: {
  coinId: string;
  coinName: string;
  marketData: Record<string, unknown>;
  history: { prices?: [number, number][]; total_volumes?: [number, number][] };
  question?: string;
}): Promise<OracleSnapshot> {
  const { coinId, coinName, marketData, history, question } = params;

  const prices = (history.prices ?? []).map(([, p]) => p);
  const volumes = (history.total_volumes ?? []).map(([, v]) => v);

  const [chainStats, chainTvl, topProtocols] = await Promise.all([
    getBaseChainStats().catch(() => ({
      blockNumber: 0, gasGwei: 0, txInLastBlock: 0,
      blockTimeMs: 2000, congestion: "low" as const,
      network: "Base Mainnet", usdcSupplyOnBase: 0,
    })),
    getChainTVL("Base").catch(() => ({
      chain: "Base", tvl: 0, change24hPct: 0, change7dPct: 0, change30dPct: 0,
    })),
    getTopProtocols("Base", 6).catch(() => [] as ProtocolInfo[]),
  ]);

  const indicators = computeAll(prices, volumes);

  const mkt = (marketData.market_data ?? {}) as Record<string, unknown>;
  const priceUsd = getNum(mkt, "current_price");
  const high24h = getNum(mkt, "high_24h");
  const low24h = getNum(mkt, "low_24h");
  const ath = getNum(mkt, "ath");
  const atl = getNum(mkt, "atl");
  const marketCap = getNum(mkt, "market_cap");
  const volume24h = getNum(mkt, "total_volume");
  const pct24h = typeof mkt.price_change_percentage_24h === "number" ? mkt.price_change_percentage_24h : 0;
  const pct7d = typeof mkt.price_change_percentage_7d === "number" ? mkt.price_change_percentage_7d : 0;
  const pct30d = typeof mkt.price_change_percentage_30d === "number" ? mkt.price_change_percentage_30d : 0;
  const athDateObj = mkt.ath_date as Record<string, string> | undefined;
  const athDate = (athDateObj?.usd ?? "").slice(0, 10);
  const pctFromAth = ath ? (priceUsd - ath) / ath * 100 : 0;

  return {
    coinId, coinName, priceUsd, high24h, low24h,
    ath, athDate, atl, marketCap, volume24h,
    pct24h, pct7d, pct30d, pctFromAth,
    prices, volumes, indicators,
    chainStats, chainTvl, topProtocols,
    question,
  };
}
