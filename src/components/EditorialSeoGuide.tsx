import {useState} from 'react';
import {ChevronDown} from 'lucide-react';
import type {TranslationBundle} from '../i18n';

interface EditorialSeoGuideProps {
  t: TranslationBundle;
}

export function EditorialSeoGuide({t}: EditorialSeoGuideProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <section
      id="guide"
      aria-labelledby="editorial-heading"
      className="no-print rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-8"
    >
      <div className="max-w-3xl">
        <h2 id="editorial-heading" className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          {t.editorial.heading}
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">{t.editorial.lead}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {t.editorial.sections.map((section) => (
          <article key={section.title} className="space-y-2 border-t border-slate-200 pt-4">
            <h3 className="text-sm sm:text-base font-semibold text-slate-900">{section.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{section.body}</p>
          </article>
        ))}
      </div>

      <div className="border-t border-slate-200 pt-6">
        <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-4">
          {t.editorial.faqHeading}
        </h3>
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {t.editorial.faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.q} className="bg-white">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-start text-sm font-medium text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-4 py-3 text-xs text-slate-700 leading-relaxed">
        {t.editorial.privacyNotice}
      </div>
    </section>
  );
}
