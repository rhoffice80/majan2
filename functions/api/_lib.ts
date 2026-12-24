export interface KVNamespace {
  get(key: string, type?: 'text'): Promise<string | null>;
  get<T>(key: string, type: 'json'): Promise<T | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface Env {
  MENU_KV?: KVNamespace;
  ADMIN_PASSCODE?: string;
  SESSION_SECRET?: string;
}

export interface PagesContext {
  request: Request;
  env: Env;
}

export const KV_KEYS = {
  CONFIG: 'menu_config',
  ADMIN_AUTH: 'admin_auth',
  SESSION_SECRET: 'session_secret',
} as const;

interface StoredAdminAuth {
  salt: string;
  hash: string;
  iterations: number;
  createdAt: string;
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

export async function hashPassword(password: string, existingSalt?: string): Promise<StoredAdminAuth> {
  const iterations = 100000;
  const saltBytes = existingSalt
    ? base64UrlToBytes(existingSalt)
    : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return {
    salt: bytesToBase64Url(saltBytes),
    hash: bytesToBase64Url(new Uint8Array(derivedBits)),
    iterations,
    createdAt: new Date().toISOString(),
  };
}

export async function verifyPassword(password: string, stored: StoredAdminAuth): Promise<boolean> {
  const candidate = await hashPassword(password, stored.salt);
  return timingSafeEqual(candidate.hash, stored.hash);
}

async function getSigningSecret(env: Env): Promise<string> {
  if (env.SESSION_SECRET && env.SESSION_SECRET.trim().length >= 16) {
    return env.SESSION_SECRET.trim();
  }
  if (!env.MENU_KV) {
    throw new Error('MENU_KV binding is missing');
  }
  const existing = await env.MENU_KV.get(KV_KEYS.SESSION_SECRET);
  if (existing && existing.length >= 32) {
    return existing;
  }
  const generated = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  await env.MENU_KV.put(KV_KEYS.SESSION_SECRET, generated);
  return generated;
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    {name: 'HMAC', hash: 'SHA-256'},
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return bytesToBase64Url(new Uint8Array(sig));
}

export async function createAdminToken(env: Env): Promise<string> {
  const secret = await getSigningSecret(env);
  const now = Math.floor(Date.now() / 1000);
  const payload = JSON.stringify({role: 'admin', iat: now, exp: now + 60 * 60 * 12});
  const encoded = bytesToBase64Url(new TextEncoder().encode(payload));
  const sig = await hmacSign(encoded, secret);
  return `${encoded}.${sig}`;
}

export async function verifyAdminRequest(request: Request, env: Env): Promise<boolean> {
  const header = request.headers.get('Authorization') || '';
  if (!header.startsWith('Bearer ')) return false;
  const token = header.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const encoded = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encoded || !providedSig) return false;
  try {
    const secret = await getSigningSecret(env);
    const expectedSig = await hmacSign(encoded, secret);
    if (!timingSafeEqual(providedSig, expectedSig)) return false;
    const payload = JSON.parse(new TextDecoder().decode(base64UrlToBytes(encoded))) as {
      role?: string;
      exp?: number;
    };
    if (payload.role !== 'admin') return false;
    const now = Math.floor(Date.now() / 1000);
    return typeof payload.exp === 'number' && payload.exp > now;
  } catch {
    return false;
  }
}

export async function getAdminAuthState(env: Env): Promise<{
  kvBound: boolean;
  managedByEnv: boolean;
  adminConfigured: boolean;
  storedAuth: StoredAdminAuth | null;
}> {
  const kvBound = Boolean(env.MENU_KV);
  const managedByEnv = Boolean(env.ADMIN_PASSCODE && env.ADMIN_PASSCODE.trim().length > 0);
  let storedAuth: StoredAdminAuth | null = null;
  if (env.MENU_KV) {
    storedAuth = await env.MENU_KV.get<StoredAdminAuth>(KV_KEYS.ADMIN_AUTH, 'json');
  }
  return {
    kvBound,
    managedByEnv,
    adminConfigured: managedByEnv || Boolean(storedAuth?.hash),
    storedAuth,
  };
}

function isSafeString(value: unknown, maxLen: number): value is string {
  return typeof value === 'string' && value.length <= maxLen;
}

function isSafeHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value);
}

function isSafeImageUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed === '') return true;
  if (trimmed.startsWith('/src/') || trimmed.startsWith('/assets/') || trimmed.startsWith('/images/')) {
    return trimmed.length <= 500;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length <= 650_000;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeHttpUrlOrEmpty(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed === '') return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateMenuConfig(input: unknown): {ok: true; value: Record<string, unknown>} | {ok: false; error: string} {
  if (!input || typeof input !== 'object') {
    return {ok: false, error: 'Invalid JSON payload.'};
  }
  const data = input as Record<string, unknown>;
  const r = data.restaurant as Record<string, unknown> | undefined;
  const t = data.theme as Record<string, unknown> | undefined;
  const categories = data.categories;
  const products = data.products;
  const tables = data.tables;

  if (!r || typeof r !== 'object') return {ok: false, error: 'Missing restaurant details.'};
  if (
    !isSafeString(r.nameEn, 120) ||
    !isSafeString(r.nameAr, 120) ||
    !isSafeString(r.taglineEn, 200) ||
    !isSafeString(r.taglineAr, 200) ||
    !isSafeString(r.descriptionEn, 600) ||
    !isSafeString(r.descriptionAr, 600) ||
    !isSafeString(r.addressEn, 240) ||
    !isSafeString(r.addressAr, 240) ||
    !isSafeString(r.hoursEn, 160) ||
    !isSafeString(r.hoursAr, 160) ||
    !isSafeString(r.whatsappNumber, 32) ||
    !isSafeImageUrl(r.heroImage) ||
    !isSafeImageUrl(r.logoUrl) ||
    !isSafeHttpUrlOrEmpty(r.publicBaseUrl)
  ) {
    return {ok: false, error: 'Invalid restaurant information or unsafe URL.'};
  }

  const digits = r.whatsappNumber.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return {ok: false, error: 'WhatsApp number must include country code (7–15 digits).'};
  }

  if (!t || typeof t !== 'object') return {ok: false, error: 'Missing theme configuration.'};
  if (
    (t.mode !== 'light' && t.mode !== 'dark') ||
    !isSafeString(t.presetId, 60) ||
    !isSafeHex(t.primary) ||
    !isSafeHex(t.primaryText) ||
    !isSafeHex(t.accent) ||
    !isSafeHex(t.background) ||
    !isSafeHex(t.surface) ||
    !isSafeHex(t.text) ||
    !isSafeHex(t.muted) ||
    !isSafeHex(t.border)
  ) {
    return {ok: false, error: 'Invalid theme colors.'};
  }

  if (!Array.isArray(categories) || categories.length > 60) {
    return {ok: false, error: 'Invalid categories list.'};
  }
  const categoryIds = new Set<string>();
  for (const c of categories) {
    if (
      !c ||
      typeof c !== 'object' ||
      !isSafeString((c as Record<string, unknown>).id, 80) ||
      !isSafeString((c as Record<string, unknown>).nameEn, 100) ||
      !isSafeString((c as Record<string, unknown>).nameAr, 100) ||
      typeof (c as Record<string, unknown>).sortOrder !== 'number'
    ) {
      return {ok: false, error: 'Invalid category entry.'};
    }
    categoryIds.add((c as {id: string}).id);
  }

  if (!Array.isArray(products) || products.length > 300) {
    return {ok: false, error: 'Invalid products list.'};
  }
  for (const p of products) {
    const item = p as Record<string, unknown>;
    if (
      !item ||
      typeof item !== 'object' ||
      !isSafeString(item.id, 80) ||
      !isSafeString(item.categoryId, 80) ||
      !categoryIds.has(item.categoryId) ||
      !isSafeString(item.nameEn, 140) ||
      !isSafeString(item.nameAr, 140) ||
      !isSafeString(item.descriptionEn, 600) ||
      !isSafeString(item.descriptionAr, 600) ||
      typeof item.priceOmr !== 'number' ||
      !Number.isFinite(item.priceOmr) ||
      item.priceOmr < 0 ||
      item.priceOmr > 9999 ||
      !isSafeImageUrl(item.image) ||
      typeof item.available !== 'boolean' ||
      typeof item.featured !== 'boolean' ||
      typeof item.sortOrder !== 'number'
    ) {
      return {ok: false, error: 'Invalid product entry or unsafe image URL.'};
    }
  }

  if (!Array.isArray(tables) || tables.length > 300) {
    return {ok: false, error: 'Invalid tables list.'};
  }
  const seenNumbers = new Set<number>();
  for (const tbl of tables) {
    const item = tbl as Record<string, unknown>;
    if (
      !item ||
      typeof item !== 'object' ||
      !isSafeString(item.id, 80) ||
      typeof item.number !== 'number' ||
      !Number.isInteger(item.number) ||
      item.number < 1 ||
      item.number > 9999 ||
      !isSafeString(item.labelEn, 80) ||
      !isSafeString(item.labelAr, 80) ||
      typeof item.seats !== 'number' ||
      !Number.isInteger(item.seats) ||
      item.seats < 1 ||
      item.seats > 60
    ) {
      return {ok: false, error: 'Invalid table entry.'};
    }
    if (seenNumbers.has(item.number)) {
      return {ok: false, error: `Duplicate table number: ${item.number}.`};
    }
    seenNumbers.add(item.number);
  }

  return {
    ok: true,
    value: {
      restaurant: {
        nameEn: r.nameEn.trim(),
        nameAr: r.nameAr.trim(),
        taglineEn: r.taglineEn.trim(),
        taglineAr: r.taglineAr.trim(),
        descriptionEn: r.descriptionEn.trim(),
        descriptionAr: r.descriptionAr.trim(),
        addressEn: r.addressEn.trim(),
        addressAr: r.addressAr.trim(),
        hoursEn: r.hoursEn.trim(),
        hoursAr: r.hoursAr.trim(),
        whatsappNumber: r.whatsappNumber.trim(),
        currencyCode: 'OMR',
        defaultLanguage: r.defaultLanguage === 'en' ? 'en' : 'ar',
        heroImage: r.heroImage.trim(),
        logoUrl: r.logoUrl.trim(),
        publicBaseUrl: r.publicBaseUrl.trim(),
      },
      theme: {
        presetId: t.presetId,
        mode: t.mode,
        primary: t.primary,
        primaryText: t.primaryText,
        accent: t.accent,
        background: t.background,
        surface: t.surface,
        text: t.text,
        muted: t.muted,
        border: t.border,
      },
      categories,
      products,
      tables,
      updatedAt: new Date().toISOString(),
    },
  };
}
