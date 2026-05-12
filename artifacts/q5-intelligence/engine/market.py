"""CoinGecko market data fetcher."""
import httpx
from typing import Any, Dict, List, Optional

CG_BASE = "https://api.coingecko.com/api/v3"
HEADERS = {"Accept": "application/json", "User-Agent": "Q5-Intelligence/1.0"}


async def fetch_coins(limit: int = 50) -> List[Dict[str, Any]]:
    url = (
        f"{CG_BASE}/coins/markets"
        f"?vs_currency=usd&order=market_cap_desc&per_page={limit}&page=1"
        f"&sparkline=false&price_change_percentage=1h,24h,7d"
    )
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(url, headers=HEADERS)
        r.raise_for_status()
        return r.json()


async def fetch_coin_detail(coin_id: str) -> Dict[str, Any]:
    url = (
        f"{CG_BASE}/coins/{coin_id}"
        "?localization=false&tickers=false&market_data=true"
        "&community_data=false&developer_data=false&sparkline=false"
    )
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(url, headers=HEADERS)
        r.raise_for_status()
        return r.json()


async def fetch_history(coin_id: str, days: int = 30) -> Dict[str, Any]:
    url = (
        f"{CG_BASE}/coins/{coin_id}/market_chart"
        f"?vs_currency=usd&days={days}&interval=daily"
    )
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.get(url, headers=HEADERS)
        r.raise_for_status()
        return r.json()


def extract_prices_volumes(history: Dict[str, Any]):
    prices = [p[1] for p in history.get("prices", [])]
    volumes = [v[1] for v in history.get("total_volumes", [])]
    return prices, volumes
