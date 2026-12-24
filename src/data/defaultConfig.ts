import datePuddingImg from '../assets/images/dish_date_pudding_1798088595712.jpg';
import kingfishGrillImg from '../assets/images/dish_kingfish_grill_1798088593714.jpg';
import mezePlatterImg from '../assets/images/dish_meze_platter_1798088595729.jpg';
import shuwaLambImg from '../assets/images/dish_shuwa_lamb_1798088594277.jpg';
import cardamomCoffeeImg from '../assets/images/drink_cardamom_coffee_1798088594132.jpg';
import heroSpreadImg from '../assets/images/hero_majan_spread_1798088592356.jpg';
import type {MenuConfig, ThemeConfig} from '../types';

export const BUNDLED_IMAGES = [
  {
    id: 'hero',
    labelEn: 'Table Spread (Hero)',
    labelAr: 'سفرة الطعام (رئيسية)',
    url: heroSpreadImg,
  },
  {
    id: 'shuwa',
    labelEn: 'Omani Lamb Shuwa',
    labelAr: 'شواء لحم عُماني',
    url: shuwaLambImg,
  },
  {
    id: 'kingfish',
    labelEn: 'Grilled Kingfish',
    labelAr: 'كنعد مشوي على الفحم',
    url: kingfishGrillImg,
  },
  {
    id: 'meze',
    labelEn: 'Artisanal Mezze Trio',
    labelAr: 'تشكيلة مقبلات فاخرة',
    url: mezePlatterImg,
  },
  {
    id: 'date-pudding',
    labelEn: 'Sticky Date Pudding',
    labelAr: 'كيكة التمر بالهيل',
    url: datePuddingImg,
  },
  {
    id: 'cardamom-latte',
    labelEn: 'Iced Saffron Cardamom Latte',
    labelAr: 'لاتيه الزعفران والهيل البارد',
    url: cardamomCoffeeImg,
  },
];

export interface ThemePreset {
  id: string;
  nameEn: string;
  nameAr: string;
  theme: ThemeConfig;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'spruce-chalk',
    nameEn: 'Spruce & Chalk',
    nameAr: 'صنوبر وطباشير',
    theme: {
      presetId: 'spruce-chalk',
      mode: 'light',
      primary: '#1d4e42',
      primaryText: '#ffffff',
      accent: '#b3842b',
      background: '#f7f7f5',
      surface: '#ffffff',
      text: '#141413',
      muted: '#5c5c57',
      border: '#e5e4de',
    },
  },
  {
    id: 'midnight-brass',
    nameEn: 'Midnight & Brass',
    nameAr: 'ليلي ونحاسي',
    theme: {
      presetId: 'midnight-brass',
      mode: 'dark',
      primary: '#c99b44',
      primaryText: '#141413',
      accent: '#d9b56c',
      background: '#121316',
      surface: '#1a1c21',
      text: '#f4f4f1',
      muted: '#a1a3aa',
      border: '#2b2e36',
    },
  },
  {
    id: 'cobalt-stone',
    nameEn: 'Coastal Cobalt',
    nameAr: 'أزرق ساحلي',
    theme: {
      presetId: 'cobalt-stone',
      mode: 'light',
      primary: '#1d4ed8',
      primaryText: '#ffffff',
      accent: '#0f766e',
      background: '#f6f7f9',
      surface: '#ffffff',
      text: '#111827',
      muted: '#556070',
      border: '#e2e6ec',
    },
  },
  {
    id: 'sumac-alabaster',
    nameEn: 'Sumac & Alabaster',
    nameAr: 'سماق ومرمر',
    theme: {
      presetId: 'sumac-alabaster',
      mode: 'light',
      primary: '#7c2430',
      primaryText: '#ffffff',
      accent: '#a9713b',
      background: '#f9f8f6',
      surface: '#ffffff',
      text: '#1a1617',
      muted: '#615759',
      border: '#e8e2e0',
    },
  },
  {
    id: 'slate-espresso',
    nameEn: 'Espresso Slate',
    nameAr: 'إسبريسو ورمادي',
    theme: {
      presetId: 'slate-espresso',
      mode: 'dark',
      primary: '#e5e2dc',
      primaryText: '#161614',
      accent: '#9ca88f',
      background: '#161614',
      surface: '#20201d',
      text: '#f5f4f0',
      muted: '#a6a49d',
      border: '#32322d',
    },
  },
];

export const DEFAULT_MENU_CONFIG: MenuConfig = {
  restaurant: {
    nameEn: 'Majan Kitchen',
    nameAr: 'مطبخ مجان',
    taglineEn: 'Wood-fired Gulf kitchen in Muscat',
    taglineAr: 'مطبخ خليجي عصري على الحطب في مسقط',
    descriptionEn:
      'Seasonal plates rooted in Omani spicecraft, open charcoal grilling, and freshly baked sourdough flatbread.',
    descriptionAr:
      'أطباق موسمية متجذرة في البهارات العُمانية الأصيلة، شواء على الفحم الطبيعي، وخبز طازج من فرن الحطب.',
    addressEn: 'Al Mouj Street, Building 14, Muscat',
    addressAr: 'شارع الموج، مبنى ١٤، مسقط',
    hoursEn: 'Daily · 12:30 PM – 11:30 PM',
    hoursAr: 'يومياً · ١٢:٣٠ ظهراً – ١١:٣٠ مساءً',
    whatsappNumber: '+96890000000',
    currencyCode: 'OMR',
    defaultLanguage: 'ar',
    heroImage: heroSpreadImg,
    logoUrl: '',
    publicBaseUrl: '',
  },
  theme: {...THEME_PRESETS[0].theme},
  categories: [
    {id: 'cat-starters', nameEn: 'Starters & Mezze', nameAr: 'المقبلات والمزة', sortOrder: 1},
    {id: 'cat-signatures', nameEn: 'Signature Mains', nameAr: 'الأطباق الرئيسية', sortOrder: 2},
    {id: 'cat-grill', nameEn: 'From the Charcoal', nameAr: 'مشويات الفحم', sortOrder: 3},
    {id: 'cat-desserts', nameEn: 'Sweets & Pastry', nameAr: 'الحلويات', sortOrder: 4},
    {id: 'cat-drinks', nameEn: 'Coffee & Cold Drinks', nameAr: 'القهوة والمشروبات', sortOrder: 5},
  ],
  products: [
    {
      id: 'prod-meze-trio',
      categoryId: 'cat-starters',
      nameEn: 'Artisanal Mezze Trio',
      nameAr: 'تشكيلة المزة الثلاثية',
      descriptionEn:
        'Smoked chickpea hummus, walnut muhammara, and wild za’atar labneh with wood-fired sourdough flatbread.',
      descriptionAr:
        'حمص مدخن بزيت الزيتون، محمرة بالفلفل المشوي والجوز، ولبنة بالزعتر البري مع خبز الحطب الطازج.',
      priceOmr: 3.9,
      image: mezePlatterImg,
      available: true,
      featured: true,
      sortOrder: 1,
    },
    {
      id: 'prod-charred-bread',
      categoryId: 'cat-starters',
      nameEn: 'Truffle & Black Lime Flatbread',
      nameAr: 'خبز الحطب باللومي الأسود والكمأة',
      descriptionEn:
        'Hand-stretched dough blistered in our stone oven with Omani loomi butter and sea salt.',
      descriptionAr:
        'عجينة ممدودة يدوياً ومخبوزة على الحجر مع زبدة اللومي العُماني وملح البحر.',
      priceOmr: 1.85,
      image: '',
      available: true,
      featured: false,
      sortOrder: 2,
    },
    {
      id: 'prod-shuwa-lamb',
      categoryId: 'cat-signatures',
      nameEn: 'Omani Lamb Shuwa',
      nameAr: 'شواء لحم عُماني فاخر',
      descriptionEn:
        '18-hour slow-roasted lamb shoulder over saffron basmati rice, crispy shallots, toasted pine nuts, and pomegranate.',
      descriptionAr:
        'كتف لحم مطهو ببطء ١٨ ساعة على أرز البسمتي بالزعفران، بصل مقرمش، صنوبر محمص وحبات الرمان.',
      priceOmr: 7.5,
      image: shuwaLambImg,
      available: true,
      featured: true,
      sortOrder: 1,
    },
    {
      id: 'prod-chicken-machboos',
      categoryId: 'cat-signatures',
      nameEn: 'Smoked Chicken Machboos',
      nameAr: 'مكبوس دجاج مدخن',
      descriptionEn:
        'Free-range half chicken braised in cardamom, cinnamon, and dried lime with house dakous.',
      descriptionAr:
        'نصف دجاجة بلدي مطهوة بالهيل والقرفة واللومي المجفف مع صلصة الدقوس المنزلية.',
      priceOmr: 4.8,
      image: '',
      available: true,
      featured: false,
      sortOrder: 2,
    },
    {
      id: 'prod-kingfish-grill',
      categoryId: 'cat-grill',
      nameEn: 'Charcoal-Grilled Kingfish',
      nameAr: 'فيليه كنعد مشوي على الفحم',
      descriptionEn:
        'Line-caught Gulf kingfish glazed with herb lemon butter, served beside shaved fennel salad and charred lime.',
      descriptionAr:
        'كنعد طازج مشوي على الفحم مع زبدة الليمون والأعشاب، يُقدم مع سلطة الشمر والليمون المشوي.',
      priceOmr: 6.75,
      image: kingfishGrillImg,
      available: true,
      featured: true,
      sortOrder: 1,
    },
    {
      id: 'prod-lamb-skewers',
      categoryId: 'cat-grill',
      nameEn: 'Sumac Lamb Kofta',
      nameAr: 'كفتة لحم بالسماق',
      descriptionEn:
        'Hand-minced spiced lamb skewers grilled over white oak embers with grilled tomato and herb yogurt.',
      descriptionAr:
        'أسياخ لحم متبلة ومشوية على جمر البلوط مع طماطم مشوية ولبن بالأعشاب.',
      priceOmr: 5.4,
      image: '',
      available: true,
      featured: false,
      sortOrder: 2,
    },
    {
      id: 'prod-date-pudding',
      categoryId: 'cat-desserts',
      nameEn: 'Sticky Date & Cardamom Pudding',
      nameAr: 'كيكة التمر بالهيل والكراميل',
      descriptionEn:
        'Warm Khalas date sponge glazed in cardamom caramel, crushed pistachios, and clotted cream.',
      descriptionAr:
        'كيكة تمر الخلاص الدافئة مع صلصة كراميل الهيل، فستق محمص وكريمة مخفوقة.',
      priceOmr: 2.95,
      image: datePuddingImg,
      available: true,
      featured: true,
      sortOrder: 1,
    },
    {
      id: 'prod-halwa-tart',
      categoryId: 'cat-desserts',
      nameEn: 'Saffron Halwa Custard Tart',
      nameAr: 'تارت الحلوى العُمانية والزعفران',
      descriptionEn:
        'Crisp butter pastry filled with lightly torched Omani halwa cream and rosewater crumble.',
      descriptionAr:
        'عجينة زبدة مقرمشة محشوة بكريمة الحلوى العُمانية بماء الورد والزعفران.',
      priceOmr: 2.6,
      image: '',
      available: true,
      featured: false,
      sortOrder: 2,
    },
    {
      id: 'prod-cardamom-latte',
      categoryId: 'cat-drinks',
      nameEn: 'Iced Saffron Cardamom Latte',
      nameAr: 'لاتيه الزعفران والهيل البارد',
      descriptionEn:
        'Double espresso poured over chilled cardamom saffron milk, served alongside two Omani Khalas dates.',
      descriptionAr:
        'دبل إسبريسو مع حليب بارد منكه بالزعفران والهيل، يُقدم مع تمرتين من الخلاص العُماني.',
      priceOmr: 2.25,
      image: cardamomCoffeeImg,
      available: true,
      featured: true,
      sortOrder: 1,
    },
    {
      id: 'prod-omani-qahwa',
      categoryId: 'cat-drinks',
      nameEn: 'Traditional Omani Qahwa Pot',
      nameAr: 'دلة قهوة عُمانية تقليدية',
      descriptionEn:
        'Lightly roasted Arabic coffee infused with cardamom and rosewater, ideal for sharing.',
      descriptionAr:
        'قهوة عربية محمصة بدرجة خفيفة ومنكهة بالهيل وماء الورد، مناسبة للمشاركة.',
      priceOmr: 1.9,
      image: '',
      available: true,
      featured: false,
      sortOrder: 2,
    },
    {
      id: 'prod-mint-lime',
      categoryId: 'cat-drinks',
      nameEn: 'Loomi & Fresh Mint Cooler',
      nameAr: 'موهيتو اللومي والنعناع الطازج',
      descriptionEn:
        'Crushed fresh mint, tangy black lime reduction, and sparkling mineral water.',
      descriptionAr:
        'نعناع طازج مع خلاصة اللومي الأسود المنعشة ومياه فوارة باردة.',
      priceOmr: 1.65,
      image: '',
      available: true,
      featured: false,
      sortOrder: 3,
    },
  ],
  tables: [
    {id: 'tbl-1', number: 1, labelEn: 'Window', labelAr: 'بجانب النافذة', seats: 2},
    {id: 'tbl-2', number: 2, labelEn: 'Window', labelAr: 'بجانب النافذة', seats: 2},
    {id: 'tbl-3', number: 3, labelEn: 'Main Dining', labelAr: 'الصالة الرئيسية', seats: 4},
    {id: 'tbl-4', number: 4, labelEn: 'Main Dining', labelAr: 'الصالة الرئيسية', seats: 4},
    {id: 'tbl-5', number: 5, labelEn: 'Main Dining', labelAr: 'الصالة الرئيسية', seats: 6},
    {id: 'tbl-6', number: 6, labelEn: 'Terrace', labelAr: 'التراس الخارجي', seats: 4},
    {id: 'tbl-7', number: 7, labelEn: 'Terrace', labelAr: 'التراس الخارجي', seats: 4},
    {id: 'tbl-8', number: 8, labelEn: 'Family Room', labelAr: 'غرفة العائلات', seats: 8},
  ],
  updatedAt: new Date().toISOString(),
};
