import {useEffect, useState} from 'react';
import {AdminAuthGate} from './components/AdminAuthGate';
import {AdminDashboard} from './components/AdminDashboard';
import {CustomerMenu} from './components/CustomerMenu';
import {DEFAULT_MENU_CONFIG} from './data/defaultConfig';
import {fetchAdminStatus, loadMenuConfig} from './lib/api';
import {parseTableFromUrl} from './lib/format';
import {applyLanguageToDocument, applyThemeToDocument} from './lib/theme';
import type {AdminStatus, Language, MenuConfig, ThemeConfig} from './types';

function detectInitialView(): 'customer' | 'admin' {
  if (typeof window === 'undefined') return 'customer';
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'customer';
}

export default function App() {
  const [view, setView] = useState<'customer' | 'admin'>(detectInitialView);
  const [config, setConfig] = useState<MenuConfig>(DEFAULT_MENU_CONFIG);
  const [lang, setLang] = useState<Language>(DEFAULT_MENU_CONFIG.restaurant.defaultLanguage);
  const [tableNumber, setTableNumber] = useState<number | null>(() => parseTableFromUrl());
  const [loading, setLoading] = useState(true);

  const [adminStatus, setAdminStatus] = useState<AdminStatus>({
    mode: 'local-preview',
    kvBound: false,
    adminConfigured: false,
    managedByEnv: false,
  });
  // Session Bearer token lives ONLY in React memory (never localStorage/sessionStorage).
  const [adminToken, setAdminToken] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [menuRes, statusRes] = await Promise.all([loadMenuConfig(), fetchAdminStatus()]);
      if (!active) return;
      setConfig(menuRes.config);
      setLang(menuRes.config.restaurant.defaultLanguage);
      setAdminStatus(statusRes);
      applyThemeToDocument(menuRes.config.theme);
      applyLanguageToDocument(menuRes.config.restaurant.defaultLanguage);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setView(detectInitialView());
      setTableNumber(parseTableFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    applyThemeToDocument(config.theme);
  }, [config.theme]);

  useEffect(() => {
    applyLanguageToDocument(lang);
  }, [lang]);

  useEffect(() => {
    const name = lang === 'ar' ? config.restaurant.nameAr : config.restaurant.nameEn;
    document.title = view === 'admin' ? `${name} — Admin` : name;
  }, [config.restaurant.nameAr, config.restaurant.nameEn, lang, view]);

  const navigate = (nextView: 'customer' | 'admin') => {
    const nextPath =
      nextView === 'admin' ? '/admin' : tableNumber ? `/menu?table=${tableNumber}` : '/';
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setView(nextView);
    window.scrollTo({top: 0});
  };

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  const handleConfigSaved = (next: MenuConfig) => {
    setConfig(next);
    applyThemeToDocument(next.theme);
  };

  const handleLiveThemeChange = (nextTheme: ThemeConfig) => {
    applyThemeToDocument(nextTheme);
  };

  const handleAdminAuthenticated = async (token: string) => {
    setAdminToken(token);
    const refreshed = await fetchAdminStatus();
    setAdminStatus(refreshed);
  };

  const handleSignOut = () => {
    setAdminToken(null);
    applyThemeToDocument(config.theme);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--theme-bg)] text-[var(--theme-muted)] flex items-center justify-center">
        <div className="text-sm font-medium">Loading menu...</div>
      </div>
    );
  }

  if (view === 'admin') {
    if (!adminToken) {
      return (
        <AdminAuthGate
          status={adminStatus}
          lang={lang}
          restaurantName={lang === 'ar' ? config.restaurant.nameAr : config.restaurant.nameEn}
          onToggleLanguage={toggleLanguage}
          onAuthenticated={handleAdminAuthenticated}
          onBackToMenu={() => navigate('customer')}
        />
      );
    }
    return (
      <AdminDashboard
        config={config}
        status={adminStatus}
        token={adminToken}
        lang={lang}
        onToggleLanguage={toggleLanguage}
        onConfigSaved={handleConfigSaved}
        onLiveThemeChange={handleLiveThemeChange}
        onSignOut={handleSignOut}
        onViewMenu={() => navigate('customer')}
      />
    );
  }

  return (
    <CustomerMenu
      config={config}
      lang={lang}
      onToggleLanguage={toggleLanguage}
      tableNumber={tableNumber}
      onTableNumberChange={(num) => {
        setTableNumber(num);
        const nextUrl = num ? `/menu?table=${num}` : '/';
        window.history.replaceState({}, '', nextUrl);
      }}
      onNavigateAdmin={() => navigate('admin')}
    />
  );
}
