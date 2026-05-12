"""Q5 Intelligence Oracle — FastAPI entry point.

Serves at /q5ai/* — pure Python, no third-party AI.
Data: Base Chain RPC + DeFiLlama + CoinGecko + custom TA engine.
"""
import asyncio
import json
import time
from typing import Any, Dict, Optional

from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from engine import market, chain, defi, oracle, report

app = FastAPI(title="Q5 Intelligence Oracle", root_path="/q5ai")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_cache: Dict[str, Dict[str, Any]] = {}
_CACHE_TTL = {
    "coins": 60,
    "coin_detail": 60,
    "history": 120,
    "chain_stats": 15,
    "chain_tvl": 120,
    "protocols": 180,
}


def _cache_get(key: str, kind: str) -> Optional[Any]:
    entry = _cache.get(key)
    if not entry:
        return None
    if time.time() - entry["ts"] > _CACHE_TTL.get(kind, 60):
        del _cache[key]
        return None
    return entry["data"]


def _cache_set(key: str, data: Any):
    _cache[key] = {"data": data, "ts": time.time()}


@app.get("/healthz")
async def health():
    return {"status": "ok", "service": "Q5 Intelligence Oracle"}


@app.get("/coins")
async def get_coins():
    cached = _cache_get("coins", "coins")
    if cached:
        return cached
    try:
        data = await market.fetch_coins(50)
        _cache_set("coins", data)
        return data
    except Exception as e:
        raise HTTPException(502, f"CoinGecko unavailable: {e}")


@app.get("/market/{coin_id}")
async def get_market(coin_id: str):
    key = f"mkt:{coin_id}"
    cached = _cache_get(key, "coin_detail")
    if cached:
        return cached
    try:
        data = await market.fetch_coin_detail(coin_id)
        _cache_set(key, data)
        return data
    except Exception as e:
        raise HTTPException(502, f"CoinGecko market data unavailable: {e}")


@app.get("/history/{coin_id}")
async def get_history(coin_id: str, days: int = 30):
    key = f"hist:{coin_id}:{days}"
    cached = _cache_get(key, "history")
    if cached:
        return cached
    try:
        data = await market.fetch_history(coin_id, days)
        _cache_set(key, data)
        return data
    except Exception as e:
        raise HTTPException(502, f"CoinGecko history unavailable: {e}")


@app.get("/chain/base")
async def get_chain_stats():
    cached = _cache_get("chain_stats", "chain_stats")
    if cached:
        return cached
    try:
        data = await chain.get_base_chain_stats()
        _cache_set("chain_stats", data)
        return data
    except Exception as e:
        raise HTTPException(502, f"Base Chain RPC unavailable: {e}")


@app.get("/defi/tvl")
async def get_tvl():
    cached = _cache_get("base_tvl", "chain_tvl")
    if cached:
        return cached
    try:
        data = await defi.get_chain_tvl("Base")
        _cache_set("base_tvl", data)
        return data
    except Exception as e:
        raise HTTPException(502, f"DeFiLlama unavailable: {e}")


@app.get("/defi/protocols")
async def get_protocols():
    cached = _cache_get("protocols", "protocols")
    if cached:
        return cached
    try:
        data = await defi.get_top_protocols_on_chain("Base", top=8)
        _cache_set("protocols", data)
        return data
    except Exception as e:
        raise HTTPException(502, f"DeFiLlama unavailable: {e}")


class AnalyzeRequest(BaseModel):
    coin: str
    coin_id: str = ""
    marketData: Dict[str, Any] = {}
    history: Dict[str, Any] = {}
    question: Optional[str] = None


@app.post("/analyze")
async def analyze(req: AnalyzeRequest):
    async def event_stream():
        try:
            snap = await oracle.build_oracle_snapshot(
                coin_id=req.coin_id or req.coin.lower().replace(" ", "-"),
                coin_name=req.coin,
                market_data=req.marketData,
                history=req.history,
                question=req.question or None,
            )
            async for chunk in report.stream_report(snap):
                yield f"data: {json.dumps({'content': chunk})}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.get("/snapshot/{coin_id}")
async def get_snapshot(coin_id: str, coin_name: str = "", days: int = 30):
    try:
        mkt_data, hist_data = await asyncio.gather(
            market.fetch_coin_detail(coin_id),
            market.fetch_history(coin_id, days),
        )
        snap = await oracle.build_oracle_snapshot(
            coin_id=coin_id,
            coin_name=coin_name or coin_id,
            market_data=mkt_data,
            history=hist_data,
        )
        snap_safe = {k: v for k, v in snap.items() if k not in ("prices", "volumes")}
        return snap_safe
    except Exception as e:
        raise HTTPException(502, str(e))
