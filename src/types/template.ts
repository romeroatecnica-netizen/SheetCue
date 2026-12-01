export type ColumnType = 'text' | 'number' | 'currency' | 'percent' | 'date' | 'select';

export type FormulaOperation = 'none' | 'multiply' | 'subtract' | 'add' | 'divide' | 'percent_of';

export type TotalAggregation = 'none' | 'sum' | 'average' | 'count';

export interface ColumnFormula {
  op: FormulaOperation;
  colAId: string;
  colBId: string;
}

export interface SheetColumn {
  id: string;
  title: string;
  type: ColumnType;
  options?: string[];
  formula?: ColumnFormula;
  totalFn: TotalAggregation;
}

export type PresetKey =
  | 'budget'
  | 'inventory'
  | 'tasks'
  | 'invoice'
  | 'timesheet'
  | 'crm'
  | 'marketing'
  | 'ecommerce'
  | 'events'
  | 'subscriptions'
  | 'habits'
  | 'custom';

export interface SheetTemplate {
  id: string;
  preset: PresetKey;
  name: string;
  sheetName: string;
  currencySymbol: string;
  rowCount: number;
  includeTotalsRow: boolean;
  includeSampleData: boolean;
  notes: string;
  columns: SheetColumn[];
  sampleRows: Record<string, string | number>[];
}

export interface SavedTemplateEntry {
  id: string;
  savedAt: string;
  template: SheetTemplate;
}
