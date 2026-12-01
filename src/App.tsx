import {useCallback, useEffect, useState} from 'react';
import type {PresetKey, SavedTemplateEntry, SheetTemplate} from './types/template';
import type {LangCode} from './config/seo';
import {
  detectInitialLanguage,
  getCanonicalUrl,
  updateDocumentSeo,
} from './config/seo';
import {TRANSLATIONS} from './i18n';
import {createPresetTemplate} from './data/presets';
import {exportTemplateCsv, exportTemplateXlsx} from './utils/xlsxExporter';
import {Header} from './components/Header';
import {WorkspaceToolbar} from './components/WorkspaceToolbar';
import {ColumnEditor} from './components/ColumnEditor';
import {LivePreviewGrid} from './components/LivePreviewGrid';
import {SheetBuilderSvg} from './components/SheetBuilderSvg';
import {AdSlot} from './components/AdSlot';
import {AffiliateRecommendations} from './components/AffiliateRecommendations';
import {EditorialSeoGuide} from './components/EditorialSeoGuide';
import {PrintBlueprint} from './components/PrintBlueprint';

const STORAGE_ACTIVE_KEY = 'sheetcue_active_template_v1';
const STORAGE_SAVED_KEY = 'sheetcue_saved_templates_v1';
const STORAGE_LANG_KEY = 'sheetcue_lang';

function encodeTemplateHash(tpl: SheetTemplate): string {
  const json = JSON.stringify(tpl);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeTemplateHash(hash: string): SheetTemplate | null {
  try {
    const prefix = '#tpl=';
    if (!hash.startsWith(prefix)) return null;
    const b64 = hash.slice(prefix.length);
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as SheetTemplate;
    if (isValidTemplate(parsed)) return parsed;
  } catch {
    return null;
  }
  return null;
}

function isValidTemplate(candidate: unknown): candidate is SheetTemplate {
  if (!candidate || typeof candidate !== 'object') return false;
  const tpl = candidate as Partial<SheetTemplate>;
  return (
    typeof tpl.name === 'string' &&
    typeof tpl.sheetName === 'string' &&
    typeof tpl.rowCount === 'number' &&
    Array.isArray(tpl.columns) &&
    tpl.columns.length > 0 &&
    Array.isArray(tpl.sampleRows)
  );
}

function loadInitialTemplate(): SheetTemplate {
  if (typeof window !== 'undefined') {
    const fromHash = decodeTemplateHash(window.location.hash);
    if (fromHash) return fromHash;

    try {
      const stored = window.localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (isValidTemplate(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid localStorage payload
    }
  }
  return createPresetTemplate('budget');
}

function loadSavedTemplates(): SavedTemplateEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SavedTemplateEntry =>
        Boolean(entry && typeof entry.id === 'string' && isValidTemplate(entry.template)),
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [lang, setLang] = useState<LangCode>(() => detectInitialLanguage());
  const [template, setTemplate] = useState<SheetTemplate>(() => loadInitialTemplate());
  const [savedTemplates, setSavedTemplates] = useState<SavedTemplateEntry[]>(() => loadSavedTemplates());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const t = TRANSLATIONS[lang];

  const showStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Synchronize document lang, dir, canonical, hreflang, OG tags, and JSON-LD
  useEffect(() => {
    updateDocumentSeo(lang, {
      title: t.seo.title,
      description: t.seo.description,
      howToName: t.seo.howToName,
      howToSteps: t.seo.howToSteps,
      faqs: t.editorial.faqs,
    });
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang, t]);

  // Persist active template in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ACTIVE_KEY, JSON.stringify(template));
    } catch {
      // Ignore storage quota errors
    }
  }, [template]);

  const handleChangeLang = (nextLang: LangCode) => {
    setLang(nextLang);
    try {
      const url = new URL(window.location.href);
      if (nextLang === 'en') {
        url.searchParams.delete('lang');
      } else {
        url.searchParams.set('lang', nextLang);
      }
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    } catch {
      // Ignore history API issues
    }
  };

  const handleSelectPreset = (preset: PresetKey) => {
    setTemplate(createPresetTemplate(preset));
  };

  const handleCellChange = (rowIndex: number, colId: string, value: string | number) => {
    setTemplate((prev) => {
      const nextRows = [...prev.sampleRows];
      while (nextRows.length <= rowIndex) {
        nextRows.push({});
      }
      nextRows[rowIndex] = {
        ...nextRows[rowIndex],
        [colId]: value,
      };
      return {
        ...prev,
        includeSampleData: true,
        sampleRows: nextRows,
      };
    });
  };

  const handleResetSample = () => {
    const freshPreset = createPresetTemplate(template.preset);
    setTemplate((prev) => ({
      ...prev,
      includeSampleData: true,
      sampleRows: freshPreset.sampleRows,
    }));
  };

  const handleSaveLocal = () => {
    const entry: SavedTemplateEntry = {
      id: `saved_${Date.now().toString(36)}`,
      savedAt: new Date().toISOString(),
      template: JSON.parse(JSON.stringify(template)) as SheetTemplate,
    };
    const next = [entry, ...savedTemplates].slice(0, 20);
    setSavedTemplates(next);
    try {
      window.localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
    showStatus(t.toolbar.savedToast);
  };

  const handleLoadSaved = (entry: SavedTemplateEntry) => {
    setTemplate(JSON.parse(JSON.stringify(entry.template)) as SheetTemplate);
  };

  const handleDeleteSaved = (id: string) => {
    const next = savedTemplates.filter((item) => item.id !== id);
    setSavedTemplates(next);
    try {
      window.localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleExportJson = () => {
    const json = JSON.stringify(template, null, 2);
    const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${template.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'template'}.sheetcue.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (isValidTemplate(parsed)) {
          setTemplate(parsed);
          showStatus(t.toolbar.importedToast);
        } else {
          showStatus(t.toolbar.importErrorToast);
        }
      } catch {
        showStatus(t.toolbar.importErrorToast);
      }
    };
    reader.readAsText(file);
  };

  const handleCopyLink = async () => {
    try {
      const encoded = encodeTemplateHash(template);
      const canonicalShareUrl = `${getCanonicalUrl(lang)}#tpl=${encoded}`;
      await navigator.clipboard.writeText(canonicalShareUrl);
      showStatus(t.toolbar.linkCopied);
    } catch {
      showStatus(t.toolbar.linkCopied);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadXlsx = () => {
    exportTemplateXlsx(template, t.preview.totalLabel);
  };

  const handleDownloadCsv = () => {
    exportTemplateCsv(template, t.preview.totalLabel);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Header t={t} onExportXlsx={handleDownloadXlsx} />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 space-y-6">
        {/* Hero Intro */}
        <section className="no-print max-w-4xl space-y-2">
          <h1
            style={{textWrap: 'balance'}}
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight"
          >
            {t.hero.h1}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            {t.hero.subtitle}
          </p>
          <p className="text-xs font-medium text-[#047857]">{t.hero.trustLine}</p>
        </section>

        {/* Workspace Toolbar */}
        <WorkspaceToolbar
          t={t}
          lang={lang}
          activePreset={template.preset}
          savedTemplates={savedTemplates}
          statusMessage={statusMessage}
          onSelectPreset={handleSelectPreset}
          onChangeLang={handleChangeLang}
          onSaveLocal={handleSaveLocal}
          onLoadSaved={handleLoadSaved}
          onDeleteSaved={handleDeleteSaved}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onCopyLink={handleCopyLink}
          onPrint={handlePrint}
          onDownloadXlsx={handleDownloadXlsx}
          onDownloadCsv={handleDownloadCsv}
        />

        {/* Template & Column Builder */}
        <div className="no-print">
          <ColumnEditor template={template} t={t} onUpdateTemplate={setTemplate} />
        </div>

        {/* Live Spreadsheet Preview */}
        <div className="no-print">
          <LivePreviewGrid
            template={template}
            t={t}
            onCellChange={handleCellChange}
            onResetSample={handleResetSample}
          />
        </div>

        {/* Static SVG Architecture Diagram */}
        <div className="no-print">
          <SheetBuilderSvg template={template} t={t} />
        </div>

        {/* Print-only clean schema specification */}
        <PrintBlueprint template={template} t={t} />

        {/* Media.net Contextual Ad Container 1 (Between tool & editorial/affiliate sections) */}
        <AdSlot slotId="mid-workspace-728x90" label="Advertisement 1" />

        {/* Amazon.es High-Converting Contextual Equipment & Manuals */}
        <AffiliateRecommendations t={t} />

        {/* Practical SEO Editorial Guide & FAQ */}
        <EditorialSeoGuide t={t} />

        {/* Media.net Contextual Ad Container 2 (Bottom of page) */}
        <AdSlot slotId="bottom-editorial-728x90" label="Advertisement 2" />
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mt-8">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 text-xs text-slate-500">
          <span>{t.footer.tagline}</span>
          <span>{t.footer.copyright}</span>
        </div>
      </footer>
    </div>
  );
}
