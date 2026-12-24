import {Pencil, Plus, Trash2, Upload, X} from 'lucide-react';
import {useMemo, useState, type ChangeEvent, type FormEvent} from 'react';
import {BUNDLED_IMAGES} from '../data/defaultConfig';
import {createId, formatOmr} from '../lib/format';
import type {Category, Language, MenuConfig, Product} from '../types';
import {SafeImage} from './SafeImage';

interface AdminMenuEditorProps {
  config: MenuConfig;
  lang: Language;
  onChange: (next: MenuConfig) => void;
}

interface ProductDraft {
  id: string | null;
  categoryId: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  priceOmr: string;
  image: string;
  available: boolean;
  featured: boolean;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminMenuEditor({config, lang, onChange}: AdminMenuEditorProps) {
  const isAr = lang === 'ar';

  const [section, setSection] = useState<'products' | 'categories'>('products');
  const [filterCat, setFilterCat] = useState<string>('all');
  const [editingProduct, setEditingProduct] = useState<ProductDraft | null>(null);
  const [formError, setFormError] = useState('');

  // Category creation / edit
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatAr, setNewCatAr] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatEn, setEditCatEn] = useState('');
  const [editCatAr, setEditCatAr] = useState('');
  const [catError, setCatError] = useState('');

  const sortedCategories = useMemo(
    () => [...config.categories].sort((a, b) => a.sortOrder - b.sortOrder),
    [config.categories]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of config.categories) map.set(c.id, c);
    return map;
  }, [config.categories]);

  const filteredProducts = useMemo(() => {
    return config.products
      .filter((p) => filterCat === 'all' || p.categoryId === filterCat)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [config.products, filterCat]);

  const openNewProduct = () => {
    setFormError('');
    setEditingProduct({
      id: null,
      categoryId: sortedCategories[0]?.id ?? '',
      nameEn: '',
      nameAr: '',
      descriptionEn: '',
      descriptionAr: '',
      priceOmr: '2.500',
      image: '',
      available: true,
      featured: false,
    });
  };

  const openEditProduct = (p: Product) => {
    setFormError('');
    setEditingProduct({
      id: p.id,
      categoryId: p.categoryId,
      nameEn: p.nameEn,
      nameAr: p.nameAr,
      descriptionEn: p.descriptionEn,
      descriptionAr: p.descriptionAr,
      priceOmr: p.priceOmr.toFixed(3),
      image: p.image,
      available: p.available,
      featured: p.featured,
    });
  };

  const handleProductUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    if (!file.type.startsWith('image/')) {
      setFormError(isAr ? 'اختر ملف صورة صالح.' : 'Please choose a valid image file.');
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      if (dataUrl.length > 620_000) {
        setFormError(isAr ? 'الصورة كبيرة جداً.' : 'Image is too large after compression.');
        return;
      }
      setEditingProduct({...editingProduct, image: dataUrl});
      setFormError('');
    } catch {
      setFormError(isAr ? 'تعذر قراءة الصورة.' : 'Could not process image.');
    }
  };

  const handleSaveProduct = (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setFormError('');
    const price = Number.parseFloat(editingProduct.priceOmr);
    if (!editingProduct.categoryId) {
      setFormError(isAr ? 'اختر فئة أولاً.' : 'Please create and select a category first.');
      return;
    }
    if (!editingProduct.nameEn.trim() || !editingProduct.nameAr.trim()) {
      setFormError(
        isAr ? 'أدخل اسم الطبق بالعربية والإنجليزية.' : 'Enter dish name in both English and Arabic.'
      );
      return;
    }
    if (!Number.isFinite(price) || price < 0 || price > 9999) {
      setFormError(isAr ? 'أدخل سعراً صحيحاً بالريال العُماني.' : 'Enter a valid price in OMR.');
      return;
    }

    if (editingProduct.id) {
      const nextProducts = config.products.map((p) =>
        p.id === editingProduct.id
          ? {
              ...p,
              categoryId: editingProduct.categoryId,
              nameEn: editingProduct.nameEn.trim(),
              nameAr: editingProduct.nameAr.trim(),
              descriptionEn: editingProduct.descriptionEn.trim(),
              descriptionAr: editingProduct.descriptionAr.trim(),
              priceOmr: Number(price.toFixed(3)),
              image: editingProduct.image.trim(),
              available: editingProduct.available,
              featured: editingProduct.featured,
            }
          : p
      );
      onChange({...config, products: nextProducts});
    } else {
      const maxSort = config.products.reduce((m, p) => Math.max(m, p.sortOrder), 0);
      const created: Product = {
        id: createId('prod'),
        categoryId: editingProduct.categoryId,
        nameEn: editingProduct.nameEn.trim(),
        nameAr: editingProduct.nameAr.trim(),
        descriptionEn: editingProduct.descriptionEn.trim(),
        descriptionAr: editingProduct.descriptionAr.trim(),
        priceOmr: Number(price.toFixed(3)),
        image: editingProduct.image.trim(),
        available: editingProduct.available,
        featured: editingProduct.featured,
        sortOrder: maxSort + 1,
      };
      onChange({...config, products: [...config.products, created]});
    }
    setEditingProduct(null);
  };

  const handleDeleteProduct = (id: string) => {
    onChange({
      ...config,
      products: config.products.filter((p) => p.id !== id),
    });
  };

  const handleToggleAvailability = (id: string) => {
    onChange({
      ...config,
      products: config.products.map((p) => (p.id === id ? {...p, available: !p.available} : p)),
    });
  };

  const handleAddCategory = (e: FormEvent) => {
    e.preventDefault();
    setCatError('');
    if (!newCatEn.trim() || !newCatAr.trim()) {
      setCatError(
        isAr ? 'أدخل اسم الفئة بالعربية والإنجليزية.' : 'Enter category name in both languages.'
      );
      return;
    }
    const maxSort = config.categories.reduce((m, c) => Math.max(m, c.sortOrder), 0);
    const created: Category = {
      id: createId('cat'),
      nameEn: newCatEn.trim(),
      nameAr: newCatAr.trim(),
      sortOrder: maxSort + 1,
    };
    onChange({...config, categories: [...config.categories, created]});
    setNewCatEn('');
    setNewCatAr('');
  };

  const handleSaveCategoryEdit = (id: string) => {
    if (!editCatEn.trim() || !editCatAr.trim()) return;
    onChange({
      ...config,
      categories: config.categories.map((c) =>
        c.id === id ? {...c, nameEn: editCatEn.trim(), nameAr: editCatAr.trim()} : c
      ),
    });
    setEditingCatId(null);
  };

  const handleDeleteCategory = (id: string) => {
    const usedCount = config.products.filter((p) => p.categoryId === id).length;
    if (usedCount > 0) {
      setCatError(
        isAr
          ? `لا يمكن حذف فئة تحتوي على ${usedCount} أطباق. انقل أو احذف الأطباق أولاً.`
          : `Cannot delete a category with ${usedCount} products. Move or delete those products first.`
      );
      return;
    }
    setCatError('');
    onChange({
      ...config,
      categories: config.categories.filter((c) => c.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {isAr ? 'القائمة والفئات' : 'Menu & Categories'}
          </h2>
          <p className="text-sm text-[var(--theme-muted)] mt-1">
            {isAr
              ? 'أضف وعدّل الأطباق والفئات والأسعار بالريال العُماني (OMR) والصور.'
              : 'Add, edit, or remove bilingual dishes, prices in OMR, images, and categories.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-[var(--theme-surface)] border border-[var(--theme-border)] p-1">
            <button
              type="button"
              onClick={() => setSection('products')}
              className={`min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                section === 'products'
                  ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-text)]'
                  : 'text-[var(--theme-muted)]'
              }`}
            >
              {isAr ? `الأطباق (${config.products.length})` : `Products (${config.products.length})`}
            </button>
            <button
              type="button"
              onClick={() => setSection('categories')}
              className={`min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                section === 'categories'
                  ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-text)]'
                  : 'text-[var(--theme-muted)]'
              }`}
            >
              {isAr ? `الفئات (${config.categories.length})` : `Categories (${config.categories.length})`}
            </button>
          </div>

          {section === 'products' && (
            <button
              type="button"
              onClick={openNewProduct}
              className="min-h-[42px] px-4 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'طبق جديد' : 'Add Dish'}</span>
            </button>
          )}
        </div>
      </div>

      {section === 'products' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setFilterCat('all')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                filterCat === 'all'
                  ? 'bg-[var(--theme-surface)] border border-[var(--theme-border)] text-[var(--theme-text)]'
                  : 'text-[var(--theme-muted)] hover:text-[var(--theme-text)]'
              }`}
            >
              {isAr ? 'الكل' : 'All'}
            </button>
            {sortedCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterCat(cat.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  filterCat === cat.id
                    ? 'bg-[var(--theme-surface)] border border-[var(--theme-border)] text-[var(--theme-text)]'
                    : 'text-[var(--theme-muted)] hover:text-[var(--theme-text)]'
                }`}
              >
                {isAr ? cat.nameAr : cat.nameEn}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-hidden">
            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center text-sm text-[var(--theme-muted)]">
                {isAr ? 'لا توجد أطباق في هذه الفئة.' : 'No dishes in this category yet.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--theme-border)] text-xs text-[var(--theme-muted)] text-start">
                      <th className="py-3 px-4 font-medium text-start">{isAr ? 'الطبق' : 'Dish'}</th>
                      <th className="py-3 px-4 font-medium text-start hidden sm:table-cell">{isAr ? 'الفئة' : 'Category'}</th>
                      <th className="py-3 px-4 font-medium text-end">{isAr ? 'السعر' : 'Price'}</th>
                      <th className="py-3 px-4 font-medium text-center hidden md:table-cell">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="py-3 px-4 font-medium text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border)]">
                    {filteredProducts.map((p) => {
                      const cat = categoryMap.get(p.categoryId);
                      return (
                        <tr key={p.id} className="hover:bg-[var(--theme-bg)]/60 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              {p.image ? (
                                <SafeImage src={p.image} alt={p.nameEn} className="w-11 h-11 rounded-lg shrink-0" />
                              ) : (
                                <div className="w-11 h-11 rounded-lg bg-[var(--theme-bg)] border border-[var(--theme-border)] flex items-center justify-center text-[10px] text-[var(--theme-muted)] shrink-0">
                                  {isAr ? 'نص' : 'Text'}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-semibold truncate">{isAr ? p.nameAr : p.nameEn}</p>
                                <p className="text-xs text-[var(--theme-muted)] truncate">
                                  {isAr ? p.nameEn : p.nameAr}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-[var(--theme-muted)] hidden sm:table-cell whitespace-nowrap">
                            {cat ? (isAr ? cat.nameAr : cat.nameEn) : '—'}
                          </td>
                          <td className="py-3 px-4 text-end font-semibold tabular-nums whitespace-nowrap">
                            {formatOmr(p.priceOmr, lang)}
                          </td>
                          <td className="py-3 px-4 text-center hidden md:table-cell">
                            <button
                              type="button"
                              onClick={() => handleToggleAvailability(p.id)}
                              className={`text-xs font-medium cursor-pointer hover:underline ${
                                p.available ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                              }`}
                            >
                              {p.available ? (isAr ? 'متوفر' : 'Available') : isAr ? 'غير متوفر' : 'Sold out'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-end">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditProduct(p)}
                                aria-label={isAr ? 'تعديل' : 'Edit'}
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--theme-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface)] cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id)}
                                aria-label={isAr ? 'حذف' : 'Delete'}
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--theme-muted)] hover:text-red-600 hover:bg-[var(--theme-surface)] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <form
            onSubmit={handleAddCategory}
            className="rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold">{isAr ? 'إضافة فئة جديدة' : 'Add New Category'}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                dir="ltr"
                value={newCatEn}
                onChange={(e) => setNewCatEn(e.target.value)}
                placeholder="Category name (English)"
                className="min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
              />
              <input
                type="text"
                dir="rtl"
                value={newCatAr}
                onChange={(e) => setNewCatAr(e.target.value)}
                placeholder="اسم الفئة (بالعربية)"
                className="min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
              />
            </div>
            {catError && <p className="text-xs font-medium text-red-600">{catError}</p>}
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة الفئة' : 'Add Category'}</span>
            </button>
          </form>

          <div className="rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)]">
            {sortedCategories.map((cat) => {
              const count = config.products.filter((p) => p.categoryId === cat.id).length;
              const isEditing = editingCatId === cat.id;
              return (
                <div key={cat.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={editCatEn}
                        onChange={(e) => setEditCatEn(e.target.value)}
                        className="min-h-[38px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        value={editCatAr}
                        onChange={(e) => setEditCatAr(e.target.value)}
                        className="min-h-[38px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                      />
                    </div>
                  ) : (
                    <div>
                      <p className="font-semibold text-sm">
                        {isAr ? cat.nameAr : cat.nameEn}{' '}
                        <span className="font-normal text-[var(--theme-muted)]">· {isAr ? cat.nameEn : cat.nameAr}</span>
                      </p>
                      <p className="text-xs text-[var(--theme-muted)] tabular-nums mt-0.5">
                        {count} {isAr ? (count === 1 ? 'طبق' : 'أطباق') : count === 1 ? 'dish' : 'dishes'}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSaveCategoryEdit(cat.id)}
                          className="min-h-[36px] px-3 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-xs font-semibold cursor-pointer"
                        >
                          {isAr ? 'حفظ' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCatId(null)}
                          className="min-h-[36px] px-3 rounded-lg border border-[var(--theme-border)] text-xs cursor-pointer"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setEditCatEn(cat.nameEn);
                            setEditCatAr(cat.nameAr);
                          }}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--theme-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-bg)] cursor-pointer"
                          aria-label={isAr ? 'تعديل' : 'Edit'}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--theme-muted)] hover:text-red-600 hover:bg-[var(--theme-bg)] cursor-pointer"
                          aria-label={isAr ? 'حذف' : 'Delete'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Product Edit Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <button
            type="button"
            onClick={() => setEditingProduct(null)}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          />
          <form
            onSubmit={handleSaveProduct}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-border)] pb-3">
              <h3 className="text-lg font-bold">
                {editingProduct.id
                  ? isAr
                    ? 'تعديل الطبق'
                    : 'Edit Dish'
                  : isAr
                    ? 'إضافة طبق جديد'
                    : 'Add New Dish'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-[var(--theme-bg)] cursor-pointer"
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--theme-muted)]">
                  Name (English)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  required
                  value={editingProduct.nameEn}
                  onChange={(e) => setEditingProduct({...editingProduct, nameEn: e.target.value})}
                  className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--theme-muted)]">
                  الاسم (بالعربية)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  required
                  value={editingProduct.nameAr}
                  onChange={(e) => setEditingProduct({...editingProduct, nameAr: e.target.value})}
                  className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--theme-muted)]">
                  Description (English)
                </label>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={editingProduct.descriptionEn}
                  onChange={(e) => setEditingProduct({...editingProduct, descriptionEn: e.target.value})}
                  className="w-full rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 py-2 text-sm resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--theme-muted)]">
                  الوصف (بالعربية)
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={editingProduct.descriptionAr}
                  onChange={(e) => setEditingProduct({...editingProduct, descriptionAr: e.target.value})}
                  className="w-full rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 py-2 text-sm resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--theme-muted)]">
                  {isAr ? 'الفئة' : 'Category'}
                </label>
                <select
                  value={editingProduct.categoryId}
                  onChange={(e) => setEditingProduct({...editingProduct, categoryId: e.target.value})}
                  className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm"
                >
                  {sortedCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isAr ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--theme-muted)]">
                  {isAr ? 'السعر بالريال العُماني (OMR)' : 'Price (OMR)'}
                </label>
                <input
                  type="number"
                  step="0.005"
                  min="0"
                  max="9999"
                  required
                  dir="ltr"
                  value={editingProduct.priceOmr}
                  onChange={(e) => setEditingProduct({...editingProduct, priceOmr: e.target.value})}
                  className="w-full min-h-[42px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Image controls */}
            <div className="space-y-3 border-t border-[var(--theme-border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold">
                  {isAr ? 'صورة الطبق (اختياري)' : 'Dish Image (optional)'}
                </label>
                <label className="min-h-[36px] px-3 rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:border-[var(--theme-primary)]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isAr ? 'رفع صورة' : 'Upload Photo'}</span>
                  <input type="file" accept="image/*" onChange={handleProductUpload} className="sr-only" />
                </label>
              </div>

              <input
                type="text"
                dir="ltr"
                value={editingProduct.image.startsWith('data:') ? '' : editingProduct.image}
                onChange={(e) => setEditingProduct({...editingProduct, image: e.target.value})}
                placeholder={
                  editingProduct.image.startsWith('data:')
                    ? isAr
                      ? 'تم رفع صورة محلية — الصق رابطاً لاستبدالها'
                      : 'Uploaded photo attached — paste URL to replace'
                    : 'https://example.com/dish.jpg'
                }
                className="w-full min-h-[40px] rounded-lg border border-[var(--theme-border)] bg-[var(--theme-bg)] px-3 text-xs"
              />

              <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
                <button
                  type="button"
                  onClick={() => setEditingProduct({...editingProduct, image: ''})}
                  className={`shrink-0 h-14 px-3 rounded-lg border text-[11px] font-medium cursor-pointer ${
                    editingProduct.image === ''
                      ? 'border-[var(--theme-primary)] bg-[var(--theme-bg)]'
                      : 'border-[var(--theme-border)] text-[var(--theme-muted)]'
                  }`}
                >
                  {isAr ? 'بدون صورة' : 'No image'}
                </button>
                {BUNDLED_IMAGES.slice(1).map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setEditingProduct({...editingProduct, image: img.url})}
                    title={isAr ? img.labelAr : img.labelEn}
                    className={`shrink-0 w-16 h-14 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      editingProduct.image === img.url
                        ? 'border-[var(--theme-primary)]'
                        : 'border-transparent'
                    }`}
                  >
                    <SafeImage src={img.url} alt={img.labelEn} className="w-full h-full" />
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={editingProduct.available}
                onChange={(e) => setEditingProduct({...editingProduct, available: e.target.checked})}
                className="w-4 h-4 accent-[var(--theme-primary)]"
              />
              <span>{isAr ? 'متوفر للطلب حالياً' : 'Available for ordering'}</span>
            </label>

            {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--theme-border)]">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="min-h-[42px] px-4 rounded-lg border border-[var(--theme-border)] text-sm font-medium cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-primary-text)] text-sm font-semibold cursor-pointer"
              >
                {editingProduct.id ? (isAr ? 'تحديث الطبق' : 'Update Dish') : isAr ? 'إضافة الطبق' : 'Add Dish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
