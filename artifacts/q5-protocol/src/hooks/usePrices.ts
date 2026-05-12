import { useEffect, useState } from "react";

export type PriceMap = Record<string, number>;

const COINGECKO_IDS = [
  "ethereum",
  "binancecoin",
  "matic-network",
  "avalanche-2",
  "arbitrum",
].join(",");

const STABLE_PRICES: PriceMap = {
  "usd-coin": 1,
  tether: 1,
  "binance-usd": 1,
};

// Module-level cache so all hook instances share the same data
let cachedPrices: PriceMap = { ...STABLE_PRICES };
let lastFetch = 0;
let inflight: Promise<void> | null = null;
const TTL = 60_000;

async function fetchOnce(): Promise<void> {
  const now = Date.now();
  if (now - lastFetch < TTL) return;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${COINGECKO_IDS}&vs_currencies=usd`
      );
      if (!res.ok) throw new Error("bad response");
      const data = await res.json() as Record<string, { usd: number }>;
      const map: PriceMap = { ...STABLE_PRICES };
      for (const [id, val] of Object.entries(data)) {
        map[id] = val.usd;
      }
      cachedPrices = map;
      lastFetch = Date.now();
    } catch {
      // keep previous prices on error
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

// Fire once at module load so data is ready before any component mounts
fetchOnce();

export function usePrices() {
  const [prices, setPrices] = useState<PriceMap>(cachedPrices);
  const [loading, setLoading] = useState(lastFetch === 0);

  useEffect(() => {
    let cancelled = false;

    fetchOnce().then(() => {
      if (!cancelled) {
        setPrices({ ...cachedPrices });
        setLoading(false);
      }
    });

    // Refresh on interval — share the module-level TTL guard
    const iv = setInterval(() => {
      lastFetch = 0; // force refresh
      fetchOnce().then(() => {
        if (!cancelled) setPrices({ ...cachedPrices });
      });
    }, TTL);

    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, []);

  return { prices, loading, error: false };
}

export function getPriceForToken(coingeckoId: string, prices: PriceMap): number {
  if (!coingeckoId) return 0;
  return prices[coingeckoId] ?? 0;
}
