export const CANONICAL_ORIGIN = 'https://sheetcue.bastelar.com';

export const SUPPORTED_LANGS = ['en', 'es', 'fr', 'de', 'pt', 'ar', 'hi', 'ru', 'zh', 'ja'] as const;
export type LangCode = (typeof SUPPORTED_LANGS)[number];

export interface LanguageOption {
  code: LangCode;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {code: 'en', nativeName: 'English', dir: 'ltr'},
  {code: 'es', nativeName: 'Español', dir: 'ltr'},
  {code: 'fr', nativeName: 'Français', dir: 'ltr'},
  {code: 'de', nativeName: 'Deutsch', dir: 'ltr'},
  {code: 'pt', nativeName: 'Português', dir: 'ltr'},
  {code: 'ar', nativeName: 'العربية', dir: 'rtl'},
  {code: 'hi', nativeName: 'हिन्दी', dir: 'ltr'},
  {code: 'ru', nativeName: 'Русский', dir: 'ltr'},
  {code: 'zh', nativeName: '中文', dir: 'ltr'},
  {code: 'ja', nativeName: '日本語', dir: 'ltr'},
];

export function isSupportedLang(value: string | null | undefined): value is LangCode {
  return Boolean(value && (SUPPORTED_LANGS as readonly string[]).includes(value));
}

export function getCanonicalUrl(lang: LangCode): string {
  return lang === 'en' ? `${CANONICAL_ORIGIN}/` : `${CANONICAL_ORIGIN}/?lang=${lang}`;
}

export function detectInitialLanguage(): LangCode {
  if (typeof window === 'undefined') return 'en';

  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang')?.toLowerCase();
  if (isSupportedLang(urlLang)) {
    return urlLang;
  }

  try {
    const stored = window.localStorage.getItem('sheetcue_lang');
    if (isSupportedLang(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }

  const navLangs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of navLangs) {
    const base = raw?.toLowerCase().split('-')[0];
    if (isSupportedLang(base)) {
      return base;
    }
  }

  return 'en';
}

export interface SeoFaqItem {
  q: string;
  a: string;
}

export interface SeoSchemaPayload {
  title: string;
  description: string;
  howToName: string;
  howToSteps: string[];
  faqs: SeoFaqItem[];
}

export function updateDocumentSeo(lang: LangCode, payload: SeoSchemaPayload): void {
  if (typeof document === 'undefined') return;

  const langMeta = LANGUAGE_OPTIONS.find((item) => item.code === lang) ?? LANGUAGE_OPTIONS[0];
  const canonicalUrl = getCanonicalUrl(lang);

  document.documentElement.lang = lang;
  document.documentElement.dir = langMeta.dir;
  document.title = payload.title;

  const setMeta = (selector: string, attrName: string, attrValue: string, content: string) => {
    let el = document.head.querySelector<HTMLMetaElement>(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrValue);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', 'name', 'description', payload.description);
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMeta('meta[property="og:title"]', 'property', 'og:title', payload.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', payload.description);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', payload.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', payload.description);

  let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalUrl);

  const ensureAlternate = (hreflang: string, href: string) => {
    let link = document.head.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${hreflang}"]`);
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'alternate');
      link.setAttribute('hreflang', hreflang);
      document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  };

  ensureAlternate('x-default', getCanonicalUrl('en'));
  for (const code of SUPPORTED_LANGS) {
    ensureAlternate(code, getCanonicalUrl(code));
  }

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'SheetCue',
        url: canonicalUrl,
        inLanguage: lang,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'All',
        browserRequirements: 'Requires JavaScript',
        description: payload.description,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        featureList: [
          'Custom Excel column builder',
          'Row-level dynamic Excel formulas',
          'SUM, AVERAGE, and COUNTA summary rows',
          'Native Excel dropdown data validation',
          'Direct .xlsx and .csv client-side export',
        ],
      },
      {
        '@type': 'HowTo',
        name: payload.howToName,
        inLanguage: lang,
        step: payload.howToSteps.map((text, index) => ({
          '@type': 'HowToStep',
          position: index + 1,
          name: text,
          text,
        })),
      },
      {
        '@type': 'FAQPage',
        inLanguage: lang,
        mainEntity: payload.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      },
    ],
  };

  let ldScript = document.head.querySelector<HTMLScriptElement>('script#sheetcue-jsonld');
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.type = 'application/ld+json';
    ldScript.id = 'sheetcue-jsonld';
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = JSON.stringify(graph);
}
