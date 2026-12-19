/**
 * Server-to-server BFF HMAC-SHA256 request signing & crypto utilities.
 * Uses standard Web Crypto API so it works in both Next.js Edge middleware and Node.js runtime.
 */

const textEncoder = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toBase64(bytes);
}

export function generateCsrfToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export function generateRequestNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export function constantTimeEqual(a: string, b: string): boolean {
  const aBytes = textEncoder.encode(a);
  const bBytes = textEncoder.encode(b);
  const len = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < len; i += 1) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

export async function sha256Hex(payload: string | Uint8Array): Promise<string> {
  const data = typeof payload === 'string' ? textEncoder.encode(payload) : payload;
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return toHex(new Uint8Array(digest));
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const keyBytes = textEncoder.encode(secret);
  const msgBytes = textEncoder.encode(message);
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, msgBytes);
  return toHex(new Uint8Array(signature));
}

export interface BffSignatureHeaders {
  'X-Hiqeo-Timestamp': string;
  'X-Hiqeo-Nonce': string;
  'X-Hiqeo-Signature': string;
}

export async function signBffRequest(input: {
  method: string;
  pathWithQuery: string;
  body?: string;
  secret: string;
  timestampSec?: number;
  nonce?: string;
}): Promise<BffSignatureHeaders> {
  const method = input.method.trim().toUpperCase();
  const path = input.pathWithQuery.startsWith('/') ? input.pathWithQuery : `/${input.pathWithQuery}`;
  const timestamp = String(input.timestampSec ?? Math.floor(Date.now() / 1000));
  const nonce = input.nonce ?? generateRequestNonce();
  const bodyHash = await sha256Hex(input.body ?? '');
  const canonical = `${method}\n${path}\n${timestamp}\n${nonce}\n${bodyHash}`;
  const signature = await hmacSha256Hex(input.secret, canonical);

  return {
    'X-Hiqeo-Timestamp': timestamp,
    'X-Hiqeo-Nonce': nonce,
    'X-Hiqeo-Signature': signature,
  };
}
