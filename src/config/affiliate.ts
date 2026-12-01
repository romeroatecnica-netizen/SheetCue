export const AMAZON_AFFILIATE_TAG = 'bastelar-21';
export const AMAZON_BASE_URL = 'https://www.amazon.es';

export function buildAmazonEsUrl(queryOrUrl: string): string {
  const trimmed = queryOrUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      parsed.protocol = 'https:';
      parsed.hostname = 'www.amazon.es';
      parsed.searchParams.set('tag', AMAZON_AFFILIATE_TAG);
      return parsed.toString();
    } catch {
      // Fallback to search query if URL parsing fails
    }
  }

  const searchUrl = new URL('/s', AMAZON_BASE_URL);
  searchUrl.searchParams.set('k', trimmed);
  searchUrl.searchParams.set('tag', AMAZON_AFFILIATE_TAG);
  return searchUrl.toString();
}

export interface AffiliateProductItem {
  id: 'mouse' | 'keyboard' | 'handbook' | 'ledger';
  imagePath: string;
  priceEur: string;
  searchQuery: string;
}

export const AFFILIATE_PRODUCTS: AffiliateProductItem[] = [
  {
    id: 'mouse',
    imagePath: '/src/assets/images/product_ergonomic_mouse_1796130754180.jpg',
    priceEur: '~89,99 €',
    searchQuery: 'Logitech MX Master 3S raton ergonomico inalambrico',
  },
  {
    id: 'keyboard',
    imagePath: '/src/assets/images/product_numpad_keyboard_1796130754024.jpg',
    priceEur: '~24,90 €',
    searchQuery: 'teclado oficina teclado numerico dedicado español',
  },
  {
    id: 'handbook',
    imagePath: '/src/assets/images/product_excel_handbook_1796130754568.jpg',
    priceEur: '~29,95 €',
    searchQuery: 'libro excel avanzado formulas tablas dinamicas analisis datos',
  },
  {
    id: 'ledger',
    imagePath: '/src/assets/images/product_ledger_notebook_1796130754711.jpg',
    priceEur: '~14,50 €',
    searchQuery: 'cuaderno contabilidad planificacion financiera tapa dura',
  },
];
