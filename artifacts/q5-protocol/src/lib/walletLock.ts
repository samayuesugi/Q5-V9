// ── PIN hashing ─────────────────────────────────────────────────────────

export async function hashPin(pin: string): Promise<string> {
  const enc = new TextEncoder().encode(pin);
  const hashBuf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyPin(pin: string, storedHash: string): Promise<boolean> {
  const h = await hashPin(pin);
  return h === storedHash;
}

// ── Session storage keys ─────────────────────────────────────────────────

const PIN_HASH_KEY = "q5_pin_hash";
const BIOMETRIC_CRED_KEY = "q5_biometric_cred_id";
const LOCK_TIMEOUT_KEY = "q5_lock_timeout_ms";

export function savePinHash(hash: string) {
  sessionStorage.setItem(PIN_HASH_KEY, hash);
}
export function getPinHash(): string | null {
  return sessionStorage.getItem(PIN_HASH_KEY);
}
export function clearPinHash() {
  sessionStorage.removeItem(PIN_HASH_KEY);
}

export function saveBiometricCredId(id: string) {
  sessionStorage.setItem(BIOMETRIC_CRED_KEY, id);
}
export function getBiometricCredId(): string | null {
  return sessionStorage.getItem(BIOMETRIC_CRED_KEY);
}
export function clearBiometricCredId() {
  sessionStorage.removeItem(BIOMETRIC_CRED_KEY);
}

export function saveLockTimeout(ms: number) {
  localStorage.setItem(LOCK_TIMEOUT_KEY, String(ms));
}
export function getLockTimeout(): number {
  const v = localStorage.getItem(LOCK_TIMEOUT_KEY);
  return v ? parseInt(v, 10) : 5 * 60 * 1000; // default 5 min
}

// ── WebAuthn biometric registration ──────────────────────────────────────

function b64url(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

export function isBiometricAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    "credentials" in navigator &&
    typeof PublicKeyCredential !== "undefined"
  );
}

export async function registerBiometric(userId: string): Promise<string | null> {
  if (!isBiometricAvailable()) return null;
  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const uid = new TextEncoder().encode(userId);

    const credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: "Q5 Protocol", id: window.location.hostname },
        user: { id: uid, name: userId, displayName: userId },
        pubKeyCredParams: [
          { alg: -7,  type: "public-key" }, // ES256
          { alg: -257, type: "public-key" }, // RS256
        ],
        authenticatorSelection: {
          userVerification: "required",
          residentKey: "preferred",
        },
        timeout: 60_000,
        attestation: "none",
      },
    }) as PublicKeyCredential | null;

    if (!credential) return null;
    const credId = b64url(credential.rawId);
    return credId;
  } catch {
    return null;
  }
}

export async function verifyBiometric(credentialId: string): Promise<boolean> {
  if (!isBiometricAvailable()) return false;
  try {
    // Decode b64url → Uint8Array
    const b64 = credentialId.replace(/-/g, "+").replace(/_/g, "/");
    const rawId = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [{ id: rawId, type: "public-key" }],
        userVerification: "required",
        timeout: 60_000,
      },
    }) as PublicKeyCredential | null;

    return !!assertion;
  } catch {
    return false;
  }
}

// ── Lock timeout presets ─────────────────────────────────────────────────

export const LOCK_PRESETS = [
  { label: "1 minute",  ms: 60_000 },
  { label: "2 minutes", ms: 2 * 60_000 },
  { label: "5 minutes", ms: 5 * 60_000 },
  { label: "10 minutes", ms: 10 * 60_000 },
  { label: "30 minutes", ms: 30 * 60_000 },
  { label: "Never",     ms: 0 },
] as const;
