import type {ColumnType, FormulaOperation, PresetKey, TotalAggregation} from '../types/template';
import type {SeoFaqItem} from '../config/seo';

export interface GuideSection {
  title: string;
  body: string;
}

export interface AffiliateProductCopy {
  title: string;
  category: string;
  note: string;
}

export interface TranslationBundle {
  seo: {
    title: string;
    description: string;
    howToName: string;
    howToSteps: string[];
  };
  nav: {
    builder: string;
    preview: string;
    architecture: string;
    guide: string;
    exportCta: string;
  };
  hero: {
    h1: string;
    subtitle: string;
    trustLine: string;
  };
  presets: Record<PresetKey, {label: string; shortDesc: string}>;
  toolbar: {
    presetLabel: string;
    languageLabel: string;
    saveLocal: string;
    savedList: string;
    savedEmpty: string;
    loadBtn: string;
    deleteBtn: string;
    exportJson: string;
    importJson: string;
    copyLink: string;
    linkCopied: string;
    savedToast: string;
    importedToast: string;
    importErrorToast: string;
    printBlueprint: string;
    downloadXlsx: string;
    downloadCsv: string;
  };
  settings: {
    heading: string;
    templateName: string;
    sheetName: string;
    currencySymbol: string;
    rowCount: string;
    includeTotals: string;
    includeSample: string;
    notesLabel: string;
    notesPlaceholder: string;
  };
  columnsEditor: {
    heading: string;
    addColumn: string;
    colTitle: string;
    colType: string;
    dropdownOptions: string;
    dropdownHint: string;
    rowFormula: string;
    colA: string;
    colB: string;
    totalAgg: string;
    moveUp: string;
    moveDown: string;
    duplicate: string;
    remove: string;
    formulaPreview: string;
    noFormulaHint: string;
  };
  colTypes: Record<ColumnType, string>;
  formulaOps: Record<FormulaOperation, string>;
  totalFns: Record<TotalAggregation, string>;
  preview: {
    heading: string;
    subheading: string;
    totalLabel: string;
    formulaTag: string;
    dropdownTag: string;
    resetSample: string;
    emptyTableHint: string;
  };
  svgDiagram: {
    heading: string;
    subheading: string;
    stage1Title: string;
    stage1Sub: string;
    stage2Title: string;
    stage2Sub: string;
    stage3Title: string;
    stage3Sub: string;
    stage4Title: string;
    stage4Sub: string;
    colsUnit: string;
    formulasUnit: string;
    dropdownsUnit: string;
    totalsActive: string;
    totalsOff: string;
  };
  affiliate: {
    heading: string;
    subheading: string;
    disclosure: string;
    viewOnAmazon: string;
    priceNote: string;
    products: {
      mouse: AffiliateProductCopy;
      keyboard: AffiliateProductCopy;
      handbook: AffiliateProductCopy;
      ledger: AffiliateProductCopy;
    };
  };
  editorial: {
    heading: string;
    lead: string;
    sections: GuideSection[];
    faqHeading: string;
    faqs: SeoFaqItem[];
    privacyNotice: string;
  };
  print: {
    blueprintTitle: string;
    generatedBy: string;
    columnCol: string;
    headerCol: string;
    typeCol: string;
    formulaCol: string;
    totalCol: string;
    optionsCol: string;
  };
  footer: {
    tagline: string;
    copyright: string;
  };
}
