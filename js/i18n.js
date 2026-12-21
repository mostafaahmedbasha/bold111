/* BOLD — Arabic (default) and English strings, one dictionary, one renderer. */
import { store } from './store.js';

const DICT = {
  ar: {
    'a11y.skip': 'تخطَّ إلى المحتوى',
    'a11y.menu': 'القائمة',
    'a11y.search': 'بحث',
    'a11y.wishlist': 'المفضلة',
    'a11y.cart': 'السلة',
    'a11y.lang': 'English',
    'a11y.theme': 'تبديل الوضع',
    'a11y.close': 'إغلاق',
    'a11y.whatsapp': 'تواصل واتساب',
    'a11y.bottomNav': 'التنقل السفلي',
    'a11y.filters': 'الفلاتر',
    'a11y.sizeFilter': 'المقاس',
    'a11y.availFilter': 'التوفر',
    'a11y.sort': 'الترتيب',
    'a11y.results': 'نتائج البحث',
    'a11y.gallery': 'صور المنتج',
    'a11y.remove': 'حذف من السلة',

    'brand.tagline': 'علامة ملابس',
    'nav.home': 'الرئيسية',
    'nav.shop': 'المتجر',
    'nav.about': 'من نحن',
    'nav.shipping': 'الشحن والاستبدال',
    'nav.returns': 'الاسترجاع',
    'nav.contact': 'تواصل معنا',
    'nav.search': 'بحث',
    'nav.wishlist': 'المفضلة',
    'nav.cart': 'السلة',

    'home.categories': 'تسوق حسب النوع',
    'home.categoriesNote': '٤ أنواع',
    'home.products': 'كل الهوديز',
    'home.wishlist': 'المفضلة',
    'home.wishlistNote': 'القطع اللي حفظتها',

    'filter.all': 'الكل',
    'filter.new': 'جديد',
    'filter.availAll': 'كل المتاح',
    'filter.availIn': 'متوفر',
    'filter.availOut': 'خلص',
    'filter.allSizes': 'كل المقاسات',
    'filter.open': 'ترتيب وفلترة',
    'filter.done': 'تم',
    'filter.size': 'المقاس',
    'filter.avail': 'التوفر',
    'filter.sort': 'الترتيب',
    'filter.count': '{n} قطعة',
    'filter.countOne': 'قطعة واحدة',

    'sort.featured': 'الأكثر رواجًا',
    'sort.new': 'الأحدث',
    'sort.priceAsc': 'السعر: الأقل أولًا',
    'sort.priceDesc': 'السعر: الأعلى أولًا',

    'cat.oversized': 'أوفر سايز',
    'cat.boxy': 'بوكسي',
    'cat.zip': 'زيب',
    'cat.classic': 'كلاسيك',

    'card.new': 'جديد',
    'card.soldOut': 'خلص',
    'card.add': 'أضف للسلة',
    'card.quick': 'اختار المقاس',
    'card.outNote': 'القطعة دي خلصت — كلّمنا على واتساب لو عايزها لما ترجع.',
    'card.someOut': 'بعض المقاسات خلصت',

    'cart.title': 'السلة',
    'cart.empty': 'السلة فاضية.',
    'cart.emptyCta': 'اتفرج على الهوديز',
    'cart.subtotal': 'الإجمالي الفرعي',
    'cart.shipping': 'الشحن',
    'cart.free': 'مجاني',
    'cart.total': 'الإجمالي',
    'cart.checkout': 'اطلب على واتساب',
    'cart.remove': 'حذف',
    'cart.qty': 'الكمية',
    'cart.codNote': 'الدفع عند الاستلام. الشحن بيظهر في رسالة الواتساب قبل التأكيد.',
    'cart.continue': 'كمّل تسوق',
    'cart.freeLeft': 'باقي {amount} وتوصلك مجانًا',
    'cart.freeDone': 'شحنك مجاني',
    'cart.items': '{n} قطعة',

    'search.placeholder': 'دوّر على هودي، لون، مقاس…',
    'search.recent': 'آخر البحث',
    'search.clear': 'مسح',
    'search.noResults': 'مفيش نتايج لـ «{q}».',
    'search.viewAll': 'شوف كل النتايج ({n})',
    'search.waHelp': 'مش لاقي اللي بتدور عليه؟ ابعتلنا على واتساب وإحنا نساعدك.',
    'search.resultsLabel': 'نتايج البحث',

    'product.color': 'اللون',
    'product.size': 'المقاس',
    'product.pickSize': 'اختار مقاسك',
    'product.add': 'أضف للسلة',
    'product.sizeHelp': 'محتاج مساعدة في المقاس؟',
    'product.cod': 'الدفع عند الاستلام — الشحن ٢-٤ أيام عمل',
    'product.details': 'التفاصيل والخامة',
    'product.sizeChart': 'جدول المقاسات',
    'product.care': 'العناية بالقطعة',
    'product.shipping': 'الشحن والاستبدال',
    'product.related': 'ممكن يعجبك كمان',
    'product.soldOut': 'خلص',
    'product.notFound': 'المنتج ده مش موجود.',
    'product.back': 'رجوع للمتجر',
    'product.pickSizeFirst': 'اختار المقاس الأول',
    'product.added': 'اتضافت للسلة',
    'product.sizeUnavailable': 'المقاس ده خلص',
    'product.fabric': 'الخامة',
    'product.fit': 'القَصّة',
    'product.careText': 'اغسل على ٣٠° وبالمقلوب. ممنوع الكلور. مكواة على حرارة منخفضة من غير بخار على الطبعة.',
    'product.shippingText': 'الشحن ٢-٤ أيام عمل لكل المحافظات. الدفع عند الاستلام. الاستبدال خلال ١٤ يوم بشرط إن التاج لسه موجود.',
    'product.sizes': 'المقاسات',
    'product.colors': 'الألوان',

    'wishlist.empty': 'مفيش قطع في المفضلة لسه.',
    'wishlist.note': 'دوس على القلب في أي قطعة وهتلاقيها هنا.',

    'toast.wishAdded': 'اتضافت للمفضلة',
    'toast.wishRemoved': 'اتشالت من المفضلة',
    'toast.added': 'اتضافت للسلة',
    'toast.removed': 'اتشالت من السلة',
    'toast.lang': 'اللغة اتغيرت',

    'footer.rights': 'BOLD — جميع الحقوق محفوظة',
    'footer.madeIn': 'مصمّم ومصنوع في مصر',
    'pages.updated': 'آخر تحديث',
    'pages.notFound': 'الصفحة دي مش موجودة.',
    'pages.back': 'رجوع للرئيسية',
    'cta.whatsapp': 'تواصل واتساب',
    'unit.egp': 'ج.م',
    'misc.loading': 'بيتحمّل…',
    'misc.error': 'حصلت مشكلة في التحميل. جرّب تحدّث الصفحة.',
    'misc.offline': 'محتاج نت عشان تشوف المنتجات.'
  },

  en: {
    'a11y.skip': 'Skip to content',
    'a11y.menu': 'Menu',
    'a11y.search': 'Search',
    'a11y.wishlist': 'Wishlist',
    'a11y.cart': 'Cart',
    'a11y.lang': 'العربية',
    'a11y.theme': 'Toggle theme',
    'a11y.close': 'Close',
    'a11y.whatsapp': 'Chat on WhatsApp',
    'a11y.bottomNav': 'Bottom navigation',
    'a11y.filters': 'Filters',
    'a11y.sizeFilter': 'Size',
    'a11y.availFilter': 'Availability',
    'a11y.sort': 'Sort',
    'a11y.results': 'Search results',
    'a11y.gallery': 'Product images',
    'a11y.remove': 'Remove from cart',

    'brand.tagline': 'Clothing Brand',
    'nav.home': 'Home',
    'nav.shop': 'Shop',
    'nav.about': 'About',
    'nav.shipping': 'Shipping',
    'nav.returns': 'Returns',
    'nav.contact': 'Contact',
    'nav.search': 'Search',
    'nav.wishlist': 'Wishlist',
    'nav.cart': 'Cart',

    'home.categories': 'Shop by Category',
    'home.categoriesNote': '4 types',
    'home.products': 'All Hoodies',
    'home.wishlist': 'Wishlist',
    'home.wishlistNote': 'Pieces you saved',

    'filter.all': 'All',
    'filter.new': 'New',
    'filter.availAll': 'All',
    'filter.availIn': 'In stock',
    'filter.availOut': 'Sold out',
    'filter.allSizes': 'All sizes',
    'filter.open': 'Sort & filter',
    'filter.done': 'Done',
    'filter.size': 'Size',
    'filter.avail': 'Availability',
    'filter.sort': 'Sort',
    'filter.count': '{n} items',
    'filter.countOne': '1 item',

    'sort.featured': 'Featured',
    'sort.new': 'Newest',
    'sort.priceAsc': 'Price: low to high',
    'sort.priceDesc': 'Price: high to low',

    'cat.oversized': 'Oversized',
    'cat.boxy': 'Boxy',
    'cat.zip': 'Zip',
    'cat.classic': 'Classic',

    'card.new': 'New',
    'card.soldOut': 'Sold out',
    'card.add': 'Add to cart',
    'card.quick': 'Pick size',
    'card.outNote': 'This piece is sold out — message us on WhatsApp to hear when it is back.',
    'card.someOut': 'Some sizes sold out',

    'cart.title': 'Cart',
    'cart.empty': 'Your cart is empty.',
    'cart.emptyCta': 'Browse hoodies',
    'cart.subtotal': 'Subtotal',
    'cart.shipping': 'Shipping',
    'cart.free': 'Free',
    'cart.total': 'Total',
    'cart.checkout': 'Order on WhatsApp',
    'cart.remove': 'Remove',
    'cart.qty': 'Quantity',
    'cart.codNote': 'Cash on delivery. Shipping is confirmed in the WhatsApp message before you pay.',
    'cart.continue': 'Continue shopping',
    'cart.freeLeft': '{amount} away from free shipping',
    'cart.freeDone': 'You have free shipping',
    'cart.items': '{n} items',

    'search.placeholder': 'Search hoodies, colours, sizes…',
    'search.recent': 'Recent searches',
    'search.clear': 'Clear',
    'search.noResults': 'No results for “{q}”.',
    'search.viewAll': 'View all results ({n})',
    'search.waHelp': 'Cannot find what you want? Message us on WhatsApp and we will help.',
    'search.resultsLabel': 'Search results',

    'product.color': 'Colour',
    'product.size': 'Size',
    'product.pickSize': 'Pick your size',
    'product.add': 'Add to cart',
    'product.sizeHelp': 'Need help with sizing?',
    'product.cod': 'Cash on delivery — ships in 2-4 working days',
    'product.details': 'Details & fabric',
    'product.sizeChart': 'Size chart',
    'product.care': 'Care',
    'product.shipping': 'Shipping & returns',
    'product.related': 'You may also like',
    'product.soldOut': 'Sold out',
    'product.notFound': 'This product does not exist.',
    'product.back': 'Back to shop',
    'product.pickSizeFirst': 'Pick a size first',
    'product.added': 'Added to cart',
    'product.sizeUnavailable': 'That size is sold out',
    'product.fabric': 'Fabric',
    'product.fit': 'Fit',
    'product.careText': 'Wash at 30° inside out. No bleach. Iron on low, no steam over the print.',
    'product.shippingText': 'Shipping in 2-4 working days across Egypt. Cash on delivery. Exchanges within 14 days with the tag still attached.',
    'product.sizes': 'Sizes',
    'product.colors': 'Colours',

    'wishlist.empty': 'Nothing saved yet.',
    'wishlist.note': 'Tap the heart on any piece and it lands here.',

    'toast.wishAdded': 'Saved to wishlist',
    'toast.wishRemoved': 'Removed from wishlist',
    'toast.added': 'Added to cart',
    'toast.removed': 'Removed from cart',
    'toast.lang': 'Language changed',

    'footer.rights': 'BOLD — All rights reserved',
    'footer.madeIn': 'Designed and made in Egypt',
    'pages.updated': 'Last updated',
    'pages.notFound': 'That page does not exist.',
    'pages.back': 'Back home',
    'cta.whatsapp': 'Chat on WhatsApp',
    'unit.egp': 'EGP',
    'misc.loading': 'Loading…',
    'misc.error': 'Something went wrong loading the store. Try refreshing.',
    'misc.offline': 'You need a connection to see the products.'
  }
};

export function getLang() {
  const saved = store.get().lang;
  if (saved === 'ar' || saved === 'en') return saved;
  const html = document.documentElement.lang;
  return html === 'en' ? 'en' : 'ar';
}

export function setLang(lang) {
  store.set({ lang: lang === 'en' ? 'en' : 'ar' });
}

/** Translate a key, with {placeholders}. */
export function t(key, vars) {
  const lang = getLang();
  let str = (DICT[lang] && DICT[lang][key]) || (DICT.ar && DICT.ar[key]) || key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) str = str.split(`{${k}}`).join(String(v));
  }
  return str;
}

/** Pick the current language from an {ar, en} object, falling back either way. */
export function pick(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  const lang = getLang();
  return obj[lang] || obj.ar || obj.en || '';
}

/** 570 -> "570 ج.م" / "570 EGP" */
export function money(amount) {
  const n = Math.round(Number(amount) || 0);
  return `${n.toLocaleString('en-US')} ${t('unit.egp')}`;
}

export function categoryName(id) {
  return t(`cat.${id}`);
}

/** Apply every data-i18n binding under root, then flip lang/dir on <html>. */
export function applyStatic(root = document) {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const value = t(key);
    if (value) el.textContent = value;
  });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
  });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
  });

  const langBtn = document.getElementById('langBtn');
  if (langBtn) langBtn.textContent = lang === 'ar' ? 'EN' : 'ع';
  store.emit('lang:changed', { lang });
}

export function initI18n() {
  applyStatic();
  store.subscribe((state, changed) => {
    if (changed.includes('lang')) applyStatic();
  });
}
