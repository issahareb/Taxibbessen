import {
  Children,
  cloneElement,
  useEffect,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

/**
 * Liquid Glass für die ganze Seite, nachgeladen.
 *
 * Die Glas-Engine (WebGL2) und UI SDK wiegen zusammen etwa 105 KB gzip. Im
 * Einstiegs-Bundle würden sie den mobilen Seitenstart deutlich verlangsamen.
 * Deshalb tragen alle Glasflächen zuerst eine schlichte CSS-Optik (siehe
 * index.css). Das Glas-Modul lädt, sobald die Seite steht und der Browser kurz Luft
 * hat, oder bei der ersten Berührung. Dann setzt <GlassSlot> die Glasschicht als
 * erstes Kind in dasselbe Element; nichts wird neu gemountet, Fokus und
 * Eingaben bleiben erhalten. Nur das Select wird gegen die Glas-Variante
 * getauscht. Ohne WebGL2 und im Datensparmodus wird das Modul gar nicht
 * geladen; dann bleibt die schlichte Form (mit nativem Select, also dem
 * Scroll-Rad auf Smartphones).
 */

type GlassModule = typeof import("./glass-chunk");
type GlassKind = import("./glass-chunk").GlassKind;

let glass: GlassModule | null = null;
let phase: "idle" | "scheduled" | "loading" | "done" = "idle";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => glass;
const serverSnapshot = () => null;

function supportsGlass() {
  if (typeof window === "undefined") return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Lädt das Glas sofort, etwa wenn jemand das Formular berührt. */
export function warmGlass() {
  if (phase === "loading" || phase === "done") return;
  phase = "loading";
  if (!supportsGlass()) {
    phase = "done";
    return;
  }
  import("./glass-chunk").then(
    (module) => {
      glass = module;
      phase = "done";
      listeners.forEach((listener) => listener());
    },
    () => {
      phase = "done";
    },
  );
}

/** Plant das Laden für den Moment, in dem die Seite steht und der Browser Luft hat. */
function scheduleGlass() {
  if (phase !== "idle") return;
  phase = "scheduled";
  // As soon as the page has painted and the browser has a breath, not after every image and
  // the hero video have finished loading (`load` came seconds later on a phone). The first
  // touch or scroll does not wait for that breath.
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
  if (idle) idle(warmGlass, { timeout: 900 });
  else window.setTimeout(warmGlass, 400);
  for (const type of ["pointerdown", "touchstart", "scroll", "keydown"] as const) {
    window.addEventListener(type, warmGlass, { once: true, passive: true });
  }
}

function useGlass() {
  useEffect(scheduleGlass, []);
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

// ── Slot ──────────────────────────────────────────────────────────────────────

/**
 * The glass of a host that stays the same element before and after the glass arrives: the
 * layer goes in as the host's first child, so nothing remounts, focus and typing carry on.
 * The host needs `data-glass-host` and a position (`relative`).
 * Cards are WebGL glass only with a mouse: on phones and tablets they keep their CSS glass
 * (index.css). The large WebGL surfaces made the forms judder on an iPhone; backdrop-filter is
 * composited by the browser at no cost.
 */
export function GlassSlot({ kind }: { kind: GlassKind }) {
  const module = useGlass();
  const fine = useFinePointer();
  if (kind === "card" && !fine) return null;
  return module ? <module.KindLayer kind={kind} /> : null;
}

const FINE = "(hover: hover) and (pointer: fine)";
const subscribeFine = (listener: () => void) => {
  const query = window.matchMedia(FINE);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
/** Maus statt Finger: nur dort lohnt das große WebGL-Glas. */
function useFinePointer() {
  return useSyncExternalStore(subscribeFine, () => window.matchMedia(FINE).matches, () => false);
}

/** Eine Karte aus Glas: am Computer Liquid Glass, auf dem Handy mattes CSS-Glas. */
export function GlassCard({ className = "", children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-glass-host="" className={`glass-card relative isolate ${className}`} {...rest}>
      <GlassSlot kind="card" />
      {children}
    </div>
  );
}

/**
 * Rahmen für Eingabefelder: Symbol und Feld liegen auf einer matten Fläche. Bewusst ohne
 * WebGL-Glas: es lag als zweite Glasschicht auf der Glas-Karte, kostete beim Tippen und
 * Scrollen viel und war kaum zu sehen.
 */
export function GlassField({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`glass-field relative isolate ${className}`}>{children}</div>;
}

// ── Button ────────────────────────────────────────────────────────────────────

type GlassButtonSize = "sm" | "md" | "lg" | "xl";

export type GlassButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
  children?: ReactNode;
  /** `clear` bricht, was dahinter liegt; `tinted` nimmt die eigene bg-Farbe an. */
  material?: "clear" | "tinted";
  size?: GlassButtonSize;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  /** Das Glas auf das einzige Kind legen (z. B. einen Link) statt auf einen <button>. */
  asChild?: boolean;
  className?: string;
};

const sizes: Record<GlassButtonSize, string> = {
  sm: "h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5",
  md: "h-10 gap-2 px-5 text-sm [&_svg]:size-4",
  lg: "h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]",
  xl: "h-16 gap-2.5 px-8 text-lg [&_svg]:size-5",
};

/**
 * Ein Knopf aus Liquid Glass: quillt unter dem Zeiger auf, wächst beim Drücken und lässt sich
 * ein Stück mitziehen. Bis das Glas da ist (und ohne WebGL2) gibt er per CSS nach.
 */
export function GlassButton({ material = "clear", size = "md", icon, iconPosition = "end", asChild = false, className = "", children, type = "button", ...rest }: GlassButtonProps) {
  const child = asChild ? (Children.only(children) as ReactElement<{ className?: string; children?: ReactNode }>) : null;
  const own = `${child?.props.className ?? ""} ${className}`;
  const corners = /(^|\s)!?rounded-/.test(own) ? "" : "rounded-full";
  const classes = `glass-press relative inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-semibold whitespace-nowrap select-none [&_svg]:shrink-0 ${sizes[size]}`;
  const content = (label: ReactNode) => (
    <>
      <GlassSlot kind={material === "tinted" ? "tinted" : "button"} />
      {icon && iconPosition === "start" && icon}
      {label}
      {icon && iconPosition === "end" && icon}
    </>
  );
  if (child) {
    return cloneElement(
      child,
      { ...rest, "data-glass-host": "", className: `${classes} ${own}` } as Record<string, unknown>,
      content(child.props.children),
    );
  }
  return (
    <button type={type} data-glass-host="" className={`${classes} ${className}`} {...rest}>
      {content(children)}
    </button>
  );
}

// ── Lens (Reiter) ─────────────────────────────────────────────────────────────

/** Die Glaslinse eines Reiter-Umschalters. Bis das Glas da ist, springt die flache Markierung einfach. */
export function GlassLens({ value }: { value: string }) {
  const module = useGlass();
  return module ? <module.GlassLens value={value} /> : null;
}

// ── Select ────────────────────────────────────────────────────────────────────

export type GlassSelectOption = { value: string; label: string; short?: string };

export type GlassSelectProps = {
  /** Unsichtbare Beschriftung für Screenreader. */
  label: string;
  icon: LucideIcon;
  options: GlassSelectOption[];
  value: string;
  onValueChange: (value: string) => void;
};

/** Auswahlfeld: Glasliste, sobald das Glas geladen ist, sonst das native Select im gleichen Look. */
export function GlassSelect(props: GlassSelectProps) {
  const module = useGlass();
  if (module) return <module.TaxiGlassSelect {...props} />;
  const { label, icon: Icon, options, value, onValueChange } = props;
  return (
    <div className="relative min-w-0">
      <Icon aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3.5 z-10 h-4 w-4 text-white/55" />
      <select
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        aria-label={label}
        className="h-12 w-full appearance-none truncate rounded-xl border border-white/25 bg-black/30 pl-10 pr-9 text-sm text-white transition-all focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/50"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55" />
    </div>
  );
}
