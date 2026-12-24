import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import {useMemo, useState, type FormEvent} from 'react';
import {createId, getTableMenuUrl} from '../lib/format';
import type {Language, MenuConfig, RestaurantTable} from '../types';
import {QrCodeCanvas, downloadQrPng, downloadQrSvg} from './QrCodeCanvas';

interface AdminTableManagerProps {
  config: MenuConfig;
  lang: Language;
  onChange: (next: MenuConfig) => void;
}

export function AdminTableManager({config, lang, onChange}: AdminTableManagerProps) {
  const isAr = lang === 'ar';

  const [newNumber, setNewNumber] = useState<string>(() => {
    const max = config.tables.reduce((m, t) => Math.max(m, t.number), 0);
    return String(max + 1);
  });
  const [newLabelEn, setNewLabelEn] = useState('Main Dining');
  const [newLabelAr, setNewLabelAr] = useState('الصالة الرئيسية');
  const [newSeats, setNewSeats] = useState('4');
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [printTargetId, setPrintTargetId] = useState<string | null>(null);

  const [batchFrom, setBatchFrom] = useState('9');
  const [batchTo, setBatchTo] = useState('12');

  const sortedTables = useMemo(
    () => [...config.tables].sort((a, b) => a.number - b.number),
    [config.tables]
  );

  const baseUrl = config.restaurant.publicBaseUrl;
  const restaurantName = isAr ? config.restaurant.nameAr : config.restaurant.nameEn;

  const handleAddTable = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const num = Number.parseInt(newNumber, 10);
    const seats = Number.parseInt(newSeats, 10);
    if (!Number.isInteger(num) || num < 1 || num > 9999) {
      setError(isAr ? 'أدخل رقم طاولة صحيح (1–9999).' : 'Enter a valid table number (1–9999).');
      return;
    }
    if (config.tables.some((t) => t.number === num)) {
      setError(
        isAr
          ? `الطاولة رقم ${num} موجودة بالفعل.`
          : `Table number ${num} already exists.`
      );
      return;
    }
    if (!Number.isInteger(seats) || seats < 1 || seats > 60) {
      setError(isAr ? 'عدد المقاعد يجب أن يكون بين 1 و 60.' : 'Seats must be between 1 and 60.');
      return;
    }

    const nextTable: RestaurantTable = {
      id: createId('tbl'),
      number: num,
      labelEn: newLabelEn.trim() || 'Dining',
      labelAr: newLabelAr.trim() || 'صالة',
      seats,
    };

    const nextTables = [...config.tables, nextTable].sort((a, b) => a.number - b.number);
    onChange({...config, tables: nextTables});
    setNewNumber(String(num + 1));
  };

  const handleBatchAdd = () => {
    setError('');
    const start = Number.parseInt(batchFrom, 10);
    const end = Number.parseInt(batchTo, 10);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < start || end - start > 50) {
      setError(
        isAr
          ? 'أدخل نطاقاً صحيحاً (بحد أقصى 50 طاولة).'
          : 'Enter a valid range (maximum 50 tables at once).'
      );
      return;
    }
    const existing = new Set(config.tables.map((t) => t.number));
    const added: RestaurantTable[] = [];
    for (let n = start; n <= end; n++) {
      if (!existing.has(n)) {
        added.push({
          id: createId('tbl'),
          number: n,
          labelEn: newLabelEn.trim() || 'Main Dining',
          labelAr: newLabelAr.trim() || 'الصالة الرئيسية',
          seats: Number.parseInt(newSeats, 10) || 4,
        });
      }
    }
    if (added.length === 0) {
      setError(isAr ? 'جميع أرقام الطاولات في هذا النطاق موجودة.' : 'All table numbers in that range already exist.');
      return;
    }
    const nextTables = [...config.tables, ...added].sort((a, b) => a.number - b.number);
    onChange({...config, tables: nextTables});
    setBatchFrom(String(end + 1));
    setBatchTo(String(end + 4));
    setNewNumber(String(end + 1));
  };

  const handleDeleteTable = (id: string) => {
    onChange({
      ...config,
      tables: config.tables.filter((t) => t.id !== id),
    });
  };

  const handleCopyUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const handlePrint = (tableId: string | null) => {
    setPrintTargetId(tableId);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => setPrintTargetId(null), 200);
    }, 120);
  };

  const tablesToRenderForPrint = printTargetId
    ? sortedTables.filter((t) => t.id === printTargetId)
    : sortedTables;

  return (
    <div className="space-y-8">
      {/* Header & Print all */}
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {isAr ? 'إدارة الطاولات ورموز QR' : 'Tables & QR Codes'}
          </h2>
          <p className="text-sm text-[var(--theme-muted)] mt-1">
            {isAr
              ? 'لكل طاولة رابط قائمة فريد ورمز QR جاهز للطباعة يحدد رقم الطاولة تلقائياً.'
              : 'Every table receives a unique QR code pointing to your public menu URL with its table number.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handlePrint(null)}
          disabled={sortedTables.length === 0}
          className="min-h-[42px] px-4 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-92 transition-opacity disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>{isAr ? 'طباعة جميع الرموز' : 'Print All QR Codes'}</span>
        </button>
      </div>

      {/* Public Base URL Setting */}
      <div className="no-print rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 space-y-2">
        <label htmlFor="qr-base-url" className="block text-xs font-semibold">
          {isAr ? 'الرابط العام للقائمة (اختياري للرموز المطبوعة)' : 'Public Menu Base URL (optional override for QR printing)'}
        </label>
        <input
          id="qr-base-url"
          type="url"
          dir="ltr"
          value={config.restaurant.publicBaseUrl}
          onChange={(e) =>
            onChange({
              ...config,
              restaurant: {...config.restaurant, publicBaseUrl: e.target.value},
            })
          }
          placeholder={typeof window !== 'undefined' ? window.location.origin : 'https://your-menu.pages.dev'}
          className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
        />
        <p className="text-xs text-[var(--theme-muted)]">
          {isAr
            ? 'اتركه فارغاً لاستخدام نطاق الموقع الحالي تلقائياً. مثال بعد النشر: https://your-restaurant.pages.dev'
            : 'Leave empty to use the current site origin. After deploying to Cloudflare Pages, set your custom domain here.'}
        </p>
      </div>

      {/* Add single / batch forms */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleAddTable}
          className="lg:col-span-8 rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold">
            {isAr ? 'إضافة طاولة جديدة' : 'Add a Table'}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label htmlFor="tbl-num" className="block text-xs text-[var(--theme-muted)]">
                {isAr ? 'رقم الطاولة' : 'Number'}
              </label>
              <input
                id="tbl-num"
                type="number"
                min={1}
                max={9999}
                required
                value={newNumber}
                onChange={(e) => setNewNumber(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="tbl-seats" className="block text-xs text-[var(--theme-muted)]">
                {isAr ? 'المقاعد' : 'Seats'}
              </label>
              <input
                id="tbl-seats"
                type="number"
                min={1}
                max={60}
                required
                value={newSeats}
                onChange={(e) => setNewSeats(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="tbl-label-en" className="block text-xs text-[var(--theme-muted)]">
                {isAr ? 'القسم (EN)' : 'Zone (EN)'}
              </label>
              <input
                id="tbl-label-en"
                type="text"
                dir="ltr"
                value={newLabelEn}
                onChange={(e) => setNewLabelEn(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="tbl-label-ar" className="block text-xs text-[var(--theme-muted)]">
                {isAr ? 'القسم (عربي)' : 'Zone (AR)'}
              </label>
              <input
                id="tbl-label-ar"
                type="text"
                dir="rtl"
                value={newLabelAr}
                onChange={(e) => setNewLabelAr(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
              />
            </div>
          </div>
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'إضافة طاولة' : 'Add Table'}</span>
          </button>
        </form>

        <div className="lg:col-span-4 rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 space-y-4">
          <h3 className="text-sm font-semibold">
            {isAr ? 'إنشاء مجموعة طاولات' : 'Quick Range Add'}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="batch-from" className="block text-xs text-[var(--theme-muted)]">
                {isAr ? 'من رقم' : 'From'}
              </label>
              <input
                id="batch-from"
                type="number"
                min={1}
                value={batchFrom}
                onChange={(e) => setBatchFrom(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="batch-to" className="block text-xs text-[var(--theme-muted)]">
                {isAr ? 'إلى رقم' : 'To'}
              </label>
              <input
                id="batch-to"
                type="number"
                min={1}
                value={batchTo}
                onChange={(e) => setBatchTo(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm tabular-nums"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleBatchAdd}
            className="w-full min-h-[40px] px-4 rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] text-xs font-semibold hover:border-[var(--theme-primary)] transition-colors cursor-pointer"
          >
            {isAr ? 'إضافة النطاق' : 'Add Table Range'}
          </button>
        </div>
      </div>

      {/* Screen Grid */}
      {sortedTables.length === 0 ? (
        <div className="no-print py-14 text-center rounded-2xl border border-dashed border-[var(--theme-border)]">
          <p className="text-sm text-[var(--theme-muted)]">
            {isAr ? 'لا توجد طاولات مضافة بعد.' : 'No tables added yet.'}
          </p>
        </div>
      ) : (
        <div className="no-print grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {sortedTables.map((table) => {
            const url = getTableMenuUrl(table.number, baseUrl);
            const zone = isAr ? table.labelAr : table.labelEn;
            return (
              <div
                key={table.id}
                className="rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold tabular-nums">
                      {isAr ? `طاولة ${table.number}` : `Table ${table.number}`}
                    </h3>
                    <p className="text-xs text-[var(--theme-muted)] mt-0.5 tabular-nums">
                      {zone} · {table.seats} {isAr ? 'مقاعد' : 'seats'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTable(table.id)}
                    aria-label={isAr ? `حذف طاولة ${table.number}` : `Delete table ${table.number}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--theme-muted)] hover:text-red-600 hover:bg-[var(--theme-bg)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-center py-4 bg-white rounded-xl border border-[#e5e4de]">
                  <QrCodeCanvas value={url} size={148} darkColor="#141413" lightColor="#ffffff" />
                </div>

                <p className="text-[11px] font-mono text-[var(--theme-muted)] truncate" dir="ltr" title={url}>
                  {url}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(table.id, url)}
                    className="min-h-[38px] px-3 rounded-lg border border-[var(--theme-border)] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[var(--theme-bg)] cursor-pointer"
                  >
                    {copiedId === table.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === table.id ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ الرابط' : 'Copy Link'}</span>
                  </button>

                  <a
                    href={`/menu?table=${table.number}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3 rounded-lg border border-[var(--theme-border)] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[var(--theme-bg)]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{isAr ? 'فتح القائمة' : 'Open Menu'}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => downloadQrPng(url, `table-${table.number}-qr.png`)}
                    className="min-h-[38px] px-3 rounded-lg border border-[var(--theme-border)] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[var(--theme-bg)] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadQrSvg(url, `table-${table.number}-qr.svg`)}
                    className="min-h-[38px] px-3 rounded-lg border border-[var(--theme-border)] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[var(--theme-bg)] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>SVG</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handlePrint(table.id)}
                  className="w-full min-h-[38px] rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-92 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? 'طباعة بطاقة الطاولة' : 'Print Table Card'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Print-only Table Tent Sheet */}
      <div className="hidden print-only">
        <div className="print-qr-grid">
          {tablesToRenderForPrint.map((table) => {
            const url = getTableMenuUrl(table.number, baseUrl);
            return (
              <div
                key={`print-${table.id}`}
                className="print-qr-card rounded-2xl p-8 flex flex-col items-center text-center gap-4"
              >
                <p className="text-xl font-bold tracking-tight">{restaurantName}</p>
                <p className="text-xs text-neutral-500">
                  {config.restaurant.taglineAr} · {config.restaurant.taglineEn}
                </p>
                <div className="p-3 bg-white border border-neutral-200 rounded-xl">
                  <QrCodeCanvas value={url} size={180} darkColor="#141413" lightColor="#ffffff" />
                </div>
                <div className="space-y-1">
                  <p className="text-2xl font-bold tabular-nums">
                    طاولة {table.number} · Table {table.number}
                  </p>
                  <p className="text-xs text-neutral-600">
                    امسح الرمز لتصفح القائمة والطلب عبر واتساب
                  </p>
                  <p className="text-xs text-neutral-600">
                    Scan to view menu &amp; order on WhatsApp
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
