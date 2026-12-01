import type {ColumnFormula, SheetColumn} from '../types/template';

export function colIndexToLetter(index: number): string {
  let n = index;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function buildExcelRowFormula(
  col: SheetColumn,
  rowNumber: number,
  allColumns: SheetColumn[],
): string | null {
  const formula = col.formula;
  if (!formula || formula.op === 'none') return null;

  const idxA = allColumns.findIndex((c) => c.id === formula.colAId);
  const idxB = allColumns.findIndex((c) => c.id === formula.colBId);
  if (idxA === -1 || idxB === -1) return null;

  const selfIdx = allColumns.findIndex((c) => c.id === col.id);
  if (idxA === selfIdx || idxB === selfIdx) return null;

  const refA = `${colIndexToLetter(idxA)}${rowNumber}`;
  const refB = `${colIndexToLetter(idxB)}${rowNumber}`;

  switch (formula.op) {
    case 'multiply':
      return `${refA}*${refB}`;
    case 'subtract':
      return `${refA}-${refB}`;
    case 'add':
      return `${refA}+${refB}`;
    case 'divide':
      return `IFERROR(${refA}/${refB},0)`;
    case 'percent_of':
      return `IFERROR(${refA}/${refB},0)`;
    default:
      return null;
  }
}

export function describeFormulaReadable(formula: ColumnFormula | undefined, allColumns: SheetColumn[]): string {
  if (!formula || formula.op === 'none') return '';
  const idxA = allColumns.findIndex((c) => c.id === formula.colAId);
  const idxB = allColumns.findIndex((c) => c.id === formula.colBId);
  if (idxA === -1 || idxB === -1) return '';

  const letA = colIndexToLetter(idxA);
  const letB = colIndexToLetter(idxB);

  switch (formula.op) {
    case 'multiply':
      return `=${letA}2*${letB}2`;
    case 'subtract':
      return `=${letA}2-${letB}2`;
    case 'add':
      return `=${letA}2+${letB}2`;
    case 'divide':
      return `=IFERROR(${letA}2/${letB}2,0)`;
    case 'percent_of':
      return `=IFERROR(${letA}2/${letB}2,0)`;
    default:
      return '';
  }
}

export function buildExcelTotalFormula(
  col: SheetColumn,
  colIndex: number,
  startRow: number,
  endRow: number,
): string | null {
  if (endRow < startRow) return null;
  const letter = colIndexToLetter(colIndex);
  const range = `${letter}${startRow}:${letter}${endRow}`;

  switch (col.totalFn) {
    case 'sum':
      return `SUM(${range})`;
    case 'average':
      return `AVERAGE(${range})`;
    case 'count':
      return `COUNTA(${range})`;
    case 'none':
    default:
      return null;
  }
}

function toNumeric(val: string | number | undefined | null): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : 0;
  }
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.-]/g, '');
    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function evaluateRowCells(
  columns: SheetColumn[],
  rawRow: Record<string, string | number>,
): Record<string, string | number> {
  const result: Record<string, string | number> = {...rawRow};

  // Multi-pass evaluation handles chained formula columns cleanly without recursion cycles
  for (let pass = 0; pass < columns.length; pass++) {
    let changed = false;
    for (const col of columns) {
      if (!col.formula || col.formula.op === 'none') continue;
      if (col.formula.colAId === col.id || col.formula.colBId === col.id) continue;

      const hasA = columns.some((c) => c.id === col.formula!.colAId);
      const hasB = columns.some((c) => c.id === col.formula!.colBId);
      if (!hasA || !hasB) continue;

      const valA = toNumeric(result[col.formula.colAId]);
      const valB = toNumeric(result[col.formula.colBId]);

      let computed = 0;
      switch (col.formula.op) {
        case 'multiply':
          computed = valA * valB;
          break;
        case 'subtract':
          computed = valA - valB;
          break;
        case 'add':
          computed = valA + valB;
          break;
        case 'divide':
        case 'percent_of':
          computed = valB === 0 ? 0 : valA / valB;
          break;
      }

      const rounded = Math.round(computed * 10000) / 10000;
      if (result[col.id] !== rounded) {
        result[col.id] = rounded;
        changed = true;
      }
    }
    if (!changed) break;
  }

  return result;
}

export function evaluateTotalsRow(
  columns: SheetColumn[],
  evaluatedRows: Record<string, string | number>[],
): Record<string, number | null> {
  const totals: Record<string, number | null> = {};

  for (const col of columns) {
    if (col.totalFn === 'none') {
      totals[col.id] = null;
      continue;
    }

    if (col.totalFn === 'count') {
      const count = evaluatedRows.reduce((acc, row) => {
        const v = row[col.id];
        return v !== undefined && v !== null && String(v).trim() !== '' ? acc + 1 : acc;
      }, 0);
      totals[col.id] = count;
      continue;
    }

    const numericValues = evaluatedRows
      .map((row) => row[col.id])
      .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
      .map((v) => toNumeric(v));

    if (numericValues.length === 0) {
      totals[col.id] = 0;
      continue;
    }

    const sum = numericValues.reduce((acc, n) => acc + n, 0);
    if (col.totalFn === 'sum') {
      totals[col.id] = Math.round(sum * 10000) / 10000;
    } else if (col.totalFn === 'average') {
      totals[col.id] = Math.round((sum / numericValues.length) * 10000) / 10000;
    }
  }

  return totals;
}

export function formatCellDisplay(
  value: string | number | null | undefined,
  col: SheetColumn,
  currencySymbol: string,
  isTotalCell = false,
): string {
  if (value === undefined || value === null || value === '') return '';

  if (isTotalCell && col.totalFn === 'count') {
    return `${Number(value).toLocaleString(undefined, {maximumFractionDigits: 0})}`;
  }

  if (col.type === 'currency') {
    const num = toNumeric(value);
    const formatted = num.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${currencySymbol}${formatted}`;
  }

  if (col.type === 'percent') {
    const num = toNumeric(value);
    const pct = num * 100;
    return `${pct.toLocaleString(undefined, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}%`;
  }

  if (col.type === 'number') {
    const num = toNumeric(value);
    return num.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }

  return String(value);
}
