export type StoredAccount = {
  email: string;
  encryptedKey: string;
  address: `0x${string}`;
  salt: string;
  iv: string;
};

export type TxRecord = {
  hash: string;
  type: "send" | "receive";
  tokenSymbol: string;
  amount: string;
  to: string;
  from: string;
  chainId: number;
  timestamp: number;
  status: "pending" | "confirmed" | "failed";
};

const ACCOUNTS_KEY = "q5_wallet_accounts_v2";
const SESSION_KEY = "q5_wallet_session_v2";

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMat = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt.buffer as ArrayBuffer, iterations: 200_000, hash: "SHA-256" },
    keyMat,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function b64(arr: Uint8Array): string {
  return btoa(String.fromCharCode(...arr));
}
function fromb64(s: string): Uint8Array {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

export async function encryptPrivateKey(
  privateKey: string,
  password: string
): Promise<{ encryptedKey: string; salt: string; iv: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const enc = new TextEncoder();
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(privateKey));
  return {
    encryptedKey: b64(new Uint8Array(encrypted)),
    salt: b64(salt),
    iv: b64(iv),
  };
}

export async function decryptPrivateKey(
  encryptedKey: string,
  salt: string,
  iv: string,
  password: string
): Promise<string> {
  const key = await deriveKey(password, fromb64(salt));
  const ivBytes = fromb64(iv);
  const encBytes = fromb64(encryptedKey);
  const dec = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: ivBytes.buffer as ArrayBuffer },
    key,
    encBytes.buffer as ArrayBuffer
  );
  return new TextDecoder().decode(dec);
}

export function getAccounts(): StoredAccount[] {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveAccount(account: StoredAccount): void {
  const all = getAccounts().filter((a) => a.email !== account.email);
  all.push(account);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(all));
}

export function getAccount(email: string): StoredAccount | null {
  return getAccounts().find((a) => a.email === email) ?? null;
}

export function setSession(email: string, privateKey: string): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email, privateKey }));
}

export function getSession(): { email: string; privateKey: string } | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getTxHistory(address: string): TxRecord[] {
  try {
    return JSON.parse(localStorage.getItem(`q5_tx_${address.toLowerCase()}`) || "[]");
  } catch {
    return [];
  }
}

export function addTxRecord(address: string, tx: TxRecord): void {
  const history = getTxHistory(address);
  history.unshift(tx);
  localStorage.setItem(`q5_tx_${address.toLowerCase()}`, JSON.stringify(history.slice(0, 200)));
}

export function updateTxStatus(address: string, hash: string, status: TxRecord["status"]): void {
  const history = getTxHistory(address);
  const idx = history.findIndex((t) => t.hash === hash);
  if (idx !== -1) {
    history[idx].status = status;
    localStorage.setItem(`q5_tx_${address.toLowerCase()}`, JSON.stringify(history));
  }
}
