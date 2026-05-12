export type ChainDef = {
  id: string;
  name: string;
  nativeSymbol: string;
  color: string;
  logoUrl: string;
  layer: "L1" | "L2";
  isEVM: boolean;
  wagmiChainId?: number;
  explorerBase: string;
  demoBalance: string;
  demoUsd: number;
  change24h: number;
  extraTokens?: { symbol: string; balance: string; usd: number }[];
};

export const CHAINS: ChainDef[] = [
  // ── L1 ──
  {
    id: "bitcoin",   name: "Bitcoin",       nativeSymbol: "BTC",  layer: "L1", isEVM: false,
    color: "#F7931A", logoUrl: "https://assets.coingecko.com/coins/images/1/small/bitcoin.png",
    explorerBase: "https://mempool.space/address/",
    demoBalance: "0.1230", demoUsd: 11_700, change24h: -1.28,
  },
  {
    id: "ethereum",  name: "Ethereum",      nativeSymbol: "ETH",  layer: "L1", isEVM: true, wagmiChainId: 1,
    color: "#627EEA", logoUrl: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
    explorerBase: "https://etherscan.io/address/",
    demoBalance: "2.4180", demoUsd: 8_104, change24h: 2.14,
    extraTokens: [{ symbol: "USDC", balance: "1,200.00", usd: 1200 }],
  },
  {
    id: "solana",    name: "Solana",        nativeSymbol: "SOL",  layer: "L1", isEVM: false,
    color: "#9945FF", logoUrl: "https://assets.coingecko.com/coins/images/4128/small/solana.png",
    explorerBase: "https://explorer.solana.com/address/",
    demoBalance: "45.200", demoUsd: 9_221, change24h: 4.72,
  },
  {
    id: "bnb",       name: "BNB Chain",     nativeSymbol: "BNB",  layer: "L1", isEVM: true, wagmiChainId: 56,
    color: "#F3BA2F", logoUrl: "https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png",
    explorerBase: "https://bscscan.com/address/",
    demoBalance: "8.000", demoUsd: 4_800, change24h: 1.05,
    extraTokens: [{ symbol: "USDT", balance: "500.00", usd: 500 }],
  },
  {
    id: "tron",      name: "Tron",          nativeSymbol: "TRX",  layer: "L1", isEVM: false,
    color: "#EF0027", logoUrl: "https://assets.coingecko.com/coins/images/1094/small/tron-logo.png",
    explorerBase: "https://tronscan.org/#/address/",
    demoBalance: "1,200", demoUsd: 444, change24h: -0.55,
  },
  {
    id: "cardano",   name: "Cardano",       nativeSymbol: "ADA",  layer: "L1", isEVM: false,
    color: "#0033AD", logoUrl: "https://assets.coingecko.com/coins/images/975/small/cardano.png",
    explorerBase: "https://cardanoscan.io/address/",
    demoBalance: "2,500", demoUsd: 975, change24h: 0.80,
  },
  {
    id: "avalanche", name: "Avalanche",     nativeSymbol: "AVAX", layer: "L1", isEVM: true, wagmiChainId: 43114,
    color: "#E84142", logoUrl: "https://assets.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png",
    explorerBase: "https://snowtrace.io/address/",
    demoBalance: "12.500", demoUsd: 875, change24h: 3.22,
  },
  {
    id: "ton",       name: "Toncoin",       nativeSymbol: "TON",  layer: "L1", isEVM: false,
    color: "#0088CC", logoUrl: "https://assets.coingecko.com/coins/images/17980/small/ton_symbol.png",
    explorerBase: "https://tonscan.org/address/",
    demoBalance: "200.00", demoUsd: 1_060, change24h: -2.10,
  },
  {
    id: "sui",       name: "Sui",           nativeSymbol: "SUI",  layer: "L1", isEVM: false,
    color: "#6FBCF0", logoUrl: "https://assets.coingecko.com/coins/images/26375/small/sui_asset.jpeg",
    explorerBase: "https://suiscan.xyz/mainnet/account/",
    demoBalance: "350.00", demoUsd: 490, change24h: 6.14,
  },
  {
    id: "polkadot",  name: "Polkadot",      nativeSymbol: "DOT",  layer: "L1", isEVM: false,
    color: "#E6007A", logoUrl: "https://assets.coingecko.com/coins/images/12171/small/polkadot.png",
    explorerBase: "https://polkascan.io/dot/account/",
    demoBalance: "80.00", demoUsd: 536, change24h: -0.92,
  },
  {
    id: "aptos",     name: "Aptos",         nativeSymbol: "APT",  layer: "L1", isEVM: false,
    color: "#00B5C3", logoUrl: "https://assets.coingecko.com/coins/images/26455/small/aptos_round.png",
    explorerBase: "https://explorer.aptoslabs.com/account/",
    demoBalance: "55.00", demoUsd: 594, change24h: 2.88,
  },
  // ── L2 ──
  {
    id: "arbitrum",  name: "Arbitrum",      nativeSymbol: "ETH",  layer: "L2", isEVM: true, wagmiChainId: 42161,
    color: "#12AAFF", logoUrl: "https://assets.coingecko.com/coins/images/16547/small/photo_2023-03-29_21.47.00.jpeg",
    explorerBase: "https://arbiscan.io/address/",
    demoBalance: "0.8200", demoUsd: 2_747, change24h: 2.14,
    extraTokens: [{ symbol: "ARB", balance: "500", usd: 410 }],
  },
  {
    id: "base",      name: "Base",          nativeSymbol: "ETH",  layer: "L2", isEVM: true, wagmiChainId: 8453,
    color: "#0052FF", logoUrl: "https://assets.coingecko.com/asset_platforms/images/131/small/base-network.png",
    explorerBase: "https://basescan.org/address/",
    demoBalance: "1.2000", demoUsd: 4_020, change24h: 2.14,
    extraTokens: [{ symbol: "USDC", balance: "4,500", usd: 4500 }],
  },
  {
    id: "polygon",   name: "Polygon",       nativeSymbol: "POL",  layer: "L2", isEVM: true, wagmiChainId: 137,
    color: "#8247E5", logoUrl: "https://assets.coingecko.com/coins/images/4713/small/polygon.png",
    explorerBase: "https://polygonscan.com/address/",
    demoBalance: "1,400", demoUsd: 700, change24h: -1.80,
    extraTokens: [{ symbol: "USDT", balance: "200", usd: 200 }],
  },
  {
    id: "optimism",  name: "Optimism",      nativeSymbol: "ETH",  layer: "L2", isEVM: true, wagmiChainId: 10,
    color: "#FF0420", logoUrl: "https://assets.coingecko.com/coins/images/25244/small/Optimism.png",
    explorerBase: "https://optimistic.etherscan.io/address/",
    demoBalance: "0.4500", demoUsd: 1_507, change24h: 2.14,
    extraTokens: [{ symbol: "OP", balance: "300", usd: 591 }],
  },
  {
    id: "blast",     name: "Blast",         nativeSymbol: "ETH",  layer: "L2", isEVM: true, wagmiChainId: 81457,
    color: "#FCFC03", logoUrl: "https://assets.coingecko.com/coins/images/35494/small/Blast.png",
    explorerBase: "https://blastscan.io/address/",
    demoBalance: "0.2200", demoUsd: 737, change24h: 2.14,
  },
  {
    id: "starknet",  name: "Starknet",      nativeSymbol: "STRK", layer: "L2", isEVM: false,
    color: "#EC796B", logoUrl: "https://assets.coingecko.com/coins/images/26433/small/starknet.png",
    explorerBase: "https://starkscan.co/contract/",
    demoBalance: "600.00", demoUsd: 342, change24h: -3.20,
  },
  {
    id: "mantle",    name: "Mantle",        nativeSymbol: "MNT",  layer: "L2", isEVM: true, wagmiChainId: 5000,
    color: "#000000", logoUrl: "https://assets.coingecko.com/coins/images/30980/small/token-logo.png",
    explorerBase: "https://explorer.mantle.xyz/address/",
    demoBalance: "820.00", demoUsd: 295, change24h: -0.44,
  },
];
