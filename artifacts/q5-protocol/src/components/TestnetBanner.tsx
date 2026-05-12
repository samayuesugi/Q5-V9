import { FlaskConical, X } from "lucide-react";
import { useState } from "react";

export function TestnetBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div
      className="fixed top-[72px] left-0 right-0 z-40 flex items-center justify-center gap-3 px-4 py-2 text-xs font-medium"
      style={{
        background: "linear-gradient(90deg, rgba(107,122,58,0.18) 0%, rgba(124,111,160,0.18) 100%)",
        borderBottom: "1px solid rgba(107,122,58,0.35)",
        backdropFilter: "blur(8px)",
      }}
      data-testid="banner-testnet"
    >
      <FlaskConical size={13} className="text-secondary shrink-0" style={{ color: "#6B7A3A" }} />
      <span className="text-white/80">
        Contracts not yet deployed on mainnet.{" "}
        <span className="font-bold" style={{ color: "#A89CC8" }}>
          Base Sepolia Testnet
        </span>{" "}
        — for testing only. Real funds are not at risk.
      </span>
      <button
        onClick={() => setDismissed(true)}
        className="ml-2 text-white/40 hover:text-white/80 transition-colors shrink-0"
        data-testid="button-dismiss-testnet-banner"
        aria-label="Dismiss testnet banner"
      >
        <X size={13} />
      </button>
    </div>
  );
}
