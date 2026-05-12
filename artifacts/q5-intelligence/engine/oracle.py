"""Oracle: combines all data sources into a unified intelligence snapshot."""
import asyncio
from typing import Any, Dict, List, Optional

from engine import market, chain, defi, indicators as ind


async def build_oracle_snapshot(
    coin_id: str,
    coin_name: str,
    market_data: Dict[str, Any],
    history: Dict[str, Any],
    question: Optional[str] = None,
) -> Dict[str, Any]:
    prices, volumes = market.extract_prices_volumes(history)

    chain_task = chain.get_base_chain_stats()
    chain_tvl_task = defi.get_chain_tvl("Base")
    protocols_task = defi.get_top_protocols_on_chain("Base", top=5)
    usdc_task = chain.get_usdc_total_supply()

    chain_stats, chain_tvl, top_protocols, usdc_supply = await asyncio.gather(
        chain_task, chain_tvl_task, protocols_task, usdc_task,
        return_exceptions=True,
    )

    if isinstance(chain_stats, Exception):
        chain_stats = {}
    if isinstance(chain_tvl, Exception):
        chain_tvl = {}
    if isinstance(top_protocols, Exception):
        top_protocols = []
    if isinstance(usdc_supply, Exception):
        usdc_supply = 0.0

    tech = ind.compute_all(prices, volumes) if prices else {}

    mkt = market_data.get("market_data", {}) if isinstance(market_data, dict) else {}
    cur = mkt.get("current_price", {}) if isinstance(mkt, dict) else {}
    price_usd = cur.get("usd", 0) if isinstance(cur, dict) else 0

    high_24 = (mkt.get("high_24h", {}) or {}).get("usd", 0)
    low_24 = (mkt.get("low_24h", {}) or {}).get("usd", 0)
    ath = (mkt.get("ath", {}) or {}).get("usd", 0)
    ath_date = (mkt.get("ath_date", {}) or {}).get("usd", "")
    atl = (mkt.get("atl", {}) or {}).get("usd", 0)
    mcap = (mkt.get("market_cap", {}) or {}).get("usd", 0)
    vol24 = (mkt.get("total_volume", {}) or {}).get("usd", 0)
    pct_24h = mkt.get("price_change_percentage_24h", 0) or 0
    pct_7d = mkt.get("price_change_percentage_7d", 0) or 0
    pct_30d = mkt.get("price_change_percentage_30d", 0) or 0

    pct_from_ath = ((price_usd - ath) / ath * 100) if ath else 0

    return {
        "coin_id": coin_id,
        "coin_name": coin_name,
        "price_usd": price_usd,
        "high_24h": high_24,
        "low_24h": low_24,
        "ath": ath,
        "ath_date": ath_date[:10] if ath_date else "",
        "atl": atl,
        "market_cap": mcap,
        "volume_24h": vol24,
        "pct_24h": pct_24h,
        "pct_7d": pct_7d,
        "pct_30d": pct_30d,
        "pct_from_ath": pct_from_ath,
        "prices": prices,
        "volumes": volumes,
        "indicators": tech,
        "chain_stats": chain_stats if isinstance(chain_stats, dict) else {},
        "chain_tvl": chain_tvl if isinstance(chain_tvl, dict) else {},
        "top_protocols": top_protocols if isinstance(top_protocols, list) else [],
        "usdc_supply_on_base": usdc_supply if isinstance(usdc_supply, float) else 0.0,
        "question": question,
    }
