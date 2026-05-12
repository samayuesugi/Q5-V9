/** Base Chain on-chain data via JSON-RPC. */

const BASE_RPC = "https://mainnet.base.org";

interface RPCResponse { result?: string; error?: { message: string }; }

async function rpc(method: string, params: unknown[]): Promise<string | null> {
  try {
    const res = await fetch(BASE_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method, params, id: 1 }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json() as RPCResponse;
    return data.result ?? null;
  } catch {
    return null;
  }
}

function hexToInt(hex: string | null): number {
  if (!hex) return 0;
  try { return parseInt(hex, 16); } catch { return 0; }
}

export interface ChainStats {
  blockNumber: number;
  gasGwei: number;
  txInLastBlock: number;
  blockTimeMs: number;
  congestion: "low" | "medium" | "high";
  network: string;
  usdcSupplyOnBase: number;
}

export async function getBaseChainStats(): Promise<ChainStats> {
  const [blockNumHex, gasPriceHex] = await Promise.all([
    rpc("eth_blockNumber", []),
    rpc("eth_gasPrice", []),
  ]);

  const blockNumber = hexToInt(blockNumHex);
  const gasPriceWei = hexToInt(gasPriceHex);
  const gasGwei = gasPriceWei / 1e9;

  let txInLastBlock = 0;
  let blockTimeMs = 2000;

  if (blockNumHex) {
    const [blockData, prevBlockData] = await Promise.all([
      fetch(BASE_RPC, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method: "eth_getBlockByNumber", params: [blockNumHex, false], id: 1 }),
        signal: AbortSignal.timeout(8000),
      }).then(r => r.json()).catch(() => null),
      fetch(BASE_RPC, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method: "eth_getBlockByNumber", params: [("0x" + (blockNumber - 1).toString(16)), false], id: 2 }),
        signal: AbortSignal.timeout(8000),
      }).then(r => r.json()).catch(() => null),
    ]);

    if (blockData?.result) {
      txInLastBlock = (blockData.result.transactions ?? []).length;
      if (prevBlockData?.result) {
        const t1 = hexToInt(blockData.result.timestamp);
        const t0 = hexToInt(prevBlockData.result.timestamp);
        if (t1 > t0) blockTimeMs = (t1 - t0) * 1000;
      }
    }
  }

  const congestion: ChainStats["congestion"] =
    gasGwei < 0.01 ? "low" : gasGwei < 0.1 ? "medium" : "high";

  let usdcSupplyOnBase = 0;
  try {
    const usdc = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
    const supplyHex = await rpc("eth_call", [{ to: usdc, data: "0x18160ddd" }, "latest"]);
    if (supplyHex && supplyHex !== "0x") {
      usdcSupplyOnBase = hexToInt(supplyHex) / 1e6;
    }
  } catch { /* ignore */ }

  return {
    blockNumber,
    gasGwei: +gasGwei.toFixed(6),
    txInLastBlock,
    blockTimeMs,
    congestion,
    network: "Base Mainnet",
    usdcSupplyOnBase,
  };
}
