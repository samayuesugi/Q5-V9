import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, ChevronDown, AlertTriangle, Loader2, QrCode, X,
  CheckCircle2, ExternalLink, Scan,
} from "lucide-react";
import { createWalletClient, createPublicClient, http, parseUnits, formatUnits, encodeFunctionData, isAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { SUPPORTED_CHAINS, getChainById, type TokenDef } from "@/lib/chainConfig";
import { useWallet } from "@/lib/walletContext";
import { type PriceMap, getPriceForToken } from "@/hooks/usePrices";
import { addTxRecord } from "@/lib/walletStorage";
import { toast } from "sonner";

const ERC20_TRANSFER_ABI = [
  {
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    name: "transfer",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;

interface SendPanelProps {
  chainId: number;
  prices: PriceMap;
}

type TxStage = "idle" | "estimating" | "confirming" | "sending" | "done" | "error";

export function SendPanel({ chainId, prices }: SendPanelProps) {
  const { address, getPrivateKey } = useWallet();
  const [selectedChainId, setSelectedChainId] = useState(chainId);
  const [chain, setChain] = useState(() => getChainById(chainId) ?? SUPPORTED_CHAINS[0]);
  const [selectedTokenIdx, setSelectedTokenIdx] = useState(0);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [stage, setStage] = useState<TxStage>("idle");
  const [gasEstimate, setGasEstimate] = useState<string | null>(null);
  const [gasUsd, setGasUsd] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [showTokenMenu, setShowTokenMenu] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [showChainMenu, setShowChainMenu] = useState(false);
  const scannerRef = useRef<any>(null);
  const scannerDivId = "q5-qr-scanner-div";

  useEffect(() => {
    const c = getChainById(selectedChainId) ?? SUPPORTED_CHAINS[0];
    setChain(c);
    setSelectedTokenIdx(0);
    setGasEstimate(null);
    setGasUsd(null);
  }, [selectedChainId]);

  const token = chain.tokens[selectedTokenIdx];
  const usdValue = token
    ? parseFloat(amount || "0") * getPriceForToken(token.coingeckoId, prices)
    : 0;
  const ethPrice = prices["ethereum"] ?? 3000;

  const estimateGas = useCallback(async () => {
    if (!address || !isAddress(recipient) || !amount || parseFloat(amount) <= 0 || !token) {
      setGasEstimate(null);
      setGasUsd(null);
      return;
    }
    try {
      const client = createPublicClient({ chain: chain.viemChain, transport: http() });
      const amtBig = parseUnits(amount, token.decimals);
      let gasUnits: bigint;
      if (!token.address) {
        gasUnits = await client.estimateGas({
          account: address,
          to: recipient as `0x${string}`,
          value: amtBig,
        });
      } else {
        if (token.address === "0x0000000000000000000000000000000000000001") {
          setGasEstimate("—"); setGasUsd("—"); return;
        }
        gasUnits = await client.estimateGas({
          account: address,
          to: token.address,
          data: encodeFunctionData({
            abi: ERC20_TRANSFER_ABI,
            functionName: "transfer",
            args: [recipient as `0x${string}`, amtBig],
          }),
        });
      }
      const gasPrice = await client.getGasPrice();
      const gasCostWei = gasUnits * gasPrice;
      const gasCostEth = parseFloat(formatUnits(gasCostWei, 18));
      const nativePrice = prices["ethereum"] ?? prices["binancecoin"] ?? prices["avalanche-2"] ?? ethPrice;
      const gasCostUsd = gasCostEth * nativePrice;
      setGasEstimate(`${gasCostEth.toFixed(8)} ${chain.nativeSymbol}`);
      setGasUsd(`$${gasCostUsd.toFixed(4)}`);
    } catch {
      setGasEstimate("Unable to estimate");
      setGasUsd(null);
    }
  }, [address, recipient, amount, token, chain, prices]);

  useEffect(() => {
    const t = setTimeout(estimateGas, 600);
    return () => clearTimeout(t);
  }, [estimateGas]);

  const startQrScanner = async () => {
    setShowQrScanner(true);
    setTimeout(async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        const scanner = new Html5Qrcode(scannerDivId);
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (text: string) => {
            const addr = text.startsWith("ethereum:") ? text.split(":")[1].split("@")[0] : text.trim();
            setRecipient(addr);
            stopQrScanner();
            toast.success("Address scanned");
          },
          () => {}
        );
      } catch (err) {
        toast.error("Camera access denied or not available");
        setShowQrScanner(false);
      }
    }, 200);
  };

  const stopQrScanner = async () => {
    if (scannerRef.current) {
      try { await scannerRef.current.stop(); } catch {}
      try { scannerRef.current.clear(); } catch {}
      scannerRef.current = null;
    }
    setShowQrScanner(false);
  };

  const handleSend = async () => {
    if (!address || !token || !isAddress(recipient) || !amount || parseFloat(amount) <= 0) return;
    const pk = getPrivateKey();
    if (!pk) { toast.error("Wallet locked — please log in again"); return; }

    setStage("sending");
    setErrorMsg("");

    try {
      const account = privateKeyToAccount(pk);
      const walletClient = createWalletClient({
        account,
        chain: chain.viemChain,
        transport: http(),
      });
      const amtBig = parseUnits(amount, token.decimals);
      let hash: `0x${string}`;

      if (!token.address || token.address === "0x0000000000000000000000000000000000000001") {
        hash = await walletClient.sendTransaction({
          to: recipient as `0x${string}`,
          value: amtBig,
          chain: chain.viemChain,
        });
      } else {
        hash = await walletClient.writeContract({
          address: token.address,
          abi: ERC20_TRANSFER_ABI,
          functionName: "transfer",
          args: [recipient as `0x${string}`, amtBig],
          chain: chain.viemChain,
        });
      }

      setTxHash(hash);
      setStage("done");

      addTxRecord(address, {
        hash,
        type: "send",
        tokenSymbol: token.symbol,
        amount,
        to: recipient,
        from: address,
        chainId: chain.id,
        timestamp: Date.now(),
        status: "pending",
      });

      toast.success(`Sent ${amount} ${token.symbol}`, {
        description: `Tx: ${hash.slice(0, 10)}…`,
        action: {
          label: "View",
          onClick: () => window.open(`${chain.explorerBase}tx/${hash}`, "_blank"),
        },
      });
    } catch (err: any) {
      setStage("error");
      const msg = err?.shortMessage ?? err?.message ?? "Transaction failed";
      setErrorMsg(msg);
      toast.error("Transaction failed", { description: msg });
    }
  };

  const reset = () => {
    setStage("idle");
    setRecipient("");
    setAmount("");
    setTxHash(null);
    setErrorMsg("");
    setGasEstimate(null);
    setGasUsd(null);
  };

  const isValidRecipient = isAddress(recipient);
  const canSend = isValidRecipient && parseFloat(amount || "0") > 0 && stage === "idle";

  const inputCls = "w-full px-4 py-3 rounded-xl text-sm focus:outline-none transition-all"
    + " text-foreground placeholder:text-muted-foreground"
    + " focus:border-[#7C6FA0]/60"
    + " bg-[var(--input-bg)] border border-[var(--input-border)]";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="max-w-md mx-auto"
    >
      {/* QR Scanner Modal */}
      <AnimatePresence>
        {showQrScanner && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
            onClick={stopQrScanner}
          >
            <motion.div
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              onClick={e => e.stopPropagation()}
              className="rounded-2xl overflow-hidden w-full max-w-sm"
              style={{ background: "var(--modal-bg)", border: "1px solid var(--panel-border)" }}
            >
              <div className="px-5 py-4 flex items-center justify-between"
                style={{ borderBottom: "1px solid var(--panel-divider)" }}>
                <div className="flex items-center gap-2">
                  <Scan size={15} className="text-[#7C6FA0]" />
                  <p className="text-sm font-bold text-foreground">Scan Wallet Address</p>
                </div>
                <button onClick={stopQrScanner}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40">
                  <X size={15} />
                </button>
              </div>
              <div id={scannerDivId} className="w-full" style={{ minHeight: 280 }} />
              <div className="px-5 py-3">
                <p className="text-xs text-muted-foreground text-center">Point at a wallet address QR code</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="rounded-2xl overflow-hidden"
        style={{ background: "var(--panel-bg)", border: "1px solid var(--panel-border)", backdropFilter: "blur(16px)" }}>

        <div className="px-5 pt-5 pb-4" style={{ borderBottom: "1px solid var(--panel-divider)" }}>
          <h3 className="font-bold text-foreground text-base">Send Funds</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Transfer tokens to any address</p>
        </div>

        <AnimatePresence mode="wait">
          {stage === "done" ? (
            <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="px-6 py-10 flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                <CheckCircle2 size={32} className="text-green-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground mb-1">Transaction Sent</h3>
                <p className="text-sm text-muted-foreground">Your transaction has been broadcast to {chain.name}</p>
              </div>
              {txHash && (
                <a href={`${chain.explorerBase}tx/${txHash}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs text-[#7C6FA0] hover:underline">
                  <ExternalLink size={11} /> View on Explorer
                </a>
              )}
              <button onClick={reset}
                className="px-6 py-2.5 rounded-xl border text-sm text-muted-foreground hover:text-foreground hover:border-border transition-all"
                style={{ borderColor: "var(--panel-border)" }}>
                Send Another
              </button>
            </motion.div>
          ) : (
            <motion.div key="form" className="px-5 py-4 flex flex-col gap-4">
              {/* Chain selector */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Network</label>
                <div className="relative">
                  <button onClick={() => setShowChainMenu(!showChainMenu)}
                    className="w-full flex items-center gap-2.5 px-4 py-3 rounded-xl hover:bg-muted/20 transition-all"
                    style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)" }}>
                    <div className="w-5 h-5 rounded-full overflow-hidden shrink-0">
                      <img src={chain.logoUrl} alt={chain.name} className="w-full h-full object-cover"
                        onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    </div>
                    <span className="flex-1 text-left text-sm text-foreground font-medium">{chain.name}</span>
                    <ChevronDown size={14} className={`text-muted-foreground transition-transform ${showChainMenu ? "rotate-180" : ""}`} />
                  </button>
                  <AnimatePresence>
                    {showChainMenu && (
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                        className="absolute top-full left-0 right-0 mt-1 rounded-xl overflow-hidden z-20"
                        style={{ background: "var(--modal-bg)", border: "1px solid var(--panel-border)" }}>
                        {SUPPORTED_CHAINS.map(c => (
                          <button key={c.id} onClick={() => { setSelectedChainId(c.id); setShowChainMenu(false); }}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-muted/30 transition-colors text-left">
                            <div className="w-5 h-5 rounded-full overflow-hidden shrink-0">
                              <img src={c.logoUrl} alt={c.name} className="w-full h-full object-cover" />
                            </div>
                            <span className="text-sm text-foreground">{c.name}</span>
                            {c.isPrimary && <span className="ml-auto text-[10px] text-[#7C6FA0] font-semibold">PRIMARY</span>}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Recipient */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Recipient Address</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      className={inputCls}
                      placeholder="0x..."
                      value={recipient}
                      onChange={e => setRecipient(e.target.value.trim())}
                    />
                    {recipient && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {isValidRecipient
                          ? <CheckCircle2 size={14} className="text-green-500" />
                          : <AlertTriangle size={14} className="text-red-500" />}
                      </div>
                    )}
                  </div>
                  <button onClick={startQrScanner}
                    className="shrink-0 w-11 flex items-center justify-center rounded-xl text-muted-foreground hover:text-[#7C6FA0] hover:border-[#7C6FA0]/30 hover:bg-[#7C6FA0]/8 transition-all"
                    style={{ border: "1px solid var(--input-border)", background: "var(--input-bg)" }}>
                    <QrCode size={16} />
                  </button>
                </div>
                {recipient && !isValidRecipient && (
                  <p className="text-[11px] text-red-500 mt-1">Invalid EVM address</p>
                )}
              </div>

              {/* Token + Amount */}
              <div className="grid grid-cols-5 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Token</label>
                  <div className="relative">
                    <button onClick={() => setShowTokenMenu(!showTokenMenu)}
                      className="w-full flex items-center gap-2 px-3 py-3 rounded-xl hover:bg-muted/20 transition-all"
                      style={{ border: "1px solid var(--input-border)", background: "var(--input-bg)" }}>
                      <TokenLogo token={token} size={18} />
                      <span className="flex-1 text-left text-sm text-foreground font-semibold truncate">{token?.symbol}</span>
                      <ChevronDown size={12} className={`text-muted-foreground transition-transform shrink-0 ${showTokenMenu ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence>
                      {showTokenMenu && (
                        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                          className="absolute top-full left-0 right-0 mt-1 rounded-xl overflow-hidden z-20"
                          style={{ background: "var(--modal-bg)", border: "1px solid var(--panel-border)" }}>
                          {chain.tokens.map((t, i) => (
                            <button key={t.symbol} onClick={() => { setSelectedTokenIdx(i); setShowTokenMenu(false); }}
                              className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-muted/30 transition-colors text-left">
                              <TokenLogo token={t} size={16} />
                              <span className="text-sm text-foreground">{t.symbol}</span>
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
                <div className="col-span-3">
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Amount</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className={inputCls}
                    placeholder="0.00"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                  />
                </div>
              </div>

              {/* USD equivalent */}
              {amount && parseFloat(amount) > 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="flex items-center justify-between text-xs px-1">
                  <span className="text-muted-foreground">USD equivalent</span>
                  <span className="text-foreground/70 font-semibold">${usdValue.toFixed(2)}</span>
                </motion.div>
              )}

              {/* Gas estimate */}
              {gasEstimate && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="rounded-xl px-4 py-3 flex items-center justify-between"
                  style={{ background: "var(--input-bg)", border: "1px solid var(--panel-divider)" }}>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">Estimated gas</span>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-mono text-foreground/70">{gasEstimate}</p>
                    {gasUsd && <p className="text-[11px] text-muted-foreground">{gasUsd}</p>}
                  </div>
                </motion.div>
              )}

              {/* Error */}
              {stage === "error" && errorMsg && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="rounded-xl bg-red-500/8 border border-red-500/20 px-4 py-3 flex items-start gap-2">
                  <AlertTriangle size={13} className="text-red-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-500">{errorMsg}</p>
                </motion.div>
              )}

              {/* Send button */}
              <motion.button
                onClick={handleSend}
                disabled={!canSend}
                whileHover={canSend ? { scale: 1.01 } : {}} whileTap={canSend ? { scale: 0.99 } : {}}
                className="w-full py-3.5 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                style={{ background: "linear-gradient(135deg, #7C6FA0 0%, #5a4f80 100%)" }}
              >
                {stage === "sending" ? (
                  <><Loader2 size={15} className="animate-spin" /> Broadcasting…</>
                ) : (
                  <><Send size={15} /> Send {token?.symbol}</>
                )}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function TokenLogo({ token, size }: { token: TokenDef | undefined; size: number }) {
  const [err, setErr] = useState(false);
  if (!token) return null;
  if (err || !token.logoUrl) {
    return (
      <div className="rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0"
        style={{ width: size, height: size, background: "#7C6FA0" }}>
        {token.symbol[0]}
      </div>
    );
  }
  return (
    <img src={token.logoUrl} alt={token.symbol} width={size} height={size}
      className="rounded-full object-contain shrink-0" style={{ width: size, height: size }}
      onError={() => setErr(true)} />
  );
}
