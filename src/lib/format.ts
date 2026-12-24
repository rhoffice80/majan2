import type {CartItem, Language, MenuConfig, Product} from '../types';

export function formatOmr(amount: number, lang: Language): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const formatted = safe.toFixed(3);
  return lang === 'ar' ? `${formatted} ر.ع.` : `${formatted} OMR`;
}

export function normalizeWhatsappNumber(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function isSafeDisplayUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/') || trimmed.startsWith('/assets/') || trimmed.startsWith('/images/')) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getTableMenuUrl(tableNumber: number, customBaseUrl?: string): string {
  let base = '';
  if (customBaseUrl && customBaseUrl.trim()) {
    try {
      const parsed = new URL(customBaseUrl.trim());
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        base = parsed.origin + parsed.pathname.replace(/\/+$/, '');
      }
    } catch {
      base = '';
    }
  }
  if (!base && typeof window !== 'undefined') {
    base = window.location.origin;
  }
  const cleanBase = base.replace(/\/menu\/?$/, '').replace(/\/+$/, '');
  return `${cleanBase}/menu?table=${encodeURIComponent(String(tableNumber))}`;
}

export function parseTableFromUrl(): number | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('table') ?? params.get('t');
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 9999) return null;
  return parsed;
}

export function buildWhatsappOrderMessage(params: {
  config: MenuConfig;
  cart: CartItem[];
  productsById: Map<string, Product>;
  tableNumber: number | null;
  lang: Language;
  notes?: string;
}): {message: string; url: string; totalOmr: number} {
  const {config, cart, productsById, tableNumber, lang, notes} = params;
  const restaurantName = lang === 'ar' ? config.restaurant.nameAr : config.restaurant.nameEn;

  const lines: string[] = [];
  if (lang === 'ar') {
    lines.push(`طلب جديد — ${restaurantName}`);
    lines.push(tableNumber ? `رقم الطاولة: ${tableNumber}` : 'رقم الطاولة: غير محدد');
    lines.push('————————————');
  } else {
    lines.push(`New Order — ${restaurantName}`);
    lines.push(tableNumber ? `Table Number: ${tableNumber}` : 'Table Number: Not specified');
    lines.push('————————————');
  }

  let totalOmr = 0;
  for (const item of cart) {
    const product = productsById.get(item.productId);
    if (!product || item.quantity <= 0) continue;
    const lineTotal = product.priceOmr * item.quantity;
    totalOmr += lineTotal;
    const name = lang === 'ar' ? product.nameAr : product.nameEn;
    lines.push(`${item.quantity}x ${name} — ${formatOmr(lineTotal, lang)}`);
  }

  lines.push('————————————');
  lines.push(
    lang === 'ar'
      ? `الإجمالي: ${formatOmr(totalOmr, lang)}`
      : `Total: ${formatOmr(totalOmr, lang)}`
  );

  const trimmedNotes = notes?.trim();
  if (trimmedNotes) {
    lines.push(lang === 'ar' ? `ملاحظات: ${trimmedNotes}` : `Notes: ${trimmedNotes}`);
  }

  const message = lines.join('\n');
  const phone = normalizeWhatsappNumber(config.restaurant.whatsappNumber);
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  return {message, url, totalOmr};
}

export function createId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}
