import {
  base, mainnet, bsc, arbitrum, polygon, avalanche,
  optimism, blast, mantle,
} from "viem/chains";
import { createPublicClient, http, type Chain } from "viem";

export type TokenDef = {
  symbol: string;
  name: string;
  decimals: number;
  address?: `0x${string}`;
  logoUrl: string;
  coingeckoId: string;
};

export type ChainConfig = {
  id: number;
  viemChain: Chain;
  name: string;
  shortName: string;
  nativeSymbol: string;
  color: string;
  logoUrl: string;
  explorerBase: string;
  tokens: TokenDef[];
  isPrimary?: boolean;
  rpcUrl?: string;
};

export const SUPPORTED_CHAINS: ChainConfig[] = [
  {
    id: 8453,
    viemChain: base,
    name: "Base",
    shortName: "base",
    nativeSymbol: "ETH",
    color: "#0052FF",
    logoUrl: "https://assets.coingecko.com/asset_platforms/images/131/small/base-network.png",
    explorerBase: "https://basescan.org/address/",
    isPrimary: true,
    tokens: [
      {
        symbol: "ETH",
        name: "Ethereum",
        decimals: 18,
        coingeckoId: "ethereum",
        logoUrl: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
      },
      {
        symbol: "USDC",
        name: "USD Coin",
        decimals: 6,
        address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        coingeckoId: "usd-coin",
        logoUrl: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
      },
      {
        symbol: "Q5",
        name: "Q5 Token",
        decimals: 18,
        address: "0x0000000000000000000000000000000000000001",
        coingeckoId: "",
        logoUrl: "",
      },
    ],
  },
  {
    id: 1,
    viemChain: mainnet,
    name: "Ethereum",
    shortName: "eth",
    nativeSymbol: "ETH",
    color: "#627EEA",
    logoUrl: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
    explorerBase: "https://etherscan.io/address/",
    tokens: [
      {
        symbol: "ETH",
        name: "Ethereum",
        decimals: 18,
        coingeckoId: "ethereum",
        logoUrl: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
      },
      {
        symbol: "USDC",
        name: "USD Coin",
        decimals: 6,
        address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
        coingeckoId: "usd-coin",
        logoUrl: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
      },
      {
        symbol: "USDT",
        name: "Tether",
        decimals: 6,
        address: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
        coingeckoId: "tether",
        logoUrl: "https://assets.coingecko.com/coins/images/325/small/Tether.png",
      },
    ],
  },
  {
    id: 56,
    viemChain: bsc,
    name: "BNB Chain",
    shortName: "bnb",
    nativeSymbol: "BNB",
    color: "#F3BA2F",
    logoUrl: "https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png",
    explorerBase: "https://bscscan.com/address/",
    tokens: [
      {
        symbol: "BNB",
        name: "BNB",
        decimals: 18,
        coingeckoId: "binancecoin",
        logoUrl: "https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png",
      },
      {
        symbol: "USDT",
        name: "Tether",
        decimals: 18,
        address: "0x55d398326f99059fF775485246999027B3197955",
        coingeckoId: "tether",
        logoUrl: "https://assets.coingecko.com/coins/images/325/small/Tether.png",
      },
      {
        symbol: "BUSD",
        name: "BUSD",
        decimals: 18,
        address: "0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56",
        coingeckoId: "binance-usd",
        logoUrl: "https://assets.coingecko.com/coins/images/9576/small/BUSD.png",
      },
    ],
  },
  {
    id: 42161,
    viemChain: arbitrum,
    name: "Arbitrum",
    shortName: "arb",
    nativeSymbol: "ETH",
    color: "#12AAFF",
    logoUrl: "https://assets.coingecko.com/coins/images/16547/small/photo_2023-03-29_21.47.00.jpeg",
    explorerBase: "https://arbiscan.io/address/",
    tokens: [
      {
        symbol: "ETH",
        name: "Ethereum",
        decimals: 18,
        coingeckoId: "ethereum",
        logoUrl: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
      },
      {
        symbol: "USDC",
        name: "USD Coin",
        decimals: 6,
        address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
        coingeckoId: "usd-coin",
        logoUrl: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
      },
      {
        symbol: "ARB",
        name: "Arbitrum",
        decimals: 18,
        address: "0x912CE59144191C1204E64559FE8253a0e49E6548",
        coingeckoId: "arbitrum",
        logoUrl: "https://assets.coingecko.com/coins/images/16547/small/photo_2023-03-29_21.47.00.jpeg",
      },
    ],
  },
  {
    id: 137,
    viemChain: polygon,
    name: "Polygon",
    shortName: "matic",
    nativeSymbol: "POL",
    color: "#8247E5",
    logoUrl: "https://assets.coingecko.com/coins/images/4713/small/polygon.png",
    explorerBase: "https://polygonscan.com/address/",
    tokens: [
      {
        symbol: "POL",
        name: "Polygon",
        decimals: 18,
        coingeckoId: "matic-network",
        logoUrl: "https://assets.coingecko.com/coins/images/4713/small/polygon.png",
      },
      {
        symbol: "USDC",
        name: "USD Coin",
        decimals: 6,
        address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
        coingeckoId: "usd-coin",
        logoUrl: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
      },
      {
        symbol: "USDT",
        name: "Tether",
        decimals: 6,
        address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
        coingeckoId: "tether",
        logoUrl: "https://assets.coingecko.com/coins/images/325/small/Tether.png",
      },
    ],
  },
  {
    id: 43114,
    viemChain: avalanche,
    name: "Avalanche",
    shortName: "avax",
    nativeSymbol: "AVAX",
    color: "#E84142",
    logoUrl: "https://assets.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png",
    explorerBase: "https://snowtrace.io/address/",
    tokens: [
      {
        symbol: "AVAX",
        name: "Avalanche",
        decimals: 18,
        coingeckoId: "avalanche-2",
        logoUrl: "https://assets.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png",
      },
      {
        symbol: "USDC",
        name: "USD Coin",
        decimals: 6,
        address: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E",
        coingeckoId: "usd-coin",
        logoUrl: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
      },
      {
        symbol: "USDT",
        name: "Tether",
        decimals: 6,
        address: "0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7",
        coingeckoId: "tether",
        logoUrl: "https://assets.coingecko.com/coins/images/325/small/Tether.png",
      },
    ],
  },
  {
    id: 10,
    viemChain: optimism,
    name: "Optimism",
    shortName: "op",
    nativeSymbol: "ETH",
    color: "#FF0420",
    logoUrl: "https://assets.coingecko.com/coins/images/25244/small/Optimism.png",
    explorerBase: "https://optimistic.etherscan.io/address/",
    tokens: [
      {
        symbol: "ETH",
        name: "Ethereum",
        decimals: 18,
        coingeckoId: "ethereum",
        logoUrl: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
      },
      {
        symbol: "USDC",
        name: "USD Coin",
        decimals: 6,
        address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
        coingeckoId: "usd-coin",
        logoUrl: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
      },
      {
        symbol: "OP",
        name: "Optimism",
        decimals: 18,
        address: "0x4200000000000000000000000000000000000042",
        coingeckoId: "optimism",
        logoUrl: "https://assets.coingecko.com/coins/images/25244/small/Optimism.png",
      },
    ],
  },
  {
    id: 81457,
    viemChain: blast,
    name: "Blast",
    shortName: "blast",
    nativeSymbol: "ETH",
    color: "#FCFC03",
    logoUrl: "https://assets.coingecko.com/coins/images/35494/small/Blast.png",
    explorerBase: "https://blastscan.io/address/",
    tokens: [
      {
        symbol: "ETH",
        name: "Ethereum",
        decimals: 18,
        coingeckoId: "ethereum",
        logoUrl: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
      },
      {
        symbol: "USDB",
        name: "USDB",
        decimals: 18,
        address: "0x4300000000000000000000000000000000000003",
        coingeckoId: "usdb",
        logoUrl: "https://assets.coingecko.com/coins/images/35494/small/Blast.png",
      },
    ],
  },
  {
    id: 5000,
    viemChain: mantle,
    name: "Mantle",
    shortName: "mantle",
    nativeSymbol: "MNT",
    color: "#6DB0A0",
    logoUrl: "https://assets.coingecko.com/coins/images/30980/small/token-logo.png",
    explorerBase: "https://explorer.mantle.xyz/address/",
    tokens: [
      {
        symbol: "MNT",
        name: "Mantle",
        decimals: 18,
        coingeckoId: "mantle",
        logoUrl: "https://assets.coingecko.com/coins/images/30980/small/token-logo.png",
      },
      {
        symbol: "USDC",
        name: "USD Coin",
        decimals: 6,
        address: "0x09Bc4E0D864854c6aFB6eB9A9cdF58aC190D0dF9",
        coingeckoId: "usd-coin",
        logoUrl: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
      },
    ],
  },
];

export const PRIMARY_CHAIN = SUPPORTED_CHAINS[0];

export const publicClients = Object.fromEntries(
  SUPPORTED_CHAINS.map((c) => [
    c.id,
    createPublicClient({ chain: c.viemChain, transport: http() }),
  ])
);

export function getChainById(id: number): ChainConfig | undefined {
  return SUPPORTED_CHAINS.find((c) => c.id === id);
}

export const COINGECKO_IDS = [
  "ethereum",
  "binancecoin",
  "matic-network",
  "avalanche-2",
  "arbitrum",
  "optimism",
  "mantle",
  "usd-coin",
  "tether",
  "binance-usd",
];
