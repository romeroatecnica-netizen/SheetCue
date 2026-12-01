interface AdSlotProps {
  slotId: string;
  label: string;
}

export function AdSlot({slotId, label}: AdSlotProps) {
  return (
    <aside
      aria-label={label}
      data-ad-slot={slotId}
      className="no-print min-h-[108px] w-full rounded-xl border border-dashed border-slate-200 bg-white px-4 py-3 flex items-center justify-center"
    >
      {/* Media.net Ad Unit Placeholder: insert your Media.net contextual ad script/div for slot "${slotId}" here. Reserved min-height prevents CLS. */}
      <div id={`medianet-${slotId}`} className="w-full max-w-[728px] min-h-[90px] flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-medium text-slate-400">
          Advertisement · Media.net Contextual Slot ({slotId})
        </span>
      </div>
    </aside>
  );
}
