import {ExternalLink, ShoppingBag} from 'lucide-react';
import {AFFILIATE_PRODUCTS, buildAmazonEsUrl} from '../config/affiliate';
import type {TranslationBundle} from '../i18n';

interface AffiliateRecommendationsProps {
  t: TranslationBundle;
}

export function AffiliateRecommendations({t}: AffiliateRecommendationsProps) {
  return (
    <section
      aria-labelledby="affiliate-heading"
      className="no-print rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <h2 id="affiliate-heading" className="text-base font-semibold text-slate-900">
            {t.affiliate.heading}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">{t.affiliate.subheading}</p>
        </div>
        <span className="text-xs text-slate-500">Amazon.es</span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {AFFILIATE_PRODUCTS.map((item) => {
          const copy = t.affiliate.products[item.id];
          const href = buildAmazonEsUrl(item.searchQuery);

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] overflow-hidden"
            >
              <div>
                <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden border-b border-slate-200">
                  <img
                    src={item.imagePath}
                    alt={copy.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      const target = e.currentTarget;
                      target.style.display = 'none';
                      const fallback = target.nextElementSibling as HTMLElement | null;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                  />
                  <div
                    style={{display: 'none'}}
                    className="h-full w-full items-center justify-center bg-slate-100 text-slate-400"
                  >
                    <ShoppingBag className="h-8 w-8" aria-hidden="true" />
                  </div>
                </div>

                <div className="p-3.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>{copy.category}</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {item.priceEur}
                    </span>
                  </div>

                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900 leading-snug">
                    {copy.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{copy.note}</p>
                </div>
              </div>

              <div className="px-3.5 pb-3.5 pt-1 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {t.affiliate.priceNote} {item.priceEur}
                </span>
                <a
                  href={href}
                  target="_blank"
                  rel="sponsored nofollow noopener"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E40AF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{t.affiliate.viewOnAmazon}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      <p className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
        {t.affiliate.disclosure}
      </p>
    </section>
  );
}
