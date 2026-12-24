import {
  Clock,
  Globe,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {formatOmr} from '../lib/format';
import type {CartItem, Language, MenuConfig, Product} from '../types';
import {CartDrawer} from './CartDrawer';
import {SafeImage} from './SafeImage';

interface CustomerMenuProps {
  config: MenuConfig;
  lang: Language;
  onToggleLanguage: () => void;
  tableNumber: number | null;
  onTableNumberChange: (num: number | null) => void;
  onNavigateAdmin: () => void;
}

export function CustomerMenu({
  config,
  lang,
  onToggleLanguage,
  tableNumber,
  onTableNumberChange,
  onNavigateAdmin,
}: CustomerMenuProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const isAr = lang === 'ar';

  const sortedCategories = useMemo(
    () => [...config.categories].sort((a, b) => a.sortOrder - b.sortOrder),
    [config.categories]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of config.categories) {
      map.set(c.id, isAr ? c.nameAr : c.nameEn);
    }
    return map;
  }, [config.categories, isAr]);

  const productsById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of config.products) {
      map.set(p.id, p);
    }
    return map;
  }, [config.products]);

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [cart]);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () =>
      cart.reduce((acc, item) => {
        const p = productsById.get(item.productId);
        return acc + (p ? p.priceOmr * item.quantity : 0);
      }, 0),
    [cart, productsById]
  );

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (!existing) {
        if (delta <= 0) return prev;
        return [...prev, {productId, quantity: delta}];
      }
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((i) => i.productId !== productId);
      }
      return prev.map((i) => (i.productId === productId ? {...i, quantity: nextQty} : i));
    });
  };

  const removeItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const clearCart = () => setCart([]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    const cats =
      selectedCategoryId === 'all'
        ? sortedCategories
        : sortedCategories.filter((c) => c.id === selectedCategoryId);

    return cats
      .map((category) => {
        const items = config.products
          .filter((p) => p.categoryId === category.id)
          .filter((p) => {
            if (!normalizedQuery) return true;
            return (
              p.nameEn.toLowerCase().includes(normalizedQuery) ||
              p.nameAr.toLowerCase().includes(normalizedQuery) ||
              p.descriptionEn.toLowerCase().includes(normalizedQuery) ||
              p.descriptionAr.toLowerCase().includes(normalizedQuery)
            );
          })
          .sort((a, b) => a.sortOrder - b.sortOrder);

        return {category, items};
      })
      .filter((section) => section.items.length > 0);
  }, [sortedCategories, config.products, selectedCategoryId, normalizedQuery]);

  const restaurantName = isAr ? config.restaurant.nameAr : config.restaurant.nameEn;
  const tagline = isAr ? config.restaurant.taglineAr : config.restaurant.taglineEn;
  const description = isAr ? config.restaurant.descriptionAr : config.restaurant.descriptionEn;
  const address = isAr ? config.restaurant.addressAr : config.restaurant.addressEn;
  const hours = isAr ? config.restaurant.hoursAr : config.restaurant.hoursEn;

  const detectedTable = useMemo(
    () => (tableNumber ? config.tables.find((t) => t.number === tableNumber) : undefined),
    [tableNumber, config.tables]
  );

  return (
    <div className="min-h-screen bg-[var(--theme-bg)] text-[var(--theme-text)] flex flex-col">
      {/* Top Bar Contract: single row, clean 3-zone header */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--theme-surface)]/92 backdrop-blur-md border-b border-[var(--theme-border)]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className="flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0 truncate"
          >
            {config.restaurant.logoUrl && (
              <SafeImage
                src={config.restaurant.logoUrl}
                alt={restaurantName}
                className="w-7 h-7 rounded-md shrink-0"
              />
            )}
            <span className="truncate">{restaurantName}</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--theme-muted)]">
            {sortedCategories.slice(0, 4).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategoryId(cat.id);
                  document.getElementById('menu-catalog')?.scrollIntoView({behavior: 'smooth'});
                }}
                className="hover:text-[var(--theme-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isAr ? cat.nameAr : cat.nameEn}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold border border-[var(--theme-border)] hover:bg-[var(--theme-bg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
            >
              <Globe className="w-3.5 h-3.5 text-[var(--theme-muted)]" />
              <span>{isAr ? 'EN' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="min-h-[40px] px-3.5 inline-flex items-center gap-2 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-xs font-semibold hover:opacity-92 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={isAr ? 'فتح السلة' : 'Open order cart'}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                {cartCount > 0 ? `${cartCount} · ${formatOmr(cartTotal, lang)}` : isAr ? 'الطلب' : 'Order'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Editorial Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[var(--theme-muted)]">
                  <span>{tagline}</span>
                  {tableNumber && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[var(--theme-primary)] font-semibold tabular-nums">
                        {isAr ? `طاولة ${tableNumber}` : `Table ${tableNumber}`}
                        {detectedTable && (isAr ? detectedTable.labelAr : detectedTable.labelEn)
                          ? ` — ${isAr ? detectedTable.labelAr : detectedTable.labelEn}`
                          : ''}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="text-[clamp(2rem,4vw,3.15rem)] font-bold leading-[1.12] tracking-tight text-balance">
                  {restaurantName}
                </h1>

                <p className="text-[15px] leading-relaxed text-[var(--theme-muted)] max-w-[50ch]">
                  {description}
                </p>
              </div>

              <div className="space-y-4 pt-2 border-t border-[var(--theme-border)]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--theme-muted)]">
                  {hours && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 opacity-70" />
                      <span>{hours}</span>
                    </span>
                  )}
                  {address && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 opacity-70" />
                      <span>{address}</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById('menu-catalog')?.scrollIntoView({behavior: 'smooth'})
                    }
                    className="min-h-[44px] px-5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-sm font-semibold hover:opacity-92 transition-opacity whitespace-nowrap cursor-pointer"
                  >
                    {isAr ? 'تصفح القائمة' : 'Browse Menu'}
                  </button>
                  {!tableNumber && (
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="min-h-[44px] px-4 rounded-lg border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm font-medium hover:bg-[var(--theme-bg)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {isAr ? 'تحديد الطاولة' : 'Select Table'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[220px] sm:min-h-[300px] lg:min-h-[360px] rounded-2xl overflow-hidden bg-[var(--theme-surface)] border border-[var(--theme-border)]">
                <SafeImage
                  src={config.restaurant.heroImage}
                  alt={restaurantName}
                  fallbackLabel={restaurantName}
                  className="w-full h-full"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Menu Catalog Toolbar & Sections */}
        <section id="menu-catalog" className="max-w-6xl mx-auto px-4 sm:px-6 pb-28 sm:pb-16">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 border-y border-[var(--theme-border)] mb-8">
            <div
              role="tablist"
              aria-label={isAr ? 'فئات القائمة' : 'Menu categories'}
              className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 sm:pb-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategoryId === 'all'}
                onClick={() => setSelectedCategoryId('all')}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategoryId === 'all'
                    ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-text)]'
                    : 'text-[var(--theme-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface)]'
                }`}
              >
                {isAr ? 'الكل' : 'All'}
              </button>
              {sortedCategories.map((cat) => {
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-text)]'
                        : 'text-[var(--theme-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface)]'
                    }`}
                  >
                    {isAr ? cat.nameAr : cat.nameEn}
                  </button>
                );
              })}
            </div>

            <div className="relative sm:w-64 shrink-0">
              <Search className="w-4 h-4 text-[var(--theme-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? 'ابحث في القائمة...' : 'Search dishes...'}
                aria-label={isAr ? 'ابحث في القائمة' : 'Search menu'}
                className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-surface)] ps-9 pe-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
              />
            </div>
          </div>

          {filteredSections.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-base font-medium">
                {isAr ? 'لم يتم العثور على أطباق مطابقة' : 'No matching dishes found'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategoryId('all');
                }}
                className="mt-3 text-xs font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer"
              >
                {isAr ? 'عرض جميع الأطباق' : 'Show all dishes'}
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {filteredSections.map(({category, items}) => {
                const visualItems = items.filter((p) => Boolean(p.image));
                const listItems = items.filter((p) => !p.image);
                const catName = isAr ? category.nameAr : category.nameEn;

                return (
                  <div key={category.id} className="space-y-6">
                    <div className="flex items-baseline justify-between gap-4 border-b border-[var(--theme-border)] pb-2.5">
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{catName}</h2>
                      <span className="text-xs text-[var(--theme-muted)] tabular-nums whitespace-nowrap">
                        {items.length} {isAr ? (items.length === 1 ? 'صنف' : 'أصناف') : items.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    {visualItems.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {visualItems.map((product) => {
                          const qty = cartQtyById.get(product.id) ?? 0;
                          const name = isAr ? product.nameAr : product.nameEn;
                          const desc = isAr ? product.descriptionAr : product.descriptionEn;
                          return (
                            <article
                              key={product.id}
                              className={`flex flex-col rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-hidden transition-transform duration-200 ${
                                product.available ? 'hover:-translate-y-0.5' : 'opacity-60'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedProduct(product)}
                                className="block aspect-[4/3] w-full overflow-hidden bg-[var(--theme-bg)] cursor-pointer text-start"
                              >
                                <SafeImage
                                  src={product.image}
                                  alt={name}
                                  fallbackLabel={name}
                                  className="w-full h-full hover:scale-[1.03] transition-transform duration-300"
                                />
                              </button>

                              <div className="flex flex-1 flex-col p-4 sm:p-5">
                                <div className="flex items-center justify-between gap-2 text-xs text-[var(--theme-muted)] mb-1">
                                  <span>{catName}</span>
                                  {!product.available && (
                                    <span className="font-medium text-red-600">
                                      {isAr ? 'غير متوفر' : 'Sold out'}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setSelectedProduct(product)}
                                  className="text-start cursor-pointer"
                                >
                                  <h3 className="text-base font-semibold leading-snug hover:text-[var(--theme-primary)] transition-colors">
                                    {name}
                                  </h3>
                                </button>
                                <p className="mt-1.5 text-sm text-[var(--theme-muted)] leading-relaxed line-clamp-2 flex-1">
                                  {desc}
                                </p>

                                <div className="mt-4 pt-3 border-t border-[var(--theme-border)] flex items-center justify-between gap-3">
                                  <span className="text-[15px] font-bold tabular-nums whitespace-nowrap">
                                    {formatOmr(product.priceOmr, lang)}
                                  </span>

                                  {product.available ? (
                                    qty > 0 ? (
                                      <div className="inline-flex items-center rounded-lg border border-[var(--theme-primary)] bg-[var(--theme-surface)]">
                                        <button
                                          type="button"
                                          onClick={() => updateQuantity(product.id, -1)}
                                          aria-label={isAr ? 'إنقاص الكمية' : 'Decrease quantity'}
                                          className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--theme-primary)] hover:bg-[var(--theme-bg)] rounded-s-lg cursor-pointer"
                                        >
                                          <Minus className="w-4 h-4" />
                                        </button>
                                        <span className="w-7 text-center text-sm font-bold tabular-nums">
                                          {qty}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => updateQuantity(product.id, 1)}
                                          aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                                          className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--theme-primary)] hover:bg-[var(--theme-bg)] rounded-e-lg cursor-pointer"
                                        >
                                          <Plus className="w-4 h-4" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => updateQuantity(product.id, 1)}
                                        className="min-h-[40px] px-4 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-92 transition-opacity whitespace-nowrap cursor-pointer"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>{isAr ? 'إضافة' : 'Add'}</span>
                                      </button>
                                    )
                                  ) : (
                                    <span className="text-xs font-medium text-[var(--theme-muted)]">
                                      {isAr ? 'نفدت الكمية' : 'Unavailable'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}

                    {listItems.length > 0 && (
                      <div className="rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)]">
                        {listItems.map((product) => {
                          const qty = cartQtyById.get(product.id) ?? 0;
                          const name = isAr ? product.nameAr : product.nameEn;
                          const desc = isAr ? product.descriptionAr : product.descriptionEn;
                          return (
                            <div
                              key={product.id}
                              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 ${
                                product.available ? '' : 'opacity-60'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                                  <h3 className="text-[15px] font-semibold">{name}</h3>
                                  {!product.available && (
                                    <span className="text-xs font-medium text-red-600">
                                      {isAr ? 'غير متوفر' : 'Sold out'}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-sm text-[var(--theme-muted)] leading-relaxed max-w-[65ch]">
                                  {desc}
                                </p>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                <span className="text-[15px] font-bold tabular-nums whitespace-nowrap">
                                  {formatOmr(product.priceOmr, lang)}
                                </span>
                                {product.available &&
                                  (qty > 0 ? (
                                    <div className="inline-flex items-center rounded-lg border border-[var(--theme-primary)] bg-[var(--theme-bg)]">
                                      <button
                                        type="button"
                                        onClick={() => updateQuantity(product.id, -1)}
                                        aria-label={isAr ? 'إنقاص الكمية' : 'Decrease quantity'}
                                        className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--theme-primary)] cursor-pointer"
                                      >
                                        <Minus className="w-4 h-4" />
                                      </button>
                                      <span className="w-7 text-center text-sm font-bold tabular-nums">
                                        {qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => updateQuantity(product.id, 1)}
                                        aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                                        className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--theme-primary)] cursor-pointer"
                                      >
                                        <Plus className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => updateQuantity(product.id, 1)}
                                      className="min-h-[40px] px-4 rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[var(--theme-primary)] hover:text-[var(--theme-primary)] transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>{isAr ? 'إضافة' : 'Add'}</span>
                                    </button>
                                  ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--theme-border)] bg-[var(--theme-surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--theme-muted)]">
          <div className="space-y-1">
            <p className="font-semibold text-[var(--theme-text)]">{restaurantName}</p>
            <p>
              {address}
              {hours ? ` · ${hours}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>
              {isAr
                ? 'الأسعار بالريال العُماني (OMR) · الطلب عبر واتساب'
                : 'Prices in OMR · Direct WhatsApp Ordering'}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="font-medium text-[var(--theme-text)] hover:text-[var(--theme-primary)] underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              {isAr ? 'إدارة المطعم' : 'Admin'}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile sticky cart summary bar (respects 15% cap) */}
      {cartCount > 0 && !cartOpen && (
        <div className="fixed bottom-4 inset-x-4 z-40 sm:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full h-12 px-4 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-primary-text)] shadow-lg flex items-center justify-between text-sm font-semibold active:scale-[0.98] transition-transform cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 tabular-nums">
              <ShoppingBag className="w-4 h-4" />
              <span>
                {cartCount} {isAr ? (cartCount === 1 ? 'صنف' : 'أصناف') : cartCount === 1 ? 'item' : 'items'}
              </span>
            </span>
            <span className="tabular-nums">
              {isAr ? `عرض الطلب · ${formatOmr(cartTotal, lang)}` : `View Order · ${formatOmr(cartTotal, lang)}`}
            </span>
          </button>
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setSelectedProduct(null)}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
          />
          <div className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-hidden shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="absolute top-3 end-3 z-20 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="aspect-[16/10] bg-[var(--theme-bg)]">
              <SafeImage
                src={selectedProduct.image}
                alt={isAr ? selectedProduct.nameAr : selectedProduct.nameEn}
                className="w-full h-full"
              />
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              <div>
                <p className="text-xs text-[var(--theme-muted)] mb-1">
                  {categoryMap.get(selectedProduct.categoryId)}
                </p>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-xl font-bold leading-snug">
                    {isAr ? selectedProduct.nameAr : selectedProduct.nameEn}
                  </h3>
                  <span className="text-lg font-bold tabular-nums whitespace-nowrap">
                    {formatOmr(selectedProduct.priceOmr, lang)}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--theme-muted)]">
                  {isAr ? selectedProduct.descriptionAr : selectedProduct.descriptionEn}
                </p>
              </div>
              {selectedProduct.available && (
                <div className="flex items-center gap-3 pt-2">
                  {(cartQtyById.get(selectedProduct.id) ?? 0) > 0 ? (
                    <div className="flex-1 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center rounded-xl border border-[var(--theme-border)] bg-[var(--theme-bg)]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(selectedProduct.id, -1)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-9 text-center text-sm font-bold tabular-nums">
                          {cartQtyById.get(selectedProduct.id)}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(selectedProduct.id, 1)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(null)}
                        className="flex-1 min-h-[44px] rounded-xl bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-sm font-semibold cursor-pointer"
                      >
                        {isAr ? 'تم' : 'Done'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        updateQuantity(selectedProduct.id, 1);
                        setSelectedProduct(null);
                      }}
                      className="w-full min-h-[48px] rounded-xl bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-sm font-semibold cursor-pointer"
                    >
                      {isAr
                        ? `إضافة إلى الطلب · ${formatOmr(selectedProduct.priceOmr, lang)}`
                        : `Add to Order · ${formatOmr(selectedProduct.priceOmr, lang)}`}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        config={config}
        lang={lang}
        cart={cart}
        tableNumber={tableNumber}
        onTableNumberChange={onTableNumberChange}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onClearCart={clearCart}
      />
    </div>
  );
}
