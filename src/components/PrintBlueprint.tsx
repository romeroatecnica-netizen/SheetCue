import type {SheetTemplate} from '../types/template';
import type {TranslationBundle} from '../i18n';
import {
  buildExcelTotalFormula,
  colIndexToLetter,
  describeFormulaReadable,
} from '../utils/formulaEngine';

interface PrintBlueprintProps {
  template: SheetTemplate;
  t: TranslationBundle;
}

export function PrintBlueprint({template, t}: PrintBlueprintProps) {
  return (
    <section className="hidden print-only space-y-4">
      <div className="border-b border-slate-300 pb-3">
        <p className="text-xs text-slate-500">{t.print.generatedBy}</p>
        <h1 className="text-xl font-bold text-slate-900 mt-1">
          {t.print.blueprintTitle}: {template.name}
        </h1>
        <p className="text-xs text-slate-700 mt-1 font-mono tabular-nums">
          {template.sheetName} · {template.columns.length} cols · {template.rowCount} rows ·{' '}
          {template.currencySymbol}
        </p>
      </div>

      {template.notes && (
        <p className="text-xs text-slate-700 border border-slate-200 rounded p-2.5">
          {template.notes}
        </p>
      )}

      <table className="w-full border-collapse text-left text-xs tabular-nums">
        <thead>
          <tr className="border-b-2 border-slate-400 bg-slate-100">
            <th className="py-2 px-2 font-mono">{t.print.columnCol}</th>
            <th className="py-2 px-2">{t.print.headerCol}</th>
            <th className="py-2 px-2">{t.print.typeCol}</th>
            <th className="py-2 px-2 font-mono">{t.print.formulaCol}</th>
            <th className="py-2 px-2 font-mono">{t.print.totalCol}</th>
            <th className="py-2 px-2">{t.print.optionsCol}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {template.columns.map((col, idx) => {
            const letter = colIndexToLetter(idx);
            const rowFormula = describeFormulaReadable(col.formula, template.columns);
            const totalFormula = template.includeTotalsRow
              ? buildExcelTotalFormula(col, idx, 2, template.rowCount + 1)
              : null;

            return (
              <tr key={col.id} className="print-break-inside-avoid">
                <td className="py-2 px-2 font-mono font-bold">{letter}</td>
                <td className="py-2 px-2 font-semibold">{col.title}</td>
                <td className="py-2 px-2">{t.colTypes[col.type]}</td>
                <td className="py-2 px-2 font-mono">{rowFormula || '—'}</td>
                <td className="py-2 px-2 font-mono">{totalFormula ? `=${totalFormula}` : '—'}</td>
                <td className="py-2 px-2">
                  {col.type === 'select' && col.options?.length ? col.options.join(', ') : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
