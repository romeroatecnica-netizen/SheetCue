import {RotateCcw} from 'lucide-react';
import type {SheetTemplate} from '../types/template';
import type {TranslationBundle} from '../i18n';
import {
  buildExcelRowFormula,
  buildExcelTotalFormula,
  colIndexToLetter,
  describeFormulaReadable,
  evaluateRowCells,
  evaluateTotalsRow,
  formatCellDisplay,
} from '../utils/formulaEngine';

interface LivePreviewGridProps {
  template: SheetTemplate;
  t: TranslationBundle;
  onCellChange: (rowIndex: number, colId: string, value: string | number) => void;
  onResetSample: () => void;
}

export function LivePreviewGrid({
  template,
  t,
  onCellChange,
  onResetSample,
}: LivePreviewGridProps) {
  const columns = template.columns;
  const previewRowsCount = Math.min(template.rowCount, 12);

  if (columns.length === 0) {
    return (
      <section id="preview" className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
        {t.preview.emptyTableHint}
      </section>
    );
  }

  const rowsArray = Array.from({length: previewRowsCount}, (_, rIdx) => {
    const rawRow = template.includeSampleData && template.sampleRows[rIdx] ? template.sampleRows[rIdx] : {};
    return {
      rawRow,
      evaluated: evaluateRowCells(columns, rawRow),
    };
  });

  const allEvaluated = Array.from({length: template.rowCount}, (_, rIdx) => {
    const rawRow = template.includeSampleData && template.sampleRows[rIdx] ? template.sampleRows[rIdx] : {};
    return evaluateRowCells(columns, rawRow);
  });

  const totals = evaluateTotalsRow(columns, allEvaluated);
  const labelColIdx = columns.findIndex((c) => c.totalFn === 'none' && (!c.formula || c.formula.op === 'none'));

  return (
    <section id="preview" className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{t.preview.heading}</h2>
          <p className="text-xs text-slate-600 mt-0.5">{t.preview.subheading}</p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="font-mono tabular-nums">
            {template.sheetName || 'Sheet1'} · {columns.length} × {template.rowCount}
          </span>
          <button
            type="button"
            onClick={onResetSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.preview.resetSample}</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs tabular-nums">
          <thead>
            {/* Excel Column Letters Row */}
            <tr className="bg-slate-100 text-slate-500 border-b border-slate-200">
              <th className="w-10 border-r border-slate-200 px-2 py-1.5 text-center font-mono font-medium">
                #
              </th>
              {columns.map((col, idx) => {
                const letter = colIndexToLetter(idx);
                const formulaHint = describeFormulaReadable(col.formula, columns);
                return (
                  <th
                    key={col.id}
                    className="border-r border-slate-200 last:border-r-0 px-3 py-1.5 font-mono font-medium"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>{letter}</span>
                      {formulaHint ? (
                        <span className="text-[10px] font-medium text-[#D97706]">{formulaHint}</span>
                      ) : col.type === 'select' ? (
                        <span className="text-[10px] font-sans text-[#1E40AF]">{t.preview.dropdownTag}</span>
                      ) : null}
                    </div>
                  </th>
                );
              })}
            </tr>

            {/* Row 1: Column Headers */}
            <tr className="bg-slate-50 text-slate-900 border-b border-slate-200">
              <td className="border-r border-slate-200 px-2 py-2 text-center font-mono text-[11px] text-slate-400">
                1
              </td>
              {columns.map((col) => (
                <th
                  key={col.id}
                  className="border-r border-slate-200 last:border-r-0 px-3 py-2.5 text-xs font-semibold text-slate-900 whitespace-nowrap"
                >
                  {col.title}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200 bg-white">
            {rowsArray.map(({rawRow, evaluated}, rIdx) => {
              const excelRow = rIdx + 2;
              return (
                <tr key={excelRow} className="hover:bg-slate-50/70 transition-colors">
                  <td className="border-r border-slate-200 bg-slate-50/60 px-2 py-2 text-center font-mono text-[11px] text-slate-400">
                    {excelRow}
                  </td>
                  {columns.map((col) => {
                    const rowFormula = buildExcelRowFormula(col, excelRow, columns);
                    const isNumeric =
                      col.type === 'number' || col.type === 'currency' || col.type === 'percent';

                    if (rowFormula) {
                      const displayVal = formatCellDisplay(
                        evaluated[col.id],
                        col,
                        template.currencySymbol,
                      );
                      return (
                        <td
                          key={col.id}
                          title={`=${rowFormula}`}
                          className="border-r border-slate-200 last:border-r-0 bg-amber-50/35 px-3 py-2 font-mono text-xs font-medium text-slate-900 text-right whitespace-nowrap"
                        >
                          {displayVal || '0'}
                        </td>
                      );
                    }

                    const rawVal = template.includeSampleData ? (rawRow[col.id] ?? '') : '';

                    if (col.type === 'select') {
                      const opts = col.options ?? [];
                      return (
                        <td key={col.id} className="border-r border-slate-200 last:border-r-0 p-1">
                          <select
                            aria-label={`${col.title} row ${excelRow}`}
                            value={String(rawVal)}
                            onChange={(e) => onCellChange(rIdx, col.id, e.target.value)}
                            className="w-full min-w-[110px] rounded border border-transparent bg-transparent px-2 py-1 text-xs text-slate-800 hover:border-slate-200 focus:border-[#059669] focus:bg-white focus:outline-none"
                          >
                            <option value="">—</option>
                            {opts.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>
                      );
                    }

                    if (col.type === 'date') {
                      return (
                        <td key={col.id} className="border-r border-slate-200 last:border-r-0 p-1">
                          <input
                            aria-label={`${col.title} row ${excelRow}`}
                            type="date"
                            value={String(rawVal)}
                            onChange={(e) => onCellChange(rIdx, col.id, e.target.value)}
                            className="w-full min-w-[125px] rounded border border-transparent bg-transparent px-2 py-1 font-mono text-xs text-slate-800 hover:border-slate-200 focus:border-[#059669] focus:bg-white focus:outline-none"
                          />
                        </td>
                      );
                    }

                    return (
                      <td key={col.id} className="border-r border-slate-200 last:border-r-0 p-1">
                        <input
                          aria-label={`${col.title} row ${excelRow}`}
                          type={isNumeric ? 'number' : 'text'}
                          step={col.type === 'percent' ? '0.05' : 'any'}
                          value={rawVal}
                          placeholder={col.type === 'percent' ? '0.25' : ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (isNumeric) {
                              const parsed = Number.parseFloat(val);
                              onCellChange(rIdx, col.id, Number.isFinite(parsed) ? parsed : '');
                            } else {
                              onCellChange(rIdx, col.id, val);
                            }
                          }}
                          className={`w-full min-w-[95px] rounded border border-transparent bg-transparent px-2 py-1 text-xs text-slate-900 hover:border-slate-200 focus:border-[#059669] focus:bg-white focus:outline-none ${
                            isNumeric ? 'text-right font-mono tabular-nums' : 'text-left'
                          }`}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>

          {template.includeTotalsRow && (
            <tfoot>
              <tr className="border-t-2 border-slate-300 bg-emerald-50/60 font-semibold text-slate-900">
                <td className="border-r border-slate-200 px-2 py-2.5 text-center font-mono text-[11px] text-slate-500">
                  {template.rowCount + 2}
                </td>
                {columns.map((col, idx) => {
                  const totalFormula = buildExcelTotalFormula(col, idx, 2, template.rowCount + 1);
                  const totalVal = totals[col.id];
                  const showLabel = !totalFormula && idx === (labelColIdx >= 0 ? labelColIdx : 0);

                  return (
                    <td
                      key={col.id}
                      title={totalFormula ? `=${totalFormula}` : undefined}
                      className={`border-r border-slate-200 last:border-r-0 px-3 py-2.5 whitespace-nowrap ${
                        totalFormula ? 'text-right font-mono text-[#047857]' : 'text-left text-slate-800'
                      }`}
                    >
                      {totalFormula
                        ? formatCellDisplay(totalVal, col, template.currencySymbol, col.totalFn === 'count')
                        : showLabel
                          ? t.preview.totalLabel
                          : ''}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}
