import type {SheetTemplate} from '../types/template';
import type {TranslationBundle} from '../i18n';

interface SheetBuilderSvgProps {
  template: SheetTemplate;
  t: TranslationBundle;
}

export function SheetBuilderSvg({template, t}: SheetBuilderSvgProps) {
  const colCount = template.columns.length;
  const formulaCount = template.columns.filter((c) => c.formula && c.formula.op !== 'none').length;
  const dropdownCount = template.columns.filter((c) => c.type === 'select').length;
  const totalColsCount = template.columns.filter((c) => c.totalFn !== 'none').length;

  return (
    <section id="architecture" className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-900">{t.svgDiagram.heading}</h2>
        <p className="text-xs text-slate-600 mt-0.5">{t.svgDiagram.subheading}</p>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 960 190"
          role="img"
          aria-label={t.svgDiagram.heading}
          className="w-full min-w-[680px] h-auto"
        >
          <defs>
            <marker
              id="sheetcue-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
            </marker>
          </defs>

          {/* Subtle background grid */}
          <rect x="0" y="0" width="960" height="190" rx="10" fill="#F8FAFC" stroke="#E2E8F0" />

          {/* Stage 1: Columns & Types */}
          <g transform="translate(24, 24)">
            <rect width="198" height="142" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
            <rect width="198" height="32" rx="8" fill="#1E40AF" />
            <rect y="20" width="198" height="12" fill="#1E40AF" />
            <text x="14" y="21" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.stage1Title}
            </text>
            <text x="14" y="54" fill="#475569" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.stage1Sub}
            </text>
            <line x1="14" y1="68" x2="184" y2="68" stroke="#E2E8F0" />
            <text x="14" y="92" fill="#0F172A" fontSize="20" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {colCount}
            </text>
            <text x="52" y="92" fill="#475569" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.colsUnit}
            </text>
            <text x="14" y="120" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
              A..{String.fromCharCode(64 + Math.max(1, Math.min(26, colCount)))} · {template.rowCount} rows
            </text>
          </g>

          <line
            x1="226"
            y1="95"
            x2="256"
            y2="95"
            stroke="#64748B"
            strokeWidth="1.5"
            markerEnd="url(#sheetcue-arrow)"
          />

          {/* Stage 2: Row Logic & Lists */}
          <g transform="translate(262, 24)">
            <rect width="198" height="142" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
            <rect width="198" height="32" rx="8" fill="#D97706" />
            <rect y="20" width="198" height="12" fill="#D97706" />
            <text x="14" y="21" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.stage2Title}
            </text>
            <text x="14" y="54" fill="#475569" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.stage2Sub}
            </text>
            <line x1="14" y1="68" x2="184" y2="68" stroke="#E2E8F0" />
            <text x="14" y="92" fill="#0F172A" fontSize="20" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {formulaCount}
            </text>
            <text x="52" y="92" fill="#475569" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.formulasUnit}
            </text>
            <text x="14" y="120" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
              {dropdownCount} {t.svgDiagram.dropdownsUnit}
            </text>
          </g>

          <line
            x1="464"
            y1="95"
            x2="494"
            y2="95"
            stroke="#64748B"
            strokeWidth="1.5"
            markerEnd="url(#sheetcue-arrow)"
          />

          {/* Stage 3: Summary Row */}
          <g transform="translate(500, 24)">
            <rect width="198" height="142" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
            <rect width="198" height="32" rx="8" fill="#059669" />
            <rect y="20" width="198" height="12" fill="#059669" />
            <text x="14" y="21" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.stage3Title}
            </text>
            <text x="14" y="54" fill="#475569" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.stage3Sub}
            </text>
            <line x1="14" y1="68" x2="184" y2="68" stroke="#E2E8F0" />
            <text x="14" y="92" fill="#0F172A" fontSize="20" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {totalColsCount}
            </text>
            <text x="52" y="92" fill="#475569" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
              SUM / AVG / CNT
            </text>
            <text x="14" y="120" fill={template.includeTotalsRow ? '#047857' : '#64748B'} fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600">
              {template.includeTotalsRow ? t.svgDiagram.totalsActive : t.svgDiagram.totalsOff}
            </text>
          </g>

          <line
            x1="702"
            y1="95"
            x2="732"
            y2="95"
            stroke="#64748B"
            strokeWidth="1.5"
            markerEnd="url(#sheetcue-arrow)"
          />

          {/* Stage 4: XLSX / CSV Output */}
          <g transform="translate(738, 24)">
            <rect width="198" height="142" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
            <rect width="198" height="32" rx="8" fill="#0F172A" />
            <rect y="20" width="198" height="12" fill="#0F172A" />
            <text x="14" y="21" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.stage4Title}
            </text>
            <text x="14" y="54" fill="#475569" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
              {t.svgDiagram.stage4Sub}
            </text>
            <line x1="14" y1="68" x2="184" y2="68" stroke="#E2E8F0" />
            <text x="14" y="92" fill="#047857" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              .XLSX + .CSV
            </text>
            <text x="14" y="120" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
              {template.currencySymbol || '$'} · OOXML Validated
            </text>
          </g>
        </svg>
      </div>
    </section>
  );
}
