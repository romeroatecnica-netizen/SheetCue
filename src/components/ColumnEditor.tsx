import {ArrowDown, ArrowUp, Copy, Plus, Trash2} from 'lucide-react';
import type {
  ColumnType,
  FormulaOperation,
  SheetColumn,
  SheetTemplate,
  TotalAggregation,
} from '../types/template';
import type {TranslationBundle} from '../i18n';
import {colIndexToLetter, describeFormulaReadable} from '../utils/formulaEngine';

interface ColumnEditorProps {
  template: SheetTemplate;
  t: TranslationBundle;
  onUpdateTemplate: (updater: (prev: SheetTemplate) => SheetTemplate) => void;
}

const COLUMN_TYPES: ColumnType[] = ['text', 'number', 'currency', 'percent', 'date', 'select'];
const FORMULA_OPS: FormulaOperation[] = ['none', 'multiply', 'subtract', 'add', 'divide', 'percent_of'];
const TOTAL_FNS: TotalAggregation[] = ['none', 'sum', 'average', 'count'];

export function ColumnEditor({template, t, onUpdateTemplate}: ColumnEditorProps) {
  const columns = template.columns;

  const updateColumn = (colId: string, patch: Partial<SheetColumn>) => {
    onUpdateTemplate((prev) => ({
      ...prev,
      columns: prev.columns.map((c) => (c.id === colId ? {...c, ...patch} : c)),
    }));
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= columns.length) return;
    onUpdateTemplate((prev) => {
      const next = [...prev.columns];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return {...prev, columns: next};
    });
  };

  const handleDuplicate = (index: number) => {
    const source = columns[index];
    if (!source) return;
    const newId = `col_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const clone: SheetColumn = {
      ...source,
      id: newId,
      title: `${source.title} (2)`,
      options: source.options ? [...source.options] : undefined,
      formula: source.formula ? {...source.formula} : undefined,
    };
    onUpdateTemplate((prev) => {
      const next = [...prev.columns];
      next.splice(index + 1, 0, clone);
      return {...prev, columns: next};
    });
  };

  const handleRemove = (colId: string) => {
    if (columns.length <= 1) return;
    onUpdateTemplate((prev) => ({
      ...prev,
      columns: prev.columns
        .filter((c) => c.id !== colId)
        .map((c) => {
          if (c.formula && (c.formula.colAId === colId || c.formula.colBId === colId)) {
            return {...c, formula: {op: 'none', colAId: '', colBId: ''}};
          }
          return c;
        }),
    }));
  };

  const handleAddColumn = () => {
    const newId = `col_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const nextLetter = colIndexToLetter(columns.length);
    const newCol: SheetColumn = {
      id: newId,
      title: `Column ${nextLetter}`,
      type: 'number',
      totalFn: 'sum',
    };
    onUpdateTemplate((prev) => ({
      ...prev,
      columns: [...prev.columns, newCol],
    }));
  };

  return (
    <div id="builder" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left panel: Workbook & Sheet Settings */}
      <section className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">{t.settings.heading}</h2>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="tpl-name" className="block text-xs font-medium text-slate-700 mb-1">
              {t.settings.templateName}
            </label>
            <input
              id="tpl-name"
              type="text"
              value={template.name}
              onChange={(e) => onUpdateTemplate((prev) => ({...prev, name: e.target.value}))}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#059669] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sheet-name" className="block text-xs font-medium text-slate-700 mb-1">
                {t.settings.sheetName}
              </label>
              <input
                id="sheet-name"
                type="text"
                maxLength={31}
                value={template.sheetName}
                onChange={(e) => onUpdateTemplate((prev) => ({...prev, sheetName: e.target.value}))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#059669] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="currency-sym" className="block text-xs font-medium text-slate-700 mb-1">
                {t.settings.currencySymbol}
              </label>
              <div className="flex gap-1.5">
                <input
                  id="currency-sym"
                  type="text"
                  maxLength={5}
                  value={template.currencySymbol}
                  onChange={(e) => onUpdateTemplate((prev) => ({...prev, currencySymbol: e.target.value}))}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-[#059669] focus:bg-white focus:outline-none"
                />
                {['€', '$', '£'].map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => onUpdateTemplate((prev) => ({...prev, currencySymbol: sym}))}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-mono cursor-pointer transition-colors ${
                      template.currencySymbol === sym
                        ? 'border-[#059669] bg-emerald-50 text-[#047857] font-semibold'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="row-count" className="text-xs font-medium text-slate-700">
                {t.settings.rowCount}
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#1E40AF]">
                {template.rowCount}
              </span>
            </div>
            <input
              id="row-count"
              type="range"
              min={3}
              max={50}
              value={template.rowCount}
              onChange={(e) =>
                onUpdateTemplate((prev) => ({...prev, rowCount: Number.parseInt(e.target.value, 10) || 8}))
              }
              className="w-full accent-[#059669] cursor-pointer"
            />
          </div>

          <div className="space-y-2.5 pt-1 border-t border-slate-100">
            <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-700">
              <input
                type="checkbox"
                checked={template.includeTotalsRow}
                onChange={(e) => onUpdateTemplate((prev) => ({...prev, includeTotalsRow: e.target.checked}))}
                className="h-4 w-4 rounded border-slate-300 accent-[#059669]"
              />
              <span>{t.settings.includeTotals}</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-700">
              <input
                type="checkbox"
                checked={template.includeSampleData}
                onChange={(e) => onUpdateTemplate((prev) => ({...prev, includeSampleData: e.target.checked}))}
                className="h-4 w-4 rounded border-slate-300 accent-[#059669]"
              />
              <span>{t.settings.includeSample}</span>
            </label>
          </div>

          <div className="pt-1 border-t border-slate-100">
            <label htmlFor="tpl-notes" className="block text-xs font-medium text-slate-700 mb-1">
              {t.settings.notesLabel}
            </label>
            <textarea
              id="tpl-notes"
              rows={3}
              value={template.notes}
              placeholder={t.settings.notesPlaceholder}
              onChange={(e) => onUpdateTemplate((prev) => ({...prev, notes: e.target.value}))}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-[#059669] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Right panel: Column Definitions, Formula Builder & Dropdown Validation */}
      <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t.columnsEditor.heading}</h2>
          </div>
          <button
            type="button"
            onClick={handleAddColumn}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E40AF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.columnsEditor.addColumn}</span>
          </button>
        </div>

        <div className="divide-y divide-slate-200">
          {columns.map((col, idx) => {
            const letter = colIndexToLetter(idx);
            const formulaText = describeFormulaReadable(col.formula, columns);
            const otherCols = columns.filter((c) => c.id !== col.id);
            const activeOp = col.formula?.op ?? 'none';

            return (
              <div key={col.id} className="py-4 first:pt-4 last:pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 text-xs">
                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded bg-slate-900 px-1.5 font-mono text-xs font-semibold tabular-nums text-white">
                      {letter}
                    </span>
                    <span className="font-semibold text-slate-900">{col.title || `Column ${letter}`}</span>
                    {formulaText ? (
                      <span className="font-mono text-xs font-medium text-[#D97706]">
                        · {formulaText}
                      </span>
                    ) : (
                      <span className="text-slate-500">· {t.colTypes[col.type]}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      title={t.columnsEditor.moveUp}
                      aria-label={t.columnsEditor.moveUp}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === columns.length - 1}
                      title={t.columnsEditor.moveDown}
                      aria-label={t.columnsEditor.moveDown}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(idx)}
                      title={t.columnsEditor.duplicate}
                      aria-label={t.columnsEditor.duplicate}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(col.id)}
                      disabled={columns.length <= 1}
                      title={t.columnsEditor.remove}
                      aria-label={t.columnsEditor.remove}
                      className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {t.columnsEditor.colTitle}
                    </label>
                    <input
                      type="text"
                      value={col.title}
                      onChange={(e) => updateColumn(col.id, {title: e.target.value})}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#059669] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {t.columnsEditor.colType}
                    </label>
                    <select
                      value={col.type}
                      onChange={(e) => {
                        const nextType = e.target.value as ColumnType;
                        updateColumn(col.id, {
                          type: nextType,
                          options:
                            nextType === 'select' && (!col.options || col.options.length === 0)
                              ? ['Option 1', 'Option 2', 'Option 3']
                              : col.options,
                        });
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#059669] focus:bg-white focus:outline-none"
                    >
                      {COLUMN_TYPES.map((ct) => (
                        <option key={ct} value={ct}>
                          {t.colTypes[ct]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {t.columnsEditor.rowFormula}
                    </label>
                    <select
                      value={activeOp}
                      onChange={(e) => {
                        const nextOp = e.target.value as FormulaOperation;
                        if (nextOp === 'none') {
                          updateColumn(col.id, {formula: {op: 'none', colAId: '', colBId: ''}});
                        } else {
                          const defaultA = col.formula?.colAId && col.formula.colAId !== col.id ? col.formula.colAId : (otherCols[0]?.id ?? '');
                          const defaultB = col.formula?.colBId && col.formula.colBId !== col.id ? col.formula.colBId : (otherCols[1]?.id ?? otherCols[0]?.id ?? '');
                          updateColumn(col.id, {
                            formula: {op: nextOp, colAId: defaultA, colBId: defaultB},
                          });
                        }
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#D97706] focus:bg-white focus:outline-none"
                    >
                      {FORMULA_OPS.map((op) => (
                        <option key={op} value={op}>
                          {t.formulaOps[op]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {t.columnsEditor.totalAgg}
                    </label>
                    <select
                      value={col.totalFn}
                      onChange={(e) => updateColumn(col.id, {totalFn: e.target.value as TotalAggregation})}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#059669] focus:bg-white focus:outline-none"
                    >
                      {TOTAL_FNS.map((fn) => (
                        <option key={fn} value={fn}>
                          {t.totalFns[fn]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Formula Operand Selectors when active */}
                {activeOp !== 'none' && otherCols.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 rounded-lg bg-amber-50/60 border border-amber-200/80 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-amber-900 whitespace-nowrap">
                        {t.columnsEditor.colA}:
                      </span>
                      <select
                        value={col.formula?.colAId ?? ''}
                        onChange={(e) =>
                          updateColumn(col.id, {
                            formula: {
                              op: activeOp,
                              colAId: e.target.value,
                              colBId: col.formula?.colBId ?? '',
                            },
                          })
                        }
                        className="w-full rounded border border-amber-200 bg-white px-2 py-1 text-xs text-slate-900"
                      >
                        {otherCols.map((oc) => {
                          const oIdx = columns.findIndex((x) => x.id === oc.id);
                          return (
                            <option key={oc.id} value={oc.id}>
                              {colIndexToLetter(oIdx)} — {oc.title}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-amber-900 whitespace-nowrap">
                        {t.columnsEditor.colB}:
                      </span>
                      <select
                        value={col.formula?.colBId ?? ''}
                        onChange={(e) =>
                          updateColumn(col.id, {
                            formula: {
                              op: activeOp,
                              colAId: col.formula?.colAId ?? '',
                              colBId: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded border border-amber-200 bg-white px-2 py-1 text-xs text-slate-900"
                      >
                        {otherCols.map((oc) => {
                          const oIdx = columns.findIndex((x) => x.id === oc.id);
                          return (
                            <option key={oc.id} value={oc.id}>
                              {colIndexToLetter(oIdx)} — {oc.title}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                )}

                {/* Dropdown Options Input when type === 'select' */}
                {col.type === 'select' && (
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-medium text-slate-600">
                        {t.columnsEditor.dropdownOptions}
                      </label>
                      <span className="text-[11px] text-slate-500">{t.columnsEditor.dropdownHint}</span>
                    </div>
                    <input
                      type="text"
                      value={(col.options ?? []).join(', ')}
                      onChange={(e) =>
                        updateColumn(col.id, {
                          options: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#059669] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
