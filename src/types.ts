export type Language = 'ar' | 'en';

export interface RestaurantInfo {
  nameEn: string;
  nameAr: string;
  taglineEn: string;
  taglineAr: string;
  descriptionEn: string;
  descriptionAr: string;
  addressEn: string;
  addressAr: string;
  hoursEn: string;
  hoursAr: string;
  whatsappNumber: string;
  currencyCode: 'OMR';
  defaultLanguage: Language;
  heroImage: string;
  logoUrl: string;
  publicBaseUrl: string;
}

export interface ThemeConfig {
  presetId: string;
  mode: 'light' | 'dark';
  primary: string;
  primaryText: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
}

export interface Category {
  id: string;
  nameEn: string;
  nameAr: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  categoryId: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  priceOmr: number;
  image: string;
  available: boolean;
  featured: boolean;
  sortOrder: number;
}

export interface RestaurantTable {
  id: string;
  number: number;
  labelEn: string;
  labelAr: string;
  seats: number;
}

export interface MenuConfig {
  restaurant: RestaurantInfo;
  theme: ThemeConfig;
  categories: Category[];
  products: Product[];
  tables: RestaurantTable[];
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface AdminStatus {
  mode: 'cloudflare-kv' | 'local-preview';
  kvBound: boolean;
  adminConfigured: boolean;
  managedByEnv: boolean;
}
