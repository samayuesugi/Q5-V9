import { createConfig, http, fallback } from "wagmi";
import {
  baseSepolia, mainnet, bsc, polygon, arbitrum, base,
  optimism, avalanche, blast, mantle,
} from "wagmi/chains";
import { coinbaseWallet, injected, walletConnect } from "wagmi/connectors";

export const EVM_CHAINS = [
  mainnet, bsc, polygon, arbitrum, base, optimism, avalanche,
  blast, mantle, baseSepolia,
] as const;

const wcProjectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined;

const connectors = [
  injected({ target: "metaMask" }),
  coinbaseWallet({ appName: "Q5 Protocol" }),
  injected(),
  ...(wcProjectId
    ? [walletConnect({ projectId: wcProjectId, showQrModal: true })]
    : []),
];

const rpcUrl = (chainId: number) =>
  import.meta.env[`VITE_RPC_${chainId}`] as string | undefined;

function transport(chainId: number) {
  const custom = rpcUrl(chainId);
  return custom ? fallback([http(custom), http()]) : http();
}

export const config = createConfig({
  chains: EVM_CHAINS,
  connectors,
  transports: {
    [mainnet.id]:     transport(mainnet.id),
    [bsc.id]:         transport(bsc.id),
    [polygon.id]:     transport(polygon.id),
    [arbitrum.id]:    transport(arbitrum.id),
    [base.id]:        transport(base.id),
    [optimism.id]:    transport(optimism.id),
    [avalanche.id]:   transport(avalanche.id),
    [blast.id]:       transport(blast.id),
    [mantle.id]:      transport(mantle.id),
    [baseSepolia.id]: transport(baseSepolia.id),
  },
});
