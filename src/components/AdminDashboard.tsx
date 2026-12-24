import {
  Check,
  ExternalLink,
  Globe,
  LogOut,
  Palette,
  QrCode,
  RotateCcw,
  Save,
  Store,
  UtensilsCrossed,
} from 'lucide-react';
import {useState} from 'react';
import {BUNDLED_IMAGES, THEME_PRESETS} from '../data/defaultConfig';
import {resetPreviewConfig, saveMenuConfig} from '../lib/api';
import {formatOmr} from '../lib/format';
import type {AdminStatus, Language, MenuConfig, ThemeConfig} from '../types';
import {AdminMenuEditor} from './AdminMenuEditor';
import {AdminTableManager} from './AdminTableManager';
import {SafeImage} from './SafeImage';

type AdminTab = 'restaurant' | 'menu' | 'tables' | 'theme';

interface AdminDashboardProps {
  config: MenuConfig;
  status: AdminStatus;
  token: string;
  lang: Language;
  onToggleLanguage: () => void;
  onConfigSaved: (next: MenuConfig) => void;
  onLiveThemeChange: (nextTheme: ThemeConfig) => void;
  onSignOut: () => void;
  onViewMenu: () => void;
}

export function AdminDashboard({
  config,
  status,
  token,
  lang,
  onToggleLanguage,
  onConfigSaved,
  onLiveThemeChange,
  onSignOut,
  onViewMenu,
}: AdminDashboardProps) {
  const isAr = lang === 'ar';

  const [tab, setTab] = useState<AdminTab>('restaurant');
  const [draft, setDraft] = useState<MenuConfig>(config);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<{type: 'success' | 'error'; text: string} | null>(null);

  const updateDraft = (next: MenuConfig) => {
    setDraft(next);
    setDirty(true);
    setNotice(null);
    if (next.theme !== draft.theme) {
      onLiveThemeChange(next.theme);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    const res = await saveMenuConfig(draft, token, status.mode);
    setSaving(false);
    if (res.ok) {
      setDraft(res.config);
      setDirty(false);
      onConfigSaved(res.config);
      setNotice({
        type: 'success',
        text:
          status.mode === 'cloudflare-kv'
            ? isAr
              ? 'تم الحفظ في Cloudflare KV بنجاح.'
              : 'Saved to Cloudflare KV.'
            : isAr
              ? 'تم حفظ التعديلات في المعاينة المحلية.'
              : 'Changes saved in local preview.',
      });
    } else {
      if (res.unauthorized) {
        onSignOut();
        return;
      }
      setNotice({type: 'error', text: res.error});
    }
  };

  const handleResetDemo = () => {
    if (status.mode !== 'local-preview') return;
    const restored = resetPreviewConfig();
    setDraft(restored);
    setDirty(false);
    onLiveThemeChange(restored.theme);
    onConfigSaved(restored);
    setNotice({
      type: 'success',
      text: isAr ? 'تمت استعادة البيانات الافتراضية.' : 'Default menu restored.',
    });
  };

  const navItems: {id: AdminTab; labelEn: string; labelAr: string; icon: typeof Store}[] = [
    {id: 'restaurant', labelEn: 'Restaurant Info', labelAr: 'معلومات المطعم', icon: Store},
    {id: 'menu', labelEn: 'Menu & Categories', labelAr: 'القائمة والفئات', icon: UtensilsCrossed},
    {id: 'tables', labelEn: 'Tables & QR Codes', labelAr: 'الطاولات ورموز QR', icon: QrCode},
    {id: 'theme', labelEn: 'Theme & Colors', labelAr: 'الألوان والمظهر', icon: Palette},
  ];

  const colorFields: {key: keyof Pick<ThemeConfig, 'primary' | 'primaryText' | 'accent' | 'background' | 'surface' | 'text' | 'muted' | 'border'>; labelEn: string; labelAr: string}[] = [
    {key: 'primary', labelEn: 'Primary Brand Color', labelAr: 'اللون الرئيسي'},
    {key: 'primaryText', labelEn: 'Button Text Color', labelAr: 'لون نص الأزرار'},
    {key: 'accent', labelEn: 'Accent Color', labelAr: 'اللون المساعد'},
    {key: 'background', labelEn: 'Page Background', labelAr: 'خلفية الصفحة'},
    {key: 'surface', labelEn: 'Card Surface', labelAr: 'خلفية البطاقات'},
    {key: 'text', labelEn: 'Main Text', labelAr: 'لون النص الرئيسي'},
    {key: 'muted', labelEn: 'Secondary Text', labelAr: 'لون النص الثانوي'},
    {key: 'border', labelEn: 'Divider Borders', labelAr: 'لون الحدود'},
  ];

  return (
    <div className="min-h-screen bg-[var(--theme-bg)] text-[var(--theme-text)] flex flex-col">
      {/* Top Admin Header */}
      <header className="no-print sticky top-0 z-30 h-14 bg-[var(--theme-surface)] border-b border-[var(--theme-border)]">
        <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-bold text-base tracking-tight truncate">
              {isAr ? draft.restaurant.nameAr : draft.restaurant.nameEn}
            </span>
            <span className="hidden sm:inline text-xs text-[var(--theme-muted)] whitespace-nowrap">
              · {isAr ? 'لوحة الإدارة' : 'Admin'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="min-h-[38px] px-3 rounded-lg border border-[var(--theme-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--theme-bg)] whitespace-nowrap cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--theme-muted)]" />
              <span>{isAr ? 'EN' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={onViewMenu}
              className="hidden sm:inline-flex min-h-[38px] px-3 rounded-lg border border-[var(--theme-border)] text-xs font-medium items-center gap-1.5 hover:bg-[var(--theme-bg)] whitespace-nowrap cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isAr ? 'عرض القائمة' : 'View Menu'}</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="min-h-[38px] px-4 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-92 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? isAr
                    ? 'جارٍ الحفظ...'
                    : 'Saving...'
                  : dirty
                    ? isAr
                      ? 'حفظ التغييرات'
                      : 'Save Changes'
                    : isAr
                      ? 'محفوظ'
                      : 'Saved'}
              </span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              aria-label={isAr ? 'تسجيل الخروج' : 'Sign out'}
              title={isAr ? 'تسجيل الخروج' : 'Sign out'}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[var(--theme-border)] text-[var(--theme-muted)] hover:text-red-600 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Sidebar */}
        <aside className="no-print lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-e border-[var(--theme-border)] bg-[var(--theme-surface)]">
          <nav className="flex lg:flex-col gap-1 p-3 overflow-x-auto scrollbar-none">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[42px] px-3.5 rounded-lg text-sm font-medium inline-flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-text)]'
                      : 'text-[var(--theme-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-bg)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{isAr ? item.labelAr : item.labelEn}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:block px-4 py-4 mt-4 border-t border-[var(--theme-border)] space-y-2 text-xs text-[var(--theme-muted)]">
            <div className="flex justify-between tabular-nums">
              <span>{isAr ? 'الأطباق' : 'Dishes'}</span>
              <span className="font-semibold text-[var(--theme-text)]">{draft.products.length}</span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span>{isAr ? 'الفئات' : 'Categories'}</span>
              <span className="font-semibold text-[var(--theme-text)]">{draft.categories.length}</span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span>{isAr ? 'الطاولات' : 'Tables'}</span>
              <span className="font-semibold text-[var(--theme-text)]">{draft.tables.length}</span>
            </div>
            <div className="pt-3 border-t border-[var(--theme-border)] leading-relaxed">
              {status.mode === 'cloudflare-kv'
                ? isAr
                  ? 'التخزين: Cloudflare KV'
                  : 'Storage: Cloudflare KV'
                : isAr
                  ? 'التخزين: معاينة المتصفح المحلية'
                  : 'Storage: Local preview'}
            </div>
            {status.mode === 'local-preview' && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 text-[var(--theme-muted)] hover:text-[var(--theme-text)] cursor-pointer pt-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'استعادة البيانات الافتراضية' : 'Reset defaults'}</span>
              </button>
            )}
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {notice && (
            <div
              role="status"
              className={`no-print rounded-xl border px-4 py-3 text-sm font-medium flex items-center gap-2 ${
                notice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200'
                  : 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/50 dark:border-red-800 dark:text-red-200'
              }`}
            >
              {notice.type === 'success' && <Check className="w-4 h-4 shrink-0" />}
              <span>{notice.text}</span>
            </div>
          )}

          {tab === 'restaurant' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  {isAr ? 'معلومات المطعم وواتساب' : 'Restaurant Information & WhatsApp'}
                </h2>
                <p className="text-sm text-[var(--theme-muted)] mt-1">
                  {isAr
                    ? 'تظهر هذه التفاصيل في واجهة العملاء وتُستخدم لتوجيه طلبات واتساب.'
                    : 'These details power customer branding and direct WhatsApp order routing.'}
                </p>
              </div>

              <div className="rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 sm:p-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      Restaurant Name (English)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.restaurant.nameEn}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, nameEn: e.target.value},
                        })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      اسم المطعم (بالعربية)
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      value={draft.restaurant.nameAr}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, nameAr: e.target.value},
                        })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      Tagline (English)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.restaurant.taglineEn}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, taglineEn: e.target.value},
                        })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      الشعار اللفظي (بالعربية)
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      value={draft.restaurant.taglineAr}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, taglineAr: e.target.value},
                        })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      Description (English)
                    </label>
                    <textarea
                      rows={3}
                      dir="ltr"
                      value={draft.restaurant.descriptionEn}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, descriptionEn: e.target.value},
                        })
                      }
                      className="w-full rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 py-2 text-sm resize-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      نبذة عن المطعم (بالعربية)
                    </label>
                    <textarea
                      rows={3}
                      dir="rtl"
                      value={draft.restaurant.descriptionAr}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, descriptionAr: e.target.value},
                        })
                      }
                      className="w-full rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 py-2 text-sm resize-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      Address (English)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.restaurant.addressEn}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, addressEn: e.target.value},
                        })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      العنوان (بالعربية)
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      value={draft.restaurant.addressAr}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, addressAr: e.target.value},
                        })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      Opening Hours (English)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.restaurant.hoursEn}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, hoursEn: e.target.value},
                        })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--theme-muted)]">
                      أوقات العمل (بالعربية)
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      value={draft.restaurant.hoursAr}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, hoursAr: e.target.value},
                        })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                    />
                  </div>
                </div>

                {/* WhatsApp & Default Language */}
                <div className="border-t border-[var(--theme-border)] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="wa-number" className="block text-xs font-semibold">
                      {isAr ? 'رقم واتساب الطلبات (مع رمز الدولة)' : 'WhatsApp Order Number (with country code)'}
                    </label>
                    <input
                      id="wa-number"
                      type="tel"
                      dir="ltr"
                      value={draft.restaurant.whatsappNumber}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, whatsappNumber: e.target.value},
                        })
                      }
                      placeholder="+96890000000"
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm tabular-nums"
                    />
                    <p className="text-[11px] text-[var(--theme-muted)]">
                      {isAr
                        ? 'مثال لعُمان: ‎+96891234567 — يتم فتح wa.me مباشرة بهذا الرقم.'
                        : 'Example for Oman: +96891234567 — all orders open wa.me with this number.'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="default-lang" className="block text-xs font-semibold">
                      {isAr ? 'اللغة الافتراضية للقائمة' : 'Default Customer Menu Language'}
                    </label>
                    <select
                      id="default-lang"
                      value={draft.restaurant.defaultLanguage}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {
                            ...draft.restaurant,
                            defaultLanguage: e.target.value === 'en' ? 'en' : 'ar',
                          },
                        })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                    >
                      <option value="ar">العربية (RTL)</option>
                      <option value="en">English (LTR)</option>
                    </select>
                    <p className="text-[11px] text-[var(--theme-muted)]">
                      {isAr
                        ? 'يمكن للعميل التبديل بين العربية والإنجليزية في أي وقت. العملة: OMR.'
                        : 'Customers can still switch between Arabic and English anytime. Currency: OMR.'}
                    </p>
                  </div>
                </div>

                {/* Branding Images */}
                <div className="border-t border-[var(--theme-border)] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold">
                      {isAr ? 'الصورة الرئيسية (Hero)' : 'Hero Banner Image URL'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.restaurant.heroImage}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, heroImage: e.target.value},
                        })
                      }
                      className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-xs"
                    />
                    <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
                      {BUNDLED_IMAGES.map((img) => (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() =>
                            updateDraft({
                              ...draft,
                              restaurant: {...draft.restaurant, heroImage: img.url},
                            })
                          }
                          className={`w-14 h-10 rounded-md overflow-hidden shrink-0 border-2 cursor-pointer ${
                            draft.restaurant.heroImage === img.url
                              ? 'border-[var(--theme-primary)]'
                              : 'border-transparent'
                          }`}
                        >
                          <SafeImage src={img.url} alt={img.labelEn} className="w-full h-full" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold">
                      {isAr ? 'رابط شعار المطعم (اختياري)' : 'Logo Image URL (optional)'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.restaurant.logoUrl}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          restaurant: {...draft.restaurant, logoUrl: e.target.value},
                        })
                      }
                      placeholder="https://example.com/logo.png"
                      className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'menu' && (
            <AdminMenuEditor config={draft} lang={lang} onChange={updateDraft} />
          )}

          {tab === 'tables' && (
            <AdminTableManager config={draft} lang={lang} onChange={updateDraft} />
          )}

          {tab === 'theme' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  {isAr ? 'تخصيص الألوان والمظهر' : 'Theme & Colors'}
                </h2>
                <p className="text-sm text-[var(--theme-muted)] mt-1">
                  {isAr
                    ? 'اختر نمطاً جاهزاً أو خصص ألوان علامتك التجارية. تنعكس التغييرات فوراً على المعاينة.'
                    : 'Choose a curated preset or customize individual colors. Changes preview live across the app.'}
                </p>
              </div>

              {/* Presets */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {THEME_PRESETS.map((preset) => {
                  const active = draft.theme.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateDraft({...draft, theme: {...preset.theme}})}
                      className={`p-3 rounded-xl border text-start space-y-2.5 transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--theme-primary)] ring-2 ring-[var(--theme-primary)]/25'
                          : 'border-[var(--theme-border)] hover:border-[var(--theme-muted)]'
                      }`}
                      style={{backgroundColor: preset.theme.surface, color: preset.theme.text}}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-5 h-5 rounded-full border border-black/10"
                          style={{backgroundColor: preset.theme.primary}}
                        />
                        <span
                          className="w-5 h-5 rounded-full border border-black/10"
                          style={{backgroundColor: preset.theme.accent}}
                        />
                        <span
                          className="w-5 h-5 rounded-full border border-black/10"
                          style={{backgroundColor: preset.theme.background}}
                        />
                      </div>
                      <p className="text-xs font-semibold truncate">
                        {isAr ? preset.nameAr : preset.nameEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                      {isAr ? 'ألوان مخصصة' : 'Custom Palette'}
                    </h3>
                    <div className="inline-flex rounded-lg border border-[var(--theme-border)] p-0.5 bg-[var(--theme-bg)]">
                      {(['light', 'dark'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            updateDraft({
                              ...draft,
                              theme: {...draft.theme, presetId: 'custom', mode: m},
                            })
                          }
                          className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                            draft.theme.mode === m
                              ? 'bg-[var(--theme-surface)] text-[var(--theme-text)] shadow-sm'
                              : 'text-[var(--theme-muted)]'
                          }`}
                        >
                          {m === 'light' ? (isAr ? 'فاتح' : 'Light') : isAr ? 'داكن' : 'Dark'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {colorFields.map((field) => (
                      <label
                        key={field.key}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-bg)] cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium truncate">
                            {isAr ? field.labelAr : field.labelEn}
                          </p>
                          <p className="text-[11px] font-mono text-[var(--theme-muted)]" dir="ltr">
                            {draft.theme[field.key]}
                          </p>
                        </div>
                        <input
                          type="color"
                          value={draft.theme[field.key]}
                          onChange={(e) =>
                            updateDraft({
                              ...draft,
                              theme: {
                                ...draft.theme,
                                presetId: 'custom',
                                [field.key]: e.target.value,
                              },
                            })
                          }
                          className="w-9 h-9 rounded-md border border-[var(--theme-border)] bg-transparent cursor-pointer shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Live Mini Preview */}
                <div className="lg:col-span-5 rounded-2xl border border-[var(--theme-border)] overflow-hidden flex flex-col" style={{backgroundColor: draft.theme.background, color: draft.theme.text}}>
                  <div className="px-4 py-3 border-b flex items-center justify-between" style={{backgroundColor: draft.theme.surface, borderColor: draft.theme.border}}>
                    <span className="text-sm font-bold truncate">
                      {isAr ? draft.restaurant.nameAr : draft.restaurant.nameEn}
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md" style={{backgroundColor: draft.theme.primary, color: draft.theme.primaryText}}>
                      {isAr ? 'الطلب' : 'Order'}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-center">
                    <div className="rounded-xl border overflow-hidden" style={{backgroundColor: draft.theme.surface, borderColor: draft.theme.border}}>
                      <div className="aspect-[16/9]">
                        <SafeImage
                          src={draft.products.find((p) => p.image)?.image || draft.restaurant.heroImage}
                          alt="Preview"
                          className="w-full h-full"
                        />
                      </div>
                      <div className="p-3.5 space-y-2">
                        <p className="text-[11px]" style={{color: draft.theme.muted}}>
                          {isAr ? 'معاينة البطاقة' : 'Card Preview'}
                        </p>
                        <p className="text-sm font-semibold">
                          {draft.products[0]
                            ? isAr
                              ? draft.products[0].nameAr
                              : draft.products[0].nameEn
                            : isAr
                              ? 'طبق مميز'
                              : 'Signature Dish'}
                        </p>
                        <div className="flex items-center justify-between pt-2 border-t" style={{borderColor: draft.theme.border}}>
                          <span className="text-sm font-bold tabular-nums">
                            {formatOmr(draft.products[0]?.priceOmr ?? 5.5, lang)}
                          </span>
                          <span className="text-xs font-semibold px-3 py-1.5 rounded-lg" style={{backgroundColor: draft.theme.primary, color: draft.theme.primaryText}}>
                            {isAr ? 'إضافة' : 'Add'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
