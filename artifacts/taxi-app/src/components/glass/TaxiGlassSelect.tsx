import { Select, SelectContent, SelectItem, SelectLabel, SelectList, SelectTrigger, SelectValue } from "@ui-sdk/react/select";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";

import { GlassPopupAnchor, GlassPopupSurface, useGlassPopup } from "@/components/liquid-glass/glass-popup";

/** `short` erscheint im geschlossenen Feld, wenn das Label dort zu lang wäre. */
export type TaxiGlassOption = { value: string; label: string; short?: string };

/**
 * Auswahlfeld aus Liquid Glass für das dunkle Anfrageformular.
 *
 * Aufgebaut aus den Bausteinen der Liquid-Glass-Bibliothek (GlassPopup) und
 * dem Select von UI SDK, das Tastatur, Tippsuche, Fokus und ARIA übernimmt.
 * Die Liste quillt als ein Glaskörper aus dem Feld heraus. Ohne WebGL2 bleibt
 * es ein mattiertes, dunkles Feld mit normaler Liste.
 */
export function TaxiGlassSelect({
  label,
  icon: Icon,
  options,
  value,
  onValueChange,
  className = "",
}: {
  /** Unsichtbare Beschriftung für Screenreader. */
  label: string;
  icon: LucideIcon;
  options: TaxiGlassOption[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}) {
  const selected = options.find((option) => option.value === value);
  const popup = useGlassPopup({ tempo: "quick" });

  return (
    <Select value={value} onValueChange={(next: unknown) => { if (typeof next === "string") onValueChange(next); }}>
      <div className={`relative min-w-0 ${className}`}>
        <SelectLabel className="sr-only">{label}</SelectLabel>
        <SelectTrigger
          data-glass-host=""
          className="relative flex h-12 w-full min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-white/25 bg-black/30 pl-3.5 pr-3 text-left text-sm text-white outline-none select-none backdrop-blur-md transition-colors focus-visible:ring-2 focus-visible:ring-primary/60 data-[glass-tone=light]:text-neutral-900"
        >
          <GlassPopupAnchor popup={popup} />
          <Icon aria-hidden="true" className="h-4 w-4 shrink-0 opacity-60" />
          <SelectValue className="min-w-0 flex-1 truncate">{selected?.short ?? selected?.label}</SelectValue>
          <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 opacity-60" />
        </SelectTrigger>
      </div>
      <SelectContent
        data-glass-popup=""
        data-glass-skip=""
        sideOffset={10}
        className="z-50 w-[max(var(--anchor-width),15rem)] max-w-[calc(100vw-2rem)] rounded-2xl p-1.5 text-sm text-white outline-none data-[glass-tone=light]:text-neutral-900"
      >
        <GlassPopupSurface popup={popup} />
        <SelectList className="max-h-72 overflow-y-auto overscroll-contain rounded-xl outline-none">
          {options.map((option, index) => (
            <SelectItem
              key={option.value}
              value={option.value}
              style={{ "--glass-i": Math.min(index, 12) } as CSSProperties}
              className="group relative flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 font-medium outline-none select-none data-[highlighted]:bg-white/12 data-[selected]:font-semibold"
            >
              <span className="truncate">{option.label}</span>
              {option.value === value && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />}
            </SelectItem>
          ))}
        </SelectList>
      </SelectContent>
    </Select>
  );
}
