import {Check, Copy, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X} from 'lucide-react';
import {useMemo, useState} from 'react';
import {buildWhatsappOrderMessage, formatOmr, normalizeWhatsappNumber} from '../lib/format';
import type {CartItem, Language, MenuConfig, Product} from '../types';
import {SafeImage} from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  config: MenuConfig;
  lang: Language;
  cart: CartItem[];
  tableNumber: number | null;
  onTableNumberChange: (num: number | null) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  open,
  onClose,
  config,
  lang,
  cart,
  tableNumber,
  onTableNumberChange,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const isAr = lang === 'ar';

  const productsById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of config.products) {
      map.set(p.id, p);
    }
    return map;
  }, [config.products]);

  const activeItems = useMemo(
    () => cart.filter((item) => productsById.has(item.productId) && item.quantity > 0),
    [cart, productsById]
  );

  const {message, url, totalOmr} = useMemo(
    () =>
      buildWhatsappOrderMessage({
        config,
        cart: activeItems,
        productsById,
        tableNumber,
        lang,
        notes,
      }),
    [config, activeItems, productsById, tableNumber, lang, notes]
  );

  const hasValidWhatsapp = normalizeWhatsappNumber(config.restaurant.whatsappNumber).length >= 7;
  const sortedTables = useMemo(
    () => [...config.tables].sort((a, b) => a.number - b.number),
    [config.tables]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={isAr ? 'سلة الطلب' : 'Your Order'}>
      <button
        type="button"
        aria-label={isAr ? 'إغلاق السلة' : 'Close cart'}
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px] cursor-pointer"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[var(--theme-surface)] text-[var(--theme-text)] shadow-2xl border-s border-[var(--theme-border)]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--theme-border)]">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight truncate">
              {isAr ? 'طلبك' : 'Your Order'}
            </h2>
            <p className="text-xs text-[var(--theme-muted)] mt-0.5">
              {tableNumber
                ? isAr
                  ? `طاولة ${tableNumber} · بدون تسجيل دخول`
                  : `Table ${tableNumber} · Sent via WhatsApp`
                : isAr
                  ? 'اختر رقم الطاولة أدناه'
                  : 'Select your table below'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {activeItems.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="min-h-[40px] px-3 text-xs font-medium text-[var(--theme-muted)] hover:text-red-600 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isAr ? 'إفراغ' : 'Clear'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-[var(--theme-bg)] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {activeItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-[var(--theme-bg)] flex items-center justify-center text-[var(--theme-muted)] mb-3">
                <ShoppingBag className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <p className="text-sm font-medium">
                {isAr ? 'سلة الطلب فارغة' : 'Your order is empty'}
              </p>
              <p className="text-xs text-[var(--theme-muted)] mt-1 max-w-[240px]">
                {isAr
                  ? 'أضف أطباقك المفضلة من القائمة ثم أرسل الطلب عبر واتساب.'
                  : 'Add dishes from the menu to prepare your WhatsApp order.'}
              </p>
            </div>
          ) : (
            <>
              {/* Table selector */}
              <div className="space-y-1.5">
                <label htmlFor="checkout-table" className="block text-xs font-medium text-[var(--theme-muted)]">
                  {isAr ? 'رقم الطاولة' : 'Table Number'}
                </label>
                {sortedTables.length > 0 ? (
                  <select
                    id="checkout-table"
                    value={tableNumber ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      onTableNumberChange(val ? Number.parseInt(val, 10) : null);
                    }}
                    className="w-full min-h-[44px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
                  >
                    <option value="">
                      {isAr ? 'اختر رقم الطاولة...' : 'Choose table number...'}
                    </option>
                    {tableNumber && !sortedTables.some((t) => t.number === tableNumber) && (
                      <option value={tableNumber}>
                        {isAr ? `طاولة ${tableNumber}` : `Table ${tableNumber}`}
                      </option>
                    )}
                    {sortedTables.map((t) => (
                      <option key={t.id} value={t.number}>
                        {isAr
                          ? `طاولة ${t.number}${t.labelAr ? ` — ${t.labelAr}` : ''}`
                          : `Table ${t.number}${t.labelEn ? ` — ${t.labelEn}` : ''}`}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="checkout-table"
                    type="number"
                    min={1}
                    max={9999}
                    value={tableNumber ?? ''}
                    onChange={(e) => {
                      const n = Number.parseInt(e.target.value, 10);
                      onTableNumberChange(Number.isInteger(n) && n > 0 ? n : null);
                    }}
                    placeholder={isAr ? 'مثال: 4' : 'e.g. 4'}
                    className="w-full min-h-[44px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm tabular-nums"
                  />
                )}
              </div>

              {/* Cart items */}
              <ul className="divide-y divide-[var(--theme-border)] border-y border-[var(--theme-border)]">
                {activeItems.map((item) => {
                  const product = productsById.get(item.productId)!;
                  const name = isAr ? product.nameAr : product.nameEn;
                  const lineTotal = product.priceOmr * item.quantity;
                  return (
                    <li key={item.productId} className="flex items-start gap-3 py-3.5">
                      {product.image && (
                        <SafeImage
                          src={product.image}
                          alt={name}
                          className="w-14 h-14 rounded-lg shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-medium leading-snug">{name}</h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId)}
                            aria-label={isAr ? `حذف ${name}` : `Remove ${name}`}
                            className="p-1 text-[var(--theme-muted)] hover:text-red-600 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)]">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.productId, -1)}
                              aria-label={isAr ? 'إنقاص الكمية' : 'Decrease quantity'}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center hover:bg-[var(--theme-surface)] rounded-s-lg transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.productId, 1)}
                              aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center hover:bg-[var(--theme-surface)] rounded-e-lg transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold tabular-nums whitespace-nowrap">
                            {formatOmr(lineTotal, lang)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Notes */}
              <div className="space-y-1.5">
                <label htmlFor="order-notes" className="block text-xs font-medium text-[var(--theme-muted)]">
                  {isAr ? 'ملاحظات للمطبخ (اختياري)' : 'Kitchen notes (optional)'}
                </label>
                <textarea
                  id="order-notes"
                  rows={2}
                  maxLength={240}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isAr
                      ? 'مثال: بدون بصل، صوص جانبي...'
                      : 'e.g. No onions, extra sauce on the side...'
                  }
                  className="w-full rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
                />
              </div>

              {/* Message Preview toggle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setShowPreview((v) => !v)}
                    className="text-xs font-medium text-[var(--theme-primary)] hover:underline cursor-pointer"
                  >
                    {showPreview
                      ? isAr
                        ? 'إخفاء معاينة رسالة واتساب'
                        : 'Hide WhatsApp message preview'
                      : isAr
                        ? 'معاينة رسالة واتساب'
                        : 'Preview WhatsApp message'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--theme-muted)] hover:text-[var(--theme-text)] cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ النص' : 'Copy text'}</span>
                  </button>
                </div>
                {showPreview && (
                  <pre className="whitespace-pre-wrap break-words rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] p-3 text-xs leading-relaxed text-[var(--theme-text)] font-sans tabular-nums">
                    {message}
                  </pre>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer CTA */}
        {activeItems.length > 0 && (
          <div className="border-t border-[var(--theme-border)] bg-[var(--theme-surface)] px-5 py-4 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[var(--theme-muted)]">
                {isAr ? 'الإجمالي الكلي' : 'Order Total'}
              </span>
              <span className="text-xl font-bold tabular-nums tracking-tight">
                {formatOmr(totalOmr, lang)}
              </span>
            </div>
            {!hasValidWhatsapp ? (
              <p className="text-xs text-red-600 text-center">
                {isAr
                  ? 'لم يتم ضبط رقم واتساب المطعم بعد.'
                  : 'Restaurant WhatsApp number is not configured yet.'}
              </p>
            ) : (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] rounded-xl bg-[var(--theme-primary)] text-[var(--theme-primary-text)] font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-92 active:scale-[0.99] transition-all whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'إرسال الطلب عبر واتساب' : 'Send Order on WhatsApp'}</span>
              </a>
            )}
            <p className="text-[11px] text-center text-[var(--theme-muted)]">
              {isAr
                ? 'لا يوجد دفع إلكتروني · يتم الدفع في المطعم'
                : 'No online payment · Pay directly at the restaurant'}
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
