import * as XLSX from 'xlsx';
import {strFromU8, strToU8, unzipSync, zipSync} from 'fflate';
import type {SheetColumn, SheetTemplate} from '../types/template';
import {
  buildExcelRowFormula,
  buildExcelTotalFormula,
  colIndexToLetter,
  describeFormulaReadable,
  evaluateRowCells,
  evaluateTotalsRow,
  formatCellDisplay,
} from './formulaEngine';

function sanitizeSheetName(raw: string): string {
  const cleaned = raw.replace(/[\\/*?:\[\]]/g, '').trim();
  if (!cleaned) return 'Template';
  return cleaned.slice(0, 31);
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-_]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'sheetcue-template';
}

function getExcelNumFmt(col: SheetColumn, currencySymbol: string, isTotalCount = false): string | undefined {
  if (isTotalCount) return '#,##0';
  const safeCurr = (currencySymbol || '$').replace(/"/g, '');
  switch (col.type) {
    case 'currency':
      return `"${safeCurr}"#,##0.00`;
    case 'percent':
      return '0.0%';
    case 'number':
      return '#,##0.##';
    case 'date':
      return 'yyyy-mm-dd';
    default:
      return undefined;
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function injectExcelDataValidations(
  xlsxBytes: Uint8Array,
  columns: SheetColumn[],
  firstDataRow: number,
  lastDataRow: number,
): Uint8Array {
  const validationColumns = columns
    .map((col, idx) => ({col, idx}))
    .filter((item) => item.col.type === 'select' && item.col.options && item.col.options.length > 0);

  if (validationColumns.length === 0 || lastDataRow < firstDataRow) {
    return xlsxBytes;
  }

  const files = unzipSync(xlsxBytes);
  const sheetKey = 'xl/worksheets/sheet1.xml';
  const sheetData = files[sheetKey];
  if (!sheetData) return xlsxBytes;

  let xml = strFromU8(sheetData);

  const dvTags = validationColumns
    .map(({col, idx}) => {
      const colLetter = colIndexToLetter(idx);
      const sqref = `${colLetter}${firstDataRow}:${colLetter}${lastDataRow}`;

      // Excel inline list formula has a 255-character limit including quotes
      const cleanOpts: string[] = [];
      let runningLen = 2; // opening and closing quotes
      for (const opt of col.options ?? []) {
        const sanitized = opt.replace(/,/g, ' ').replace(/"/g, '').trim();
        if (!sanitized) continue;
        const extra = cleanOpts.length > 0 ? sanitized.length + 1 : sanitized.length;
        if (runningLen + extra > 250) break;
        cleanOpts.push(sanitized);
        runningLen += extra;
      }

      if (cleanOpts.length === 0) return '';
      const listExpr = `"${cleanOpts.join(',')}"`;
      return `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" sqref="${sqref}"><formula1>${escapeXml(listExpr)}</formula1></dataValidation>`;
    })
    .filter(Boolean);

  if (dvTags.length === 0) return xlsxBytes;

  const block = `<dataValidations count="${dvTags.length}">${dvTags.join('')}</dataValidations>`;

  if (xml.includes('<pageMargins')) {
    xml = xml.replace('<pageMargins', `${block}<pageMargins`);
  } else if (xml.includes('</worksheet>')) {
    xml = xml.replace('</worksheet>', `${block}</worksheet>`);
  }

  files[sheetKey] = strToU8(xml);
  return zipSync(files);
}

function triggerDownload(bytes: Uint8Array | string, filename: string, mimeType: string): void {
  const blob =
    typeof bytes === 'string'
      ? new Blob([bytes], {type: mimeType})
      : new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
          type: mimeType,
        });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTemplateXlsx(template: SheetTemplate, totalLabel = 'TOTAL'): void {
  const wb = XLSX.utils.book_new();
  const cols = template.columns;
  const rowCount = Math.max(1, Math.min(200, template.rowCount));
  const firstDataRow = 2;
  const lastDataRow = firstDataRow + rowCount - 1;

  const ws: XLSX.WorkSheet = {};
  const evaluatedRows: Record<string, string | number>[] = [];

  // Header row (Row 1)
  cols.forEach((col, cIdx) => {
    const ref = XLSX.utils.encode_cell({r: 0, c: cIdx});
    ws[ref] = {t: 's', v: col.title || `Column ${colIndexToLetter(cIdx)}`};
  });

  // Data rows (Rows 2 .. rowCount + 1)
  for (let r = 0; r < rowCount; r++) {
    const excelRow = firstDataRow + r;
    const rawRow = template.includeSampleData && template.sampleRows[r] ? template.sampleRows[r] : {};
    const evalRow = evaluateRowCells(cols, rawRow);
    evaluatedRows.push(evalRow);

    cols.forEach((col, cIdx) => {
      const ref = XLSX.utils.encode_cell({r: r + 1, c: cIdx});
      const formula = buildExcelRowFormula(col, excelRow, cols);
      const numFmt = getExcelNumFmt(col, template.currencySymbol);

      if (formula) {
        const cached = typeof evalRow[col.id] === 'number' ? (evalRow[col.id] as number) : 0;
        const cell: XLSX.CellObject = {t: 'n', f: formula, v: cached};
        if (numFmt) cell.z = numFmt;
        ws[ref] = cell;
        return;
      }

      const rawVal = template.includeSampleData ? rawRow[col.id] : undefined;
      if (rawVal === undefined || rawVal === '') {
        const blankCell: XLSX.CellObject = {t: 's', v: ''};
        if (numFmt) blankCell.z = numFmt;
        ws[ref] = blankCell;
        return;
      }

      if (col.type === 'number' || col.type === 'currency' || col.type === 'percent') {
        const num = typeof rawVal === 'number' ? rawVal : Number.parseFloat(String(rawVal));
        const cell: XLSX.CellObject = {t: 'n', v: Number.isFinite(num) ? num : 0};
        if (numFmt) cell.z = numFmt;
        ws[ref] = cell;
      } else {
        const cell: XLSX.CellObject = {t: 's', v: String(rawVal)};
        if (numFmt) cell.z = numFmt;
        ws[ref] = cell;
      }
    });
  }

  let maxRowIndex = rowCount;

  // Optional Totals Row
  if (template.includeTotalsRow && cols.length > 0) {
    const totalExcelRow = lastDataRow + 1;
    const totalGridRow = rowCount + 1;
    maxRowIndex = totalGridRow;

    const liveTotals = evaluateTotalsRow(cols, evaluatedRows);
    const labelColIdx = cols.findIndex((c) => c.totalFn === 'none' && (!c.formula || c.formula.op === 'none'));

    cols.forEach((col, cIdx) => {
      const ref = XLSX.utils.encode_cell({r: totalGridRow, c: cIdx});
      const totalFormula = buildExcelTotalFormula(col, cIdx, firstDataRow, lastDataRow);

      if (totalFormula) {
        const isCount = col.totalFn === 'count';
        const numFmt = getExcelNumFmt(col, template.currencySymbol, isCount);
        const cached = liveTotals[col.id] ?? 0;
        const cell: XLSX.CellObject = {t: 'n', f: totalFormula, v: cached};
        if (numFmt) cell.z = numFmt;
        ws[ref] = cell;
      } else if (cIdx === (labelColIdx >= 0 ? labelColIdx : 0)) {
        ws[ref] = {t: 's', v: totalLabel};
      } else {
        ws[ref] = {t: 's', v: ''};
      }
    });
  }

  ws['!ref'] = XLSX.utils.encode_range({
    s: {r: 0, c: 0},
    e: {r: maxRowIndex, c: Math.max(0, cols.length - 1)},
  });

  ws['!cols'] = cols.map((col, idx) => {
    let maxLen = (col.title || '').length + 4;
    if (col.type === 'currency' || col.type === 'date') maxLen = Math.max(maxLen, 14);
    if (col.type === 'select' && col.options) {
      for (const opt of col.options) {
        maxLen = Math.max(maxLen, opt.length + 3);
      }
    }
    if (template.includeSampleData) {
      for (const row of evaluatedRows) {
        const display = formatCellDisplay(row[col.id], col, template.currencySymbol);
        maxLen = Math.max(maxLen, display.length + 3);
      }
    }
    void idx;
    return {wch: Math.min(40, Math.max(12, maxLen))};
  });

  XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(template.sheetName));

  // Second sheet: Structure_Guide
  const guideRows: (string | number)[][] = [
    ['Template Name', template.name],
    ['Currency Symbol', template.currencySymbol],
    ['Data Rows', rowCount],
    ['Totals Row Included', template.includeTotalsRow ? 'Yes' : 'No'],
    ['Notes', template.notes || '-'],
    [],
    ['Column', 'Header Title', 'Data Type', 'Row Formula', 'Total Aggregation', 'Dropdown Options'],
    ...cols.map((col, idx) => [
      colIndexToLetter(idx),
      col.title,
      col.type,
      describeFormulaReadable(col.formula, cols) || '-',
      col.totalFn.toUpperCase(),
      col.type === 'select' && col.options?.length ? col.options.join(', ') : '-',
    ]),
  ];

  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet['!cols'] = [
    {wch: 16},
    {wch: 24},
    {wch: 14},
    {wch: 22},
    {wch: 18},
    {wch: 38},
  ];
  XLSX.utils.book_append_sheet(wb, guideSheet, 'Structure_Guide');

  const rawBytes = XLSX.write(wb, {bookType: 'xlsx', type: 'array'}) as ArrayBuffer;
  const patchedBytes = injectExcelDataValidations(
    new Uint8Array(rawBytes),
    cols,
    firstDataRow,
    lastDataRow,
  );

  triggerDownload(
    patchedBytes,
    `${sanitizeFileName(template.name)}.xlsx`,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportTemplateCsv(template: SheetTemplate, totalLabel = 'TOTAL'): void {
  const cols = template.columns;
  const rowCount = Math.max(1, Math.min(200, template.rowCount));
  const lines: string[] = [];

  lines.push(cols.map((col) => escapeCsvField(col.title)).join(','));

  const evaluatedRows: Record<string, string | number>[] = [];
  for (let r = 0; r < rowCount; r++) {
    const rawRow = template.includeSampleData && template.sampleRows[r] ? template.sampleRows[r] : {};
    const evalRow = evaluateRowCells(cols, rawRow);
    evaluatedRows.push(evalRow);

    const rowCsv = cols.map((col) => {
      if (!template.includeSampleData && (!col.formula || col.formula.op === 'none')) {
        return '';
      }
      const val = evalRow[col.id];
      if (val === undefined || val === null) return '';
      if (col.type === 'percent' && typeof val === 'number') {
        return escapeCsvField(`${(val * 100).toFixed(1)}%`);
      }
      return escapeCsvField(String(val));
    });
    lines.push(rowCsv.join(','));
  }

  if (template.includeTotalsRow && cols.length > 0) {
    const totals = evaluateTotalsRow(cols, evaluatedRows);
    const labelColIdx = cols.findIndex((c) => c.totalFn === 'none' && (!c.formula || c.formula.op === 'none'));
    const totalCsv = cols.map((col, idx) => {
      const val = totals[col.id];
      if (val !== null && val !== undefined) {
        if (col.type === 'percent' && col.totalFn !== 'count') {
          return escapeCsvField(`${(val * 100).toFixed(1)}%`);
        }
        return escapeCsvField(String(val));
      }
      if (idx === (labelColIdx >= 0 ? labelColIdx : 0)) {
        return escapeCsvField(totalLabel);
      }
      return '';
    });
    lines.push(totalCsv.join(','));
  }

  const bomCsv = `\uFEFF${lines.join('\r\n')}`;
  triggerDownload(bomCsv, `${sanitizeFileName(template.name)}.csv`, 'text/csv;charset=utf-8;');
}
