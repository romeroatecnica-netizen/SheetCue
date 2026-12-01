import {useRef, useState} from 'react';
import {
  Bookmark,
  Check,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Link2,
  Printer,
  Trash2,
  Upload,
} from 'lucide-react';
import type {PresetKey, SavedTemplateEntry, SheetTemplate} from '../types/template';
import type {LangCode} from '../config/seo';
import {LANGUAGE_OPTIONS} from '../config/seo';
import type {TranslationBundle} from '../i18n';
import {PRESET_KEYS} from '../data/presets';

interface WorkspaceToolbarProps {
  t: TranslationBundle;
  lang: LangCode;
  activePreset: PresetKey;
  savedTemplates: SavedTemplateEntry[];
  statusMessage: string | null;
  onSelectPreset: (preset: PresetKey) => void;
  onChangeLang: (lang: LangCode) => void;
  onSaveLocal: () => void;
  onLoadSaved: (entry: SavedTemplateEntry) => void;
  onDeleteSaved: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onCopyLink: () => void;
  onPrint: () => void;
  onDownloadXlsx: () => void;
  onDownloadCsv: () => void;
}

export function WorkspaceToolbar({
  t,
  lang,
  activePreset,
  savedTemplates,
  statusMessage,
  onSelectPreset,
  onChangeLang,
  onSaveLocal,
  onLoadSaved,
  onDeleteSaved,
  onExportJson,
  onImportJson,
  onCopyLink,
  onPrint,
  onDownloadXlsx,
  onDownloadCsv,
}: WorkspaceToolbarProps) {
  const [savedMenuOpen, setSavedMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section className="no-print rounded-xl border border-slate-200 bg-white p-4 space-y-4">
      {/* Row 1: Presets + Language Selector */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2 min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-xs font-medium text-slate-500">{t.toolbar.presetLabel}</span>
            <span className="text-xs text-slate-400" aria-hidden="true">·</span>
            <span className="text-xs font-medium text-[#047857]">
              {t.presets[activePreset].shortDesc}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_KEYS.map((key) => {
              const isActive = activePreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectPreset(key)}
                  title={t.presets[key].shortDesc}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#059669] bg-emerald-50 text-[#047857] font-semibold'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {t.presets[key].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 shrink-0">
          <label htmlFor="lang-select" className="text-xs font-medium text-slate-500">
            {t.toolbar.languageLabel}
          </label>
          <select
            id="lang-select"
            value={lang}
            onChange={(e) => onChangeLang(e.target.value as LangCode)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#059669] focus:bg-white focus:outline-none cursor-pointer"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.nativeName} ({opt.code.toUpperCase()})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: Persistence, Sharing, Print & Primary Exports */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2 relative">
          <button
            type="button"
            onClick={onSaveLocal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="h-3.5 w-3.5 text-[#1E40AF]" aria-hidden="true" />
            <span>{t.toolbar.saveLocal}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setSavedMenuOpen((v) => !v)}
              aria-expanded={savedMenuOpen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>
                {t.toolbar.savedList} ({savedTemplates.length})
              </span>
            </button>

            {savedMenuOpen && (
              <div className="absolute start-0 top-full z-20 mt-1.5 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                {savedTemplates.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">{t.toolbar.savedEmpty}</p>
                ) : (
                  <ul className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                    {savedTemplates.map((entry) => (
                      <li key={entry.id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900">{entry.template.name}</p>
                          <p className="text-[11px] font-mono text-slate-400">
                            {entry.template.columns.length} cols · {new Date(entry.savedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadSaved(entry);
                              setSavedMenuOpen(false);
                            }}
                            className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-[#047857] hover:bg-emerald-50 cursor-pointer"
                          >
                            {t.toolbar.loadBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSaved(entry.id)}
                            aria-label={t.toolbar.deleteBtn}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>{t.toolbar.exportJson}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>{t.toolbar.importJson}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportJson(file);
                e.target.value = '';
              }
            }}
          />

          <button
            type="button"
            onClick={onCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>{t.toolbar.copyLink}</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>{t.toolbar.printBlueprint}</span>
          </button>

          {statusMessage && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#047857]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{statusMessage}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.toolbar.downloadCsv}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadXlsx}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>{t.toolbar.downloadXlsx}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
