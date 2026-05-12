import { useState } from "react";

export const TOKEN_LOGOS: Record<string, string> = {
  ETH:   "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
  USDC:  "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
  WETH:  "https://assets.coingecko.com/coins/images/2518/small/weth.png",
  cbBTC: "https://assets.coingecko.com/coins/images/35963/small/cbbtc.png",
  BTC:   "https://assets.coingecko.com/coins/images/1/small/bitcoin.png",
};

const TOKEN_FALLBACK_COLORS: Record<string, string> = {
  ETH:   "#627EEA",
  USDC:  "#2775CA",
  WETH:  "#8EA7E9",
  cbBTC: "#F7931A",
  BTC:   "#F7931A",
  Q5:    "#7C6FA0",
};

interface TokenLogoProps {
  symbol: string;
  size?: number;
  className?: string;
}

export function TokenLogo({ symbol, size = 32, className = "" }: TokenLogoProps) {
  const [error, setError] = useState(false);
  const url = TOKEN_LOGOS[symbol];
  const color = TOKEN_FALLBACK_COLORS[symbol] ?? "#7C6FA0";
  const label = symbol.slice(0, 2);

  if (!url || error) {
    return (
      <div
        className={`rounded-full flex items-center justify-center text-white font-bold shrink-0 ${className}`}
        style={{ width: size, height: size, background: color, fontSize: size * 0.35 }}
      >
        {label}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={symbol}
      width={size}
      height={size}
      className={`rounded-full object-contain shrink-0 ${className}`}
      onError={() => setError(true)}
      style={{ width: size, height: size }}
    />
  );
}
