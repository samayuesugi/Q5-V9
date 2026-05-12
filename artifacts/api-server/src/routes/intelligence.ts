import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

const cache = new Map<string, { data: unknown; ts: number }>();
const TTL: Record<string, number> = {
  coins:   60_000,
  market:  60_000,
  history: 120_000,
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
  });
  if (!res.ok) throw new Error(`CoinGecko ${res.status}: ${res.statusText}`);
  return res.json();
}

router.get("/intelligence/coins", async (req, res) => {
  const key = "coins";
  const cached = cacheGet(key, "coins");
  if (cached) { res.json(cached); return; }
  try {
    const data = await cgFetch(
      "/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=1h,24h,7d"
    );
    cacheSet(key, data);
    res.json(data);
  } catch (err) {
    req.log.error(err);
    res.status(502).json({ error: "Failed to fetch coins" });
  }
});

router.get("/intelligence/market/:id", async (req, res) => {
  const key = `market:${req.params.id}`;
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
  const key = `history:${req.params.id}:${days}`;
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

router.post("/intelligence/analyze", async (req, res) => {
  const { coin, marketData, history, question } = req.body as {
    coin: string;
    marketData: Record<string, unknown>;
    history: { prices: [number, number][] };
    question?: string;
  };

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const prices = (history?.prices ?? []).slice(-30);
    const pricePoints = prices
      .map(([ts, p]: [number, number]) => {
        const d = new Date(ts).toISOString().slice(0, 10);
        return `${d}: $${p.toFixed(2)}`;
      })
      .join("\n");

    const md = marketData as Record<string, unknown>;
    const mkt = (md?.market_data ?? {}) as Record<string, unknown>;
    const cur = (mkt?.current_price ?? {}) as Record<string, number>;
    const high24 = (mkt?.high_24h ?? {}) as Record<string, number>;
    const low24 = (mkt?.low_24h ?? {}) as Record<string, number>;
    const ath = (mkt?.ath ?? {}) as Record<string, number>;
    const athDate = (mkt?.ath_date ?? {}) as Record<string, string>;
    const cap = (mkt?.market_cap ?? {}) as Record<string, number>;
    const vol = (mkt?.total_volume ?? {}) as Record<string, number>;
    const pct24 = (mkt?.price_change_percentage_24h ?? 0) as number;
    const pct7 = (mkt?.price_change_percentage_7d ?? 0) as number;
    const pct30 = (mkt?.price_change_percentage_30d ?? 0) as number;

    const systemPrompt = `You are Q5 Intelligence — a professional DeFi and crypto market analyst built into the Q5 Protocol platform. 
You analyze real-time and historical on-chain market data to provide traders and investors with actionable insights.
Your tone is sharp, data-driven, and concise — like a Bloomberg terminal meets a quant analyst.
Use markdown formatting with headers, bullet points, and bold for key numbers.
Always ground your analysis in the actual data provided.`;

    const userPrompt = `Analyze ${coin} with the following live market data:

## Current Market Data
- Price: $${cur.usd?.toFixed(4) ?? "N/A"}
- 24h High: $${high24.usd?.toFixed(4) ?? "N/A"} | Low: $${low24.usd?.toFixed(4) ?? "N/A"}
- 24h Change: ${pct24?.toFixed(2) ?? "N/A"}%
- 7d Change: ${pct7?.toFixed(2) ?? "N/A"}%
- 30d Change: ${pct30?.toFixed(2) ?? "N/A"}%
- Market Cap: $${cap.usd ? (cap.usd / 1e9).toFixed(2) + "B" : "N/A"}
- 24h Volume: $${vol.usd ? (vol.usd / 1e6).toFixed(0) + "M" : "N/A"}
- All-Time High: $${ath.usd?.toFixed(4) ?? "N/A"} (reached ${athDate.usd?.slice(0, 10) ?? "N/A"})

## 30-Day Price History (daily close)
${pricePoints}

${question ? `## User Question\n${question}` : "## Analysis Request\nProvide a full market intelligence report covering: current price action, key support/resistance levels from the 30-day history, notable events and what caused major price movements, trend analysis (bullish/bearish/neutral), and a short-term outlook."}`;

    const stream = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error(err);
    res.write(`data: ${JSON.stringify({ error: "Analysis failed" })}\n\n`);
    res.end();
  }
});

export default router;
