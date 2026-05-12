import { useWallet } from "@/lib/walletContext";
import ConnectPage from "@/pages/ConnectPage";
import { ReactNode } from "react";

interface WalletGateProps {
  children: ReactNode;
}

export function WalletGate({ children }: WalletGateProps) {
  const { isLoggedIn } = useWallet();

  if (!isLoggedIn) {
    return <ConnectPage />;
  }

  return <>{children}</>;
}
