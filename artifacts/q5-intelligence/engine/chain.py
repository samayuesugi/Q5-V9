"""Base Chain on-chain data via JSON-RPC and public APIs."""
import httpx
import asyncio
from typing import Any, Dict, Optional

BASE_RPC = "https://mainnet.base.org"
BASE_SEPOLIA_RPC = "https://sepolia.base.org"


async def _rpc(method: str, params: list, rpc_url: str = BASE_RPC) -> Any:
    payload = {"jsonrpc": "2.0", "method": method, "params": params, "id": 1}
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            r = await client.post(rpc_url, json=payload)
            data = r.json()
            return data.get("result")
        except Exception:
            return None


def _hex_to_int(hex_str: Optional[str]) -> int:
    if not hex_str:
        return 0
    try:
        return int(hex_str, 16)
    except (ValueError, TypeError):
        return 0


async def get_base_chain_stats() -> Dict[str, Any]:
    block_num_hex, gas_price_hex = await asyncio.gather(
        _rpc("eth_blockNumber", []),
        _rpc("eth_gasPrice", []),
    )

    block_number = _hex_to_int(block_num_hex)
    gas_price_wei = _hex_to_int(gas_price_hex)
    gas_gwei = gas_price_wei / 1e9

    block_data = None
    if block_num_hex:
        block_data = await _rpc("eth_getBlockByNumber", [block_num_hex, False])

    tx_count = 0
    block_time_ms = 2000
    if block_data and isinstance(block_data, dict):
        txs = block_data.get("transactions", [])
        tx_count = len(txs)
        ts_hex = block_data.get("timestamp", "0x0")
        block_ts = _hex_to_int(ts_hex)

    prev_block_hex = hex(block_number - 1) if block_number else None
    prev_block = None
    if prev_block_hex:
        prev_block = await _rpc("eth_getBlockByNumber", [prev_block_hex, False])

    if block_data and prev_block and isinstance(block_data, dict) and isinstance(prev_block, dict):
        t1 = _hex_to_int(block_data.get("timestamp", "0x0"))
        t0 = _hex_to_int(prev_block.get("timestamp", "0x0"))
        if t1 > t0:
            block_time_ms = (t1 - t0) * 1000

    congestion = "low" if gas_gwei < 0.01 else "medium" if gas_gwei < 0.1 else "high"

    return {
        "block_number": block_number,
        "gas_gwei": round(gas_gwei, 6),
        "gas_wei": gas_price_wei,
        "tx_in_last_block": tx_count,
        "block_time_ms": block_time_ms,
        "congestion": congestion,
        "network": "Base Mainnet",
        "rpc": BASE_RPC,
    }


async def get_eth_balance(address: str, rpc_url: str = BASE_RPC) -> float:
    result = await _rpc("eth_getBalance", [address, "latest"], rpc_url)
    wei = _hex_to_int(result)
    return wei / 1e18


async def get_token_decimals(token_address: str, rpc_url: str = BASE_RPC) -> int:
    data = "0x313ce567"
    result = await _rpc("eth_call", [{"to": token_address, "data": data}, "latest"], rpc_url)
    if result and result != "0x":
        return _hex_to_int(result)
    return 18


async def get_usdc_total_supply(rpc_url: str = BASE_RPC) -> float:
    usdc = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
    data = "0x18160ddd"
    result = await _rpc("eth_call", [{"to": usdc, "data": data}, "latest"], rpc_url)
    if result and result != "0x":
        raw = _hex_to_int(result)
        return raw / 1e6
    return 0.0
