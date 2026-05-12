import { Router } from "express";
import { buildSnapshot } from "../engine/oracle.js";
import { buildReport, computeSignal } from "../engine/report.js";
import { getBaseChainStats } from "../engine/chain.js";
import { getChainTVL, getTopProtocols } from "../engine/defi.js";

const router = Router();

const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

const cache = new Map<string, { data: unknown; ts: number }>();
const TTL: Record<string, number> = {
  coins: 60_000,
  market: 60_000,
  history: 120_000,
  chain: 15_000,
  tvl: 120_000,
  protocols: 180_000,
};

function cacheGet(key: string, kind: keyof typeof TTL): unknown | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > TTL[kind]) { cache.delete(key); return null; }
  return entry.data;
}
function cacheSet(key: string, data: unknown) {
  cache.set(key, { data, ts: Date.now() });
}

async function cgFetch(path: string) {
  const res = await fetch(`${COINGECKO_BASE}${path}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  return res.json();
}

router.get("/intelligence/coins", async (req, res) => {
  const cached = cacheGet("coins", "coins");
  if (cached) { res.json(cached); return; }
  try {
    const data = await cgFetch(
      "/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=1h,24h,7d"
    );
    cacheSet("coins", data);
    res.json(data);
  } catch (err) {
    req.log.error(err);
    res.status(502).json({ error: "Failed to fetch coins" });
  }
});

router.get("/intelligence/market/:id", async (req, res) => {
  const key = `mkt:${req.params.id}`;
  const cached = cacheGet(key, "market");
  if (cached) { res.json(cached); return; }
  try {
    const data = await cgFetch(
      `/coins/${req.params.id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`
    );
    cacheSet(key, data);
    res.json(data);
  } catch (err) {
    req.log.error(err);
    res.status(502).json({ error: "Failed to fetch market data" });
  }
});

router.get("/intelligence/history/:id", async (req, res) => {
  const days = req.query.days ?? "30";
  const key = `hist:${req.params.id}:${days}`;
  const cached = cacheGet(key, "history");
  if (cached) { res.json(cached); return; }
  try {
    const data = await cgFetch(
      `/coins/${req.params.id}/market_chart?vs_currency=usd&days=${days}&interval=daily`
    );
    cacheSet(key, data);
    res.json(data);
  } catch (err) {
    req.log.error(err);
    res.status(502).json({ error: "Failed to fetch history" });
  }
});

router.get("/intelligence/chain-stats", async (req, res) => {
  const cached = cacheGet("chain_stats", "chain");
  if (cached) { res.json(cached); return; }
  try {
    const data = await getBaseChainStats();
    cacheSet("chain_stats", data);
    res.json(data);
  } catch (err) {
    req.log.error(err);
    res.status(502).json({ error: "Base Chain RPC unavailable" });
  }
});

router.get("/intelligence/defi-tvl", async (req, res) => {
  const cachedTvl = cacheGet("base_tvl", "tvl");
  const cachedProtocols = cacheGet("protocols", "protocols");
  if (cachedTvl && cachedProtocols) {
    res.json({ tvl: cachedTvl, protocols: cachedProtocols });
    return;
  }
  try {
    const [tvl, protocols] = await Promise.all([
      getChainTVL("Base"),
      getTopProtocols("Base", 6),
    ]);
    cacheSet("base_tvl", tvl);
    cacheSet("protocols", protocols);
    res.json({ tvl, protocols });
  } catch (err) {
    req.log.error(err);
    res.status(502).json({ error: "DeFiLlama unavailable" });
  }
});

router.post("/intelligence/analyze", async (req, res) => {
  const { coin, coinId, marketData, history, question } = req.body as {
    coin: string;
    coinId?: string;
    marketData: Record<string, unknown>;
    history: { prices?: [number, number][]; total_volumes?: [number, number][] };
    question?: string;
  };

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  try {
    const snap = await buildSnapshot({
      coinId: coinId ?? coin.toLowerCase().replace(/\s+/g, "-"),
      coinName: coin,
      marketData,
      history,
      question: question || undefined,
    });

    const report = buildReport(snap);
    const words = report.split(" ");
    const CHUNK = 4;
    const DELAY = 16;

    for (let i = 0; i < words.length; i += CHUNK) {
      const chunk = words.slice(i, i + CHUNK).join(" ") + (i + CHUNK < words.length ? " " : "");
      res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
      await new Promise(resolve => setTimeout(resolve, DELAY));
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error(err);
    res.write(`data: ${JSON.stringify({ error: "Oracle analysis failed" })}\n\n`);
    res.end();
  }
});

export default router;
