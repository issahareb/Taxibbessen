// Everything that draws Liquid Glass, in one chunk that loads after the page is up
// (see ./index.tsx). Keep these imports out of the entry bundle.
import { GlassLayer, type GlassOptics } from "@/components/liquid-glass/glass-layer";

export { GlassLens } from "@/components/liquid-glass/glass-lens";
export { TaxiGlassSelect } from "./TaxiGlassSelect";

// Card glass, as GlassCard (liquid-glass/glass-card.tsx) sets it up: a rim that pulls the
// backdrop towards the centre, a frosted, saturated face, a dark tint on a dark page with a
// white line inside the rim. Values copied from there (MIT, bilalgursen/liquid-glass).
const CARD: GlassOptics = {
  bendMode: "radial",
  borderColor: "#000000",
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: "#000000",
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
  dark: { tintColor: "#151a21", tint: 0.7, borderColor: "#ffffff", borderAlpha: 0.32, outlineColor: "#000000", outlineAlpha: 0.17 },
};

// Field glass, as GlassInput (liquid-glass/glass-input.tsx): Button's glass with a frosted face,
// a dark hairline on the edge and vivid colour through it.
const FIELD: GlassOptics = {
  outlineColor: "#000000",
  outlineAlpha: 0.13,
  outlineWidth: 0.85,
  inner: 0.25,
  reflection: 0.25,
  caustic: 0.25,
  rim: 0.75,
  mirror: 0.25,
  saturation: 2,
  shadow: 1.74,
  shadowSoftness: 4.17,
  shadowOffset: 1.82,
  shadowFlush: true,
};

export type GlassKind = "button" | "tinted" | "card" | "field" | "popup";

/** The glass layer for a host of the given kind. It must be the host's first child. */
// No `live` glass: it reads the page again on every frame, which kept phones busy at rest
// and made scrolling judder. Glass takes its picture once and again after a scroll.
export function KindLayer({ kind }: { kind: GlassKind }) {
  switch (kind) {
    case "tinted":
      return <GlassLayer material="tinted" pull />;
    case "card":
      return <GlassLayer material="clear" tint={0.7} blur={4} swell={false} optics={CARD} />;
    case "popup":
      return <GlassLayer material="clear" tint={0.7} blur={6} swell={false} optics={CARD} />;
    case "field":
      return <GlassLayer material="clear" tint={0.55} blur={3.5} swell={false} optics={FIELD} />;
    default:
      return <GlassLayer material="clear" tint={0.45} pull />;
  }
}
