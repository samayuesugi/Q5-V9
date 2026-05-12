/**
 * Q5 Protocol contract addresses.
 * Currently on Base Sepolia testnet — not yet deployed to mainnet.
 * Replace with real addresses once mainnet deployment is complete.
 */

export const CONTRACTS: Record<string, string> = {
  "Q5 Vault (Core)":        "0x0000000000000000000000000000000000000001",
  "Strategy Registry":      "0x0000000000000000000000000000000000000002",
  "Q5 Governance Token":    "0x0000000000000000000000000000000000000003",
  "DAO Voting":             "0x0000000000000000000000000000000000000004",
};

export const USDC_ADDRESS   = "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as const;
export const WETH_ADDRESS   = "0x4200000000000000000000000000000000000006" as const;
export const CBBTC_ADDRESS  = "0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf" as const;
export const CHAIN_NAME     = "Base Sepolia";
export const IS_TESTNET     = true;
