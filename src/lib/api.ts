import {DEFAULT_MENU_CONFIG} from '../data/defaultConfig';
import type {AdminStatus, MenuConfig} from '../types';

const PREVIEW_CONFIG_KEY = 'majan_qr_menu_config_v1';
const PREVIEW_ADMIN_KEY = 'majan_qr_menu_admin_hash_v1';

interface StoredPreviewHash {
  salt: string;
  hash: string;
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

async function hashLocalPassword(password: string, existingSalt?: string): Promise<StoredPreviewHash> {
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
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return {
    salt: bytesToBase64Url(saltBytes),
    hash: bytesToBase64Url(new Uint8Array(derived)),
  };
}

function safeTimingEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function readPreviewConfig(): MenuConfig {
  try {
    const raw = localStorage.getItem(PREVIEW_CONFIG_KEY);
    if (!raw) return DEFAULT_MENU_CONFIG;
    const parsed = JSON.parse(raw) as MenuConfig;
    if (!parsed?.restaurant || !parsed?.theme || !Array.isArray(parsed?.categories)) {
      return DEFAULT_MENU_CONFIG;
    }
    return parsed;
  } catch {
    return DEFAULT_MENU_CONFIG;
  }
}

function writePreviewConfig(config: MenuConfig): MenuConfig {
  const stamped: MenuConfig = {...config, updatedAt: new Date().toISOString()};
  localStorage.setItem(PREVIEW_CONFIG_KEY, JSON.stringify(stamped));
  return stamped;
}

function readPreviewAdminHash(): StoredPreviewHash | null {
  try {
    const raw = localStorage.getItem(PREVIEW_ADMIN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredPreviewHash;
    return parsed?.salt && parsed?.hash ? parsed : null;
  } catch {
    return null;
  }
}

async function tryFetchJson<T>(url: string, init?: RequestInit): Promise<{available: boolean; status: number; data: T | null}> {
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {available: false, status: res.status, data: null};
    }
    const data = (await res.json()) as T;
    return {available: true, status: res.status, data};
  } catch {
    return {available: false, status: 0, data: null};
  }
}

export async function loadMenuConfig(): Promise<{config: MenuConfig; mode: 'cloudflare-kv' | 'local-preview'; kvBound: boolean}> {
  const res = await tryFetchJson<{config: MenuConfig | null; kvBound: boolean}>('/api/config');
  if (res.available && res.data) {
    return {
      config: res.data.config ?? DEFAULT_MENU_CONFIG,
      mode: 'cloudflare-kv',
      kvBound: res.data.kvBound,
    };
  }
  return {
    config: readPreviewConfig(),
    mode: 'local-preview',
    kvBound: false,
  };
}

export async function fetchAdminStatus(): Promise<AdminStatus> {
  const res = await tryFetchJson<AdminStatus>('/api/admin/status');
  if (res.available && res.data) {
    return res.data;
  }
  return {
    mode: 'local-preview',
    kvBound: false,
    adminConfigured: Boolean(readPreviewAdminHash()),
    managedByEnv: false,
  };
}

export async function setupAdminPassword(
  password: string,
  mode: 'cloudflare-kv' | 'local-preview'
): Promise<{ok: true; token: string} | {ok: false; error: string}> {
  if (password.trim().length < 8) {
    return {ok: false, error: 'Password must be at least 8 characters.'};
  }
  if (mode === 'cloudflare-kv') {
    const res = await tryFetchJson<{token?: string; error?: string}>('/api/admin/setup', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({password: password.trim()}),
    });
    if (res.available && res.status >= 200 && res.status < 300 && res.data?.token) {
      return {ok: true, token: res.data.token};
    }
    return {ok: false, error: res.data?.error || 'Could not configure admin password.'};
  }

  const hashed = await hashLocalPassword(password.trim());
  localStorage.setItem(PREVIEW_ADMIN_KEY, JSON.stringify(hashed));
  return {ok: true, token: 'local-preview-session'};
}

export async function loginAdmin(
  password: string,
  mode: 'cloudflare-kv' | 'local-preview'
): Promise<{ok: true; token: string} | {ok: false; error: string}> {
  if (!password.trim()) {
    return {ok: false, error: 'Please enter the admin password.'};
  }
  if (mode === 'cloudflare-kv') {
    const res = await tryFetchJson<{token?: string; error?: string}>('/api/admin/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({password: password.trim()}),
    });
    if (res.available && res.status >= 200 && res.status < 300 && res.data?.token) {
      return {ok: true, token: res.data.token};
    }
    return {ok: false, error: res.data?.error || 'Incorrect password.'};
  }

  const stored = readPreviewAdminHash();
  if (!stored) {
    return {ok: false, error: 'Please set up an admin password first.'};
  }
  const candidate = await hashLocalPassword(password.trim(), stored.salt);
  if (!safeTimingEqual(candidate.hash, stored.hash)) {
    return {ok: false, error: 'Incorrect password.'};
  }
  return {ok: true, token: 'local-preview-session'};
}

export async function saveMenuConfig(
  config: MenuConfig,
  token: string,
  mode: 'cloudflare-kv' | 'local-preview'
): Promise<{ok: true; config: MenuConfig} | {ok: false; error: string; unauthorized?: boolean}> {
  if (mode === 'cloudflare-kv') {
    const res = await tryFetchJson<{config?: MenuConfig; error?: string}>('/api/admin/config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(config),
    });
    if (res.available && res.status >= 200 && res.status < 300 && res.data?.config) {
      return {ok: true, config: res.data.config};
    }
    return {
      ok: false,
      error: res.data?.error || 'Failed to save configuration to Cloudflare KV.',
      unauthorized: res.status === 401,
    };
  }

  const saved = writePreviewConfig(config);
  return {ok: true, config: saved};
}

export function resetPreviewConfig(): MenuConfig {
  localStorage.removeItem(PREVIEW_CONFIG_KEY);
  return DEFAULT_MENU_CONFIG;
}
