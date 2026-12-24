import {ArrowLeft, ArrowRight, Globe, Lock} from 'lucide-react';
import {useState, type FormEvent} from 'react';
import {loginAdmin, setupAdminPassword} from '../lib/api';
import type {AdminStatus, Language} from '../types';

interface AdminAuthGateProps {
  status: AdminStatus;
  lang: Language;
  restaurantName: string;
  onToggleLanguage: () => void;
  onAuthenticated: (token: string) => void;
  onBackToMenu: () => void;
}

export function AdminAuthGate({
  status,
  lang,
  restaurantName,
  onToggleLanguage,
  onAuthenticated,
  onBackToMenu,
}: AdminAuthGateProps) {
  const isAr = lang === 'ar';
  const kvMissing = status.mode === 'cloudflare-kv' && !status.kvBound;
  const needsSetup = !status.adminConfigured && !status.managedByEnv;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (kvMissing) return;

    if (needsSetup) {
      if (password.trim().length < 8) {
        setError(
          isAr
            ? 'يجب أن تتكون كلمة المرور من ٨ أحرف على الأقل.'
            : 'Password must be at least 8 characters.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError(isAr ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const res = await setupAdminPassword(password, status.mode);
      setSubmitting(false);
      if (res.ok) {
        onAuthenticated(res.token);
      } else {
        setError(res.error);
      }
      return;
    }

    setSubmitting(true);
    const res = await loginAdmin(password, status.mode);
    setSubmitting(false);
    if (res.ok) {
      onAuthenticated(res.token);
    } else {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--theme-bg)] text-[var(--theme-text)] flex flex-col">
      <header className="h-14 border-b border-[var(--theme-border)] bg-[var(--theme-surface)] px-4 sm:px-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--theme-muted)] hover:text-[var(--theme-text)] transition-colors cursor-pointer whitespace-nowrap"
        >
          {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{isAr ? 'العودة إلى القائمة' : 'Back to Menu'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleLanguage}
          className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold border border-[var(--theme-border)] hover:bg-[var(--theme-bg)] cursor-pointer whitespace-nowrap"
        >
          <Globe className="w-3.5 h-3.5 text-[var(--theme-muted)]" />
          <span>{isAr ? 'EN' : 'عربي'}</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-primary)]">
              <Lock className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              {needsSetup
                ? isAr
                  ? 'إعداد كلمة مرور الإدارة'
                  : 'Create Admin Password'
                : isAr
                  ? 'دخول لوحة الإدارة'
                  : 'Admin Sign In'}
            </h1>
            <p className="text-sm text-[var(--theme-muted)] leading-relaxed">
              {needsSetup
                ? isAr
                  ? `عيّن كلمة مرور لإدارة ${restaurantName}. سيتم حفظها مشفرة لمرة واحدة فقط.`
                  : `Set the administrator password for ${restaurantName}. It will be hashed and locked after setup.`
                : isAr
                  ? `أدخل كلمة مرور الإدارة لتعديل قائمة ${restaurantName} والطاولات والثيم.`
                  : `Enter the admin password to manage ${restaurantName} menu items, tables, and branding.`}
            </p>
          </div>

          {kvMissing && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-3.5 text-xs leading-relaxed text-amber-900 dark:text-amber-200 space-y-1"
            >
              <p className="font-semibold">
                {isAr ? 'خطوة مطلوبة: ربط Cloudflare KV' : 'Action required: Bind Cloudflare KV'}
              </p>
              <p>
                {isAr
                  ? 'من لوحة Cloudflare Pages ← Settings ← Functions ← KV namespace bindings، أضف متغيراً باسم MENU_KV ثم أعد النشر.'
                  : 'In Cloudflare Pages → Settings → Functions → KV namespace bindings, add a binding named MENU_KV and redeploy.'}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-medium text-[var(--theme-muted)]">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                required
                disabled={kvMissing}
                minLength={needsSetup ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? (isAr ? '٨ أحرف على الأقل' : 'At least 8 characters') : '••••••••'}
                className="w-full min-h-[44px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)] disabled:opacity-50"
              />
            </div>

            {needsSetup && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-medium text-[var(--theme-muted)]"
                >
                  {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  disabled={kvMissing}
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)] disabled:opacity-50"
                />
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || kvMissing}
              className="w-full min-h-[44px] rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-sm font-semibold hover:opacity-92 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? isAr
                  ? 'جارٍ التحقق...'
                  : 'Please wait...'
                : needsSetup
                  ? isAr
                    ? 'حفظ كلمة المرور والدخول'
                    : 'Set Password & Continue'
                  : isAr
                    ? 'دخول'
                    : 'Sign In'}
            </button>
          </form>

          <p className="text-[11px] leading-relaxed text-[var(--theme-muted)] border-t border-[var(--theme-border)] pt-4">
            {status.mode === 'cloudflare-kv'
              ? isAr
                ? status.kvBound
                  ? 'متصل بـ Cloudflare KV. فقط المسؤول يمكنه تعديل بيانات القائمة.'
                  : 'تنبيه: اربط MENU_KV في إعدادات Cloudflare Pages لحفظ التعديلات.'
                : status.kvBound
                  ? 'Connected to Cloudflare KV. Only the administrator can modify menu data.'
                  : 'Bind MENU_KV in Cloudflare Pages settings to persist changes.'
              : isAr
                ? 'وضع المعاينة المحلية. عند النشر على Cloudflare Pages سيتم استخدام Pages Functions و KV تلقائياً.'
                : 'Local browser preview mode. When deployed on Cloudflare Pages, Pages Functions & KV activate automatically.'}
          </p>
        </div>
      </main>
    </div>
  );
}
