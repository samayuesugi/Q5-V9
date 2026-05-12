/** DeFiLlama data: chain TVL and top protocols. */

const LLAMA = "https://api.llama.fi";

export interface ChainTVL {
  chain: string;
  tvl: number;
  change24hPct: number;
  change7dPct: number;
  change30dPct: number;
}

export interface ProtocolInfo {
  name: string;
  category: string;
  tvl: number;
  change1d: number;
  change7d: number;
}

export async function getChainTVL(chain = "Base"): Promise<ChainTVL> {
  const empty = { chain, tvl: 0, change24hPct: 0, change7dPct: 0, change30dPct: 0 };
  try {
    const res = await fetch(`${LLAMA}/v2/historicalChainTvl/${chain}`, {
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json() as Array<{ date: number; tvl: number }>;
    if (!Array.isArray(data) || data.length < 2) return empty;
    const latest = data[data.length - 1].tvl;
    const prev = data[data.length - 2].tvl || 1;
    const week = (data[data.length - 8] ?? data[0]).tvl || 1;
    const month = (data[data.length - 31] ?? data[0]).tvl || 1;
    return {
      chain,
      tvl: latest,
      change24hPct: (latest - prev) / prev * 100,
      change7dPct: (latest - week) / week * 100,
      change30dPct: (latest - month) / month * 100,
    };
  } catch {
    return empty;
  }
}

export async function getTopProtocols(chain = "Base", top = 6): Promise<ProtocolInfo[]> {
  try {
    const res = await fetch(`${LLAMA}/protocols`, { signal: AbortSignal.timeout(15000) });
    const all = await res.json() as Array<{
      name: string; category: string; chains: string[];
      chainTvls: Record<string, number>;
      change_1d: number; change_7d: number;
    }>;
    return all
      .filter(p => p.chains?.includes(chain) && (p.chainTvls?.[chain] ?? 0) > 0)
      .map(p => ({
        name: p.name,
        category: p.category ?? "",
        tvl: p.chainTvls[chain],
        change1d: p.change_1d ?? 0,
        change7d: p.change_7d ?? 0,
      }))
      .sort((a, b) => b.tvl - a.tvl)
      .slice(0, top);
  } catch {
    return [];
  }
}
