import {
  createContext, useContext, useState, useEffect, useRef,
  useCallback, ReactNode,
} from "react";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import {
  encryptPrivateKey, decryptPrivateKey,
  getAccount, saveAccount,
  setSession, getSession, clearSession,
} from "./walletStorage";
import {
  hashPin, verifyPin,
  savePinHash, getPinHash, clearPinHash,
  saveBiometricCredId, getBiometricCredId, clearBiometricCredId,
  saveLockTimeout, getLockTimeout,
  registerBiometric, verifyBiometric,
} from "./walletLock";

interface WalletContextValue {
  // Auth
  isLoggedIn: boolean;
  isConnected: boolean;
  address: `0x${string}` | null;
  email: string | null;
  selectedChainId: number;
  setSelectedChainId: (id: number) => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<{ privateKey: `0x${string}` }>;
  logout: () => void;
  getPrivateKey: () => `0x${string}` | null;
  hasAccount: (email: string) => boolean;
  // Lock
  isLocked: boolean;
  hasPin: boolean;
  hasBiometric: boolean;
  lockTimeoutMs: number;
  lock: () => void;
  unlockWithPin: (pin: string) => Promise<boolean>;
  unlockWithBiometric: () => Promise<boolean>;
  setupPin: (pin: string) => Promise<void>;
  removePin: () => void;
  setupBiometric: () => Promise<boolean>;
  removeBiometric: () => void;
  setLockTimeout: (ms: number) => void;
}

const WalletCtx = createContext<WalletContextValue>({
  isLoggedIn: false, isConnected: false, address: null, email: null,
  selectedChainId: 8453, setSelectedChainId: () => {},
  login: async () => {}, signup: async () => ({ privateKey: "0x" as `0x${string}` }),
  logout: () => {}, getPrivateKey: () => null, hasAccount: () => false,
  isLocked: false, hasPin: false, hasBiometric: false, lockTimeoutMs: 5 * 60_000,
  lock: () => {}, unlockWithPin: async () => false, unlockWithBiometric: async () => false,
  setupPin: async () => {}, removePin: () => {}, setupBiometric: async () => false,
  removeBiometric: () => {}, setLockTimeout: () => {},
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [address, setAddress] = useState<`0x${string}` | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [selectedChainId, setSelectedChainId] = useState(8453);
  const pkRef = useRef<`0x${string}` | null>(null);

  // Lock state
  const [isLocked, setIsLocked] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [hasBiometric, setHasBiometric] = useState(false);
  const [lockTimeoutMs, setLockTimeoutMsState] = useState(() => getLockTimeout());
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityRef = useRef(Date.now());

  // Restore session
  useEffect(() => {
    const session = getSession();
    if (session) {
      try {
        const account = privateKeyToAccount(session.privateKey as `0x${string}`);
        pkRef.current = session.privateKey as `0x${string}`;
        setAddress(account.address);
        setEmail(session.email);
        setIsLoggedIn(true);
        // Restore PIN / biometric state
        const pinHash = getPinHash();
        const credId = getBiometricCredId();
        if (pinHash) {
          setHasPin(true);
          setIsLocked(true); // auto-lock on page load if PIN is set
        }
        if (credId) setHasBiometric(true);
      } catch {
        clearSession();
      }
    }
  }, []);

  // ── Auto-lock timer ───────────────────────────────────────────────────
  const resetLockTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    if (lockTimeoutMs === 0) return; // "Never"
    lockTimerRef.current = setTimeout(() => {
      if (getPinHash()) setIsLocked(true);
    }, lockTimeoutMs);
  }, [lockTimeoutMs]);

  // Activity listeners
  useEffect(() => {
    if (!isLoggedIn || !hasPin) return;
    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "click"];
    const handler = () => resetLockTimer();
    events.forEach((e) => window.addEventListener(e, handler, { passive: true }));
    resetLockTimer();
    return () => {
      events.forEach((e) => window.removeEventListener(e, handler));
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, [isLoggedIn, hasPin, resetLockTimer]);

  // Lock on tab hide
  useEffect(() => {
    if (!hasPin) return;
    const handler = () => {
      if (document.visibilityState === "hidden" && getPinHash()) {
        setIsLocked(true);
      }
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, [hasPin]);

  // ── Auth ──────────────────────────────────────────────────────────────
  const login = async (emailInput: string, password: string) => {
    const normalEmail = emailInput.toLowerCase().trim();
    const stored = getAccount(normalEmail);
    if (!stored) throw new Error("No account found with this email");
    let pk: string;
    try {
      pk = await decryptPrivateKey(stored.encryptedKey, stored.salt, stored.iv, password);
    } catch {
      throw new Error("Invalid password");
    }
    const account = privateKeyToAccount(pk as `0x${string}`);
    if (account.address.toLowerCase() !== stored.address.toLowerCase()) {
      throw new Error("Invalid password");
    }
    pkRef.current = pk as `0x${string}`;
    setSession(normalEmail, pk);
    setAddress(stored.address);
    setEmail(normalEmail);
    setIsLoggedIn(true);
    // Restore PIN state
    const pinHash = getPinHash();
    const credId = getBiometricCredId();
    if (pinHash) { setHasPin(true); setIsLocked(true); }
    if (credId) setHasBiometric(true);
  };

  const signup = async (emailInput: string, password: string): Promise<{ privateKey: `0x${string}` }> => {
    const normalEmail = emailInput.toLowerCase().trim();
    const existing = getAccount(normalEmail);
    if (existing) throw new Error("An account already exists with this email");
    const pk = generatePrivateKey();
    const account = privateKeyToAccount(pk);
    const { encryptedKey, salt, iv } = await encryptPrivateKey(pk, password);
    saveAccount({ email: normalEmail, encryptedKey, salt, iv, address: account.address });
    pkRef.current = pk;
    setSession(normalEmail, pk);
    setAddress(account.address);
    setEmail(normalEmail);
    setIsLoggedIn(true);
    return { privateKey: pk };
  };

  const logout = () => {
    clearSession();
    clearPinHash();
    clearBiometricCredId();
    pkRef.current = null;
    setAddress(null);
    setEmail(null);
    setIsLoggedIn(false);
    setIsLocked(false);
    setHasPin(false);
    setHasBiometric(false);
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
  };

  const getPrivateKey = () => pkRef.current;
  const hasAccount = (emailInput: string) => !!getAccount(emailInput.toLowerCase().trim());

  // ── Lock / unlock ─────────────────────────────────────────────────────
  const lock = useCallback(() => {
    if (hasPin) setIsLocked(true);
  }, [hasPin]);

  const unlockWithPin = useCallback(async (pin: string): Promise<boolean> => {
    const stored = getPinHash();
    if (!stored) return false;
    const ok = await verifyPin(pin, stored);
    if (ok) {
      setIsLocked(false);
      resetLockTimer();
    }
    return ok;
  }, [resetLockTimer]);

  const unlockWithBiometric = useCallback(async (): Promise<boolean> => {
    const credId = getBiometricCredId();
    if (!credId) return false;
    const ok = await verifyBiometric(credId);
    if (ok) {
      setIsLocked(false);
      resetLockTimer();
    }
    return ok;
  }, [resetLockTimer]);

  const setupPin = useCallback(async (pin: string) => {
    const h = await hashPin(pin);
    savePinHash(h);
    setHasPin(true);
    setIsLocked(false);
    resetLockTimer();
  }, [resetLockTimer]);

  const removePin = useCallback(() => {
    clearPinHash();
    clearBiometricCredId();
    setHasPin(false);
    setHasBiometric(false);
    setIsLocked(false);
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
  }, []);

  const setupBiometric = useCallback(async (): Promise<boolean> => {
    if (!email) return false;
    const credId = await registerBiometric(email);
    if (credId) {
      saveBiometricCredId(credId);
      setHasBiometric(true);
      return true;
    }
    return false;
  }, [email]);

  const removeBiometric = useCallback(() => {
    clearBiometricCredId();
    setHasBiometric(false);
  }, []);

  const setLockTimeout = useCallback((ms: number) => {
    saveLockTimeout(ms);
    setLockTimeoutMsState(ms);
  }, []);

  return (
    <WalletCtx.Provider
      value={{
        isLoggedIn, isConnected: isLoggedIn, address, email,
        selectedChainId, setSelectedChainId,
        login, signup, logout, getPrivateKey, hasAccount,
        isLocked, hasPin, hasBiometric, lockTimeoutMs,
        lock, unlockWithPin, unlockWithBiometric,
        setupPin, removePin, setupBiometric, removeBiometric, setLockTimeout,
      }}
    >
      {children}
    </WalletCtx.Provider>
  );
}

export function useWallet() {
  return useContext(WalletCtx);
}
