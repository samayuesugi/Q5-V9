"""DeFiLlama data: TVL, yields, protocol stats."""
import httpx
import asyncio
from typing import Any, Dict, List, Optional

LLAMA_BASE = "https://api.llama.fi"
LLAMA_YIELDS = "https://yields.llama.fi"


async def get_chain_tvl(chain: str = "Base") -> Dict[str, Any]:
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            r = await client.get(f"{LLAMA_BASE}/v2/historicalChainTvl/{chain}")
            data = r.json()
            if isinstance(data, list) and len(data) >= 2:
                latest = data[-1]
                prev = data[-2]
                prev_week = data[-8] if len(data) >= 8 else data[0]
                prev_month = data[-31] if len(data) >= 31 else data[0]
                current_tvl = latest.get("tvl", 0)
                prev_tvl = prev.get("tvl", 1)
                week_tvl = prev_week.get("tvl", 1)
                month_tvl = prev_month.get("tvl", 1)
                return {
                    "chain": chain,
                    "tvl": current_tvl,
                    "change_24h_pct": ((current_tvl - prev_tvl) / prev_tvl * 100) if prev_tvl else 0,
                    "change_7d_pct": ((current_tvl - week_tvl) / week_tvl * 100) if week_tvl else 0,
                    "change_30d_pct": ((current_tvl - month_tvl) / month_tvl * 100) if month_tvl else 0,
                }
        except Exception:
            pass
    return {"chain": chain, "tvl": 0, "change_24h_pct": 0, "change_7d_pct": 0, "change_30d_pct": 0}


async def get_top_protocols_on_chain(chain: str = "Base", top: int = 8) -> List[Dict[str, Any]]:
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            r = await client.get(f"{LLAMA_BASE}/protocols")
            all_protocols = r.json()
            on_chain = []
            for p in all_protocols:
                chains = p.get("chains", [])
                if chain in chains:
                    chain_tvls = p.get("chainTvls", {})
                    chain_tvl = chain_tvls.get(chain, 0)
                    if chain_tvl and chain_tvl > 0:
                        on_chain.append({
                            "name": p.get("name", ""),
                            "category": p.get("category", ""),
                            "tvl": chain_tvl,
                            "change_1d": p.get("change_1d", 0),
                            "change_7d": p.get("change_7d", 0),
                        })
            on_chain.sort(key=lambda x: x["tvl"], reverse=True)
            return on_chain[:top]
        except Exception:
            return []


async def get_global_defi_stats() -> Dict[str, Any]:
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            r = await client.get(f"{LLAMA_BASE}/global")
            return r.json()
        except Exception:
            return {}


async def search_protocol_tvl(name: str) -> Optional[Dict[str, Any]]:
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            r = await client.get(f"{LLAMA_BASE}/protocol/{name.lower().replace(' ', '-')}")
            if r.status_code == 200:
                data = r.json()
                tvl_history = data.get("tvl", [])
                current = tvl_history[-1]["totalLiquidityUSD"] if tvl_history else 0
                prev = tvl_history[-2]["totalLiquidityUSD"] if len(tvl_history) > 1 else current
                return {
                    "name": data.get("name", name),
                    "category": data.get("category", ""),
                    "tvl": current,
                    "change_24h": ((current - prev) / prev * 100) if prev else 0,
                }
        except Exception:
            pass
    return None
