import { useState, useEffect, useCallback } from "react";
import { formatUnits } from "viem";
import { publicClients, getChainById, type TokenDef } from "@/lib/chainConfig";

const ERC20_ABI = [
  {
    inputs: [{ name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

export type TokenBalance = {
  token: TokenDef;
  raw: bigint;
  formatted: string;
  usd: number;
};

export type ChainBalances = {
  chainId: number;
  balances: TokenBalance[];
  isLoading: boolean;
  error: string | null;
};

async function fetchNativeBalance(
  client: ReturnType<typeof import("viem").createPublicClient>,
  address: `0x${string}`
): Promise<bigint> {
  return client.getBalance({ address });
}

async function fetchERC20Balance(
  client: ReturnType<typeof import("viem").createPublicClient>,
  tokenAddress: `0x${string}`,
  walletAddress: `0x${string}`
): Promise<bigint> {
  return client.readContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [walletAddress],
  });
}

export function useTokenBalances(
  address: `0x${string}` | null,
  chainId: number,
  prices: Record<string, number>
) {
  const [state, setState] = useState<ChainBalances>({
    chainId,
    balances: [],
    isLoading: false,
    error: null,
  });

  const fetchBalances = useCallback(async () => {
    if (!address) {
      setState({ chainId, balances: [], isLoading: false, error: null });
      return;
    }
    const chain = getChainById(chainId);
    if (!chain) return;
    const client = publicClients[chainId];
    if (!client) return;

    setState((s) => ({ ...s, isLoading: true, error: null }));

    try {
      const balances: TokenBalance[] = [];
      for (const token of chain.tokens) {
        try {
          let raw: bigint;
          if (!token.address) {
            raw = await fetchNativeBalance(client as any, address);
          } else {
            // Skip Q5 placeholder address
            if (token.address === "0x0000000000000000000000000000000000000001") {
              raw = 0n;
            } else {
              raw = await fetchERC20Balance(client as any, token.address, address);
            }
          }
          const formatted = parseFloat(formatUnits(raw, token.decimals)).toFixed(
            token.symbol === "USDC" || token.symbol === "USDT" || token.symbol === "BUSD" ? 2 : 6
          );
          const price = prices[token.coingeckoId] ?? (token.symbol === "USDC" || token.symbol === "USDT" || token.symbol === "BUSD" ? 1 : 0);
          const usd = parseFloat(formatted) * price;
          balances.push({ token, raw, formatted, usd });
        } catch {
          balances.push({
            token,
            raw: 0n,
            formatted: "0.000000",
            usd: 0,
          });
        }
      }
      setState({ chainId, balances, isLoading: false, error: null });
    } catch (err) {
      setState({ chainId, balances: [], isLoading: false, error: "Failed to fetch balances" });
    }
  }, [address, chainId, JSON.stringify(prices)]);

  useEffect(() => {
    fetchBalances();
    const interval = setInterval(fetchBalances, 30_000);
    return () => clearInterval(interval);
  }, [fetchBalances]);

  return { ...state, refetch: fetchBalances };
}
