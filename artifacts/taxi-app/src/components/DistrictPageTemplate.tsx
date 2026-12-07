import { Children, isValidElement, useEffect, useState, type ReactElement, type ReactNode } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/Layout";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Phone, ArrowRight, ArrowUpRight, Plus, MapPin, Clock, CalendarCheck, Users, Navigation } from "lucide-react";
import { m as motion } from "framer-motion";

interface FAQItem { q: string; a: string; }
interface RelatedLink { href: string; label: string; }
interface ContentSection { h2: string; body: ReactNode; }

interface DistrictPageTemplateProps {
  title: string;
  description: string;
  h1: string;
  badge: string;
  intro: string;
  sections: ContentSection[];
  faq?: FAQItem[];
  relatedLinks?: RelatedLink[];
  stadtteileLinks?: RelatedLink[];
  schema: Record<string, unknown>;
  breadcrumbLabel: string;
  /** "district" shows the destinations route panel; "service" is the plain editorial layout. */
  variant?: "district" | "service";
  bookingHref?: string;
}

const ease = [0.22, 1, 0.36, 1] as const;

function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement(node)) return textOf((node as ReactElement<{ children?: ReactNode }>).props.children);
  return "";
}

/** Collects the bold destination names from the first list in the content (e.g. "Messe Essen"). */
function extractStops(sections: ContentSection[]): string[] {
  const stops: string[] = [];
  const walk = (node: ReactNode) => {
    Children.forEach(node, (child) => {
      if (!isValidElement(child)) return;
      const el = child as ReactElement<{ children?: ReactNode }>;
      if (el.type === "li") {
        const first = Children.toArray(el.props.children).find(isValidElement) as ReactElement<{ children?: ReactNode }> | undefined;
        const name = first ? textOf(first).trim() : "";
        if (name) stops.push(name);
        return;
      }
      walk(el.props.children);
    });
  };
  for (const s of sections) {
    walk(s.body);
    if (stops.length) break;
  }
  return stops.slice(0, 5);
}

const slug = (s: string) =>
  s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-30% 0px -55% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids.join("|")]);
  return active;
}

function RoutePanel({ inDistrict, stops }: { inDistrict: string; stops: string[] }) {
  return (
    <div className="district-route relative rounded-[28px] p-6 sm:p-8">
      <div className="flex items-center justify-between mb-7">
        <span className="text-[11px] font-black uppercase tracking-[0.3em] text-white/45">Beliebte Ziele</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          24/7
        </span>
      </div>
      <ol className="relative">
        <span aria-hidden className="absolute left-[11px] top-3 bottom-3 border-l-2 border-dashed border-primary/35" />
        <li className="relative flex items-center gap-4 pb-5">
          <span className="relative z-10 grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_0_6px_rgba(255,193,7,0.14)]">
            <Navigation className="h-3 w-3" />
          </span>
          <span className="text-sm font-bold text-white">Abholung {inDistrict}</span>
        </li>
        {stops.map((stop, i) => (
          <motion.li
            key={stop}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease, delay: 0.35 + i * 0.08 }}
            className="relative flex items-center gap-4 py-2.5"
          >
            <span className="relative z-10 grid h-6 w-6 place-items-center">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-primary bg-background" />
            </span>
            <span className="text-[15px] text-white/75">{stop}</span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

function FAQList({ items }: { items: FAQItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="border-t border-white/10">
      {items.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div key={idx} className="border-b border-white/10">
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              className="w-full flex items-start justify-between gap-6 py-6 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
              aria-expanded={open}
              aria-controls={`faq-answer-${idx}`}
            >
              <span className={`text-base sm:text-lg font-semibold leading-snug transition-colors ${open ? "text-white" : "text-white/75 group-hover:text-white"}`}>
                {item.q}
              </span>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-all duration-300 ${open ? "rotate-45 border-primary bg-primary text-primary-foreground" : "border-white/20 text-white/70 group-hover:border-primary/60"}`}>
                <Plus className="h-4 w-4" />
              </span>
            </button>
            <motion.div
              initial={false}
              animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
              aria-hidden={!open}
              id={`faq-answer-${idx}`}
              className="overflow-hidden"
            >
              <p className="text-[15px] text-white/60 leading-relaxed pb-6 pr-12">{item.a}</p>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

export type ContentPageTemplateProps = DistrictPageTemplateProps;

export function DistrictPageTemplate(props: DistrictPageTemplateProps) {
  return <ContentPageTemplate {...props} variant="district" />;
}

export function ContentPageTemplate({
  title, description, h1, badge, intro, sections, faq, relatedLinks, stadtteileLinks, schema, breadcrumbLabel,
  variant = "district", bookingHref = "/#fahrtanfrage",
}: DistrictPageTemplateProps) {
  const isDistrict = variant === "district";
  usePageMeta({ title, description, schemaOrg: schema });
  const district = breadcrumbLabel.replace(/^Taxi\s+/, "").replace(/\s+Essen$/, "");
  const inDistrict = `${/bahnhof/i.test(district) ? "am" : /viertel$/i.test(district) ? "im" : "in"} ${district}`;
  const stops = isDistrict ? extractStops(sections) : [];
  const ids = sections.map((s) => slug(s.h2));
  const active = useActiveSection(ids);
  const badgeParts = badge.split("·").map((s) => s.trim()).filter(Boolean);

  const facts = [
    { icon: Clock, label: "24/7 erreichbar" },
    { icon: CalendarCheck, label: "Vorbestellung möglich" },
    isDistrict
      ? { icon: Users, label: "Bis 7 Fahrgäste auf Anfrage" }
      : { icon: MapPin, label: "Seit 1992 in Essen" },
  ].filter((f) => !badgeParts.includes(f.label));

  return (
    <Layout>
      <div className="min-h-screen bg-background overflow-x-clip">
        {/* Hero */}
        <section className="district-hero relative pt-8 pb-16 sm:pt-12 sm:pb-24">
          <div aria-hidden className="district-hero-grid" />
          <div aria-hidden className="district-hero-glow" />
          <div className="relative container mx-auto px-4 sm:px-6 lg:px-12">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-white/40 font-bold uppercase tracking-widest mb-10">
              <Link href="/" className="hover:text-primary transition-colors">Startseite</Link>
              <span>/</span>
              <span className="text-white/60">{breadcrumbLabel}</span>
            </nav>

            <div className={stops.length > 0 ? "grid gap-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center lg:gap-16" : "max-w-4xl"}>
              <Reveal>
                <div className="flex flex-wrap gap-2 mb-6">
                  {badgeParts.map((part, i) => (
                    <span
                      key={part}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${i === 0 ? "bg-primary/12 text-primary" : "bg-white/[0.06] text-white/70"}`}
                    >
                      {i === 0 && isDistrict && <MapPin className="h-3.5 w-3.5" />}
                      {part}
                    </span>
                  ))}
                </div>
                <h1
                  className="font-display font-semibold tracking-[-0.01em] leading-[1.08] mb-6 text-balance"
                  style={{ fontSize: "clamp(2.2rem,5.6vw,4.75rem)" }}
                >
                  {h1}
                </h1>
                <p className="text-white/65 text-lg leading-relaxed max-w-2xl mb-9">{intro}</p>

                <div className="flex flex-wrap gap-3 mb-10">
                  <a
                    href="tel:0201707060"
                    className="inline-flex min-h-13 items-center justify-center gap-2.5 bg-primary text-primary-foreground font-bold px-6 py-3.5 rounded-full hover:shadow-[0_0_32px_rgba(255,193,7,0.4)] transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Phone className="w-4 h-4" />
                    0201 707060
                  </a>
                  <Link
                    href={bookingHref}
                    className="group inline-flex min-h-13 items-center justify-center gap-2 bg-white/[0.06] text-white font-bold px-6 py-3.5 rounded-full hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Fahrt anfragen
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>

                <ul className="flex flex-wrap gap-x-7 gap-y-3 text-sm text-white/60">
                  {facts.map(({ icon: Icon, label }) => (
                    <li key={label} className="inline-flex items-center gap-2">
                      <Icon className="h-4 w-4 text-primary" />
                      {label}
                    </li>
                  ))}
                </ul>
              </Reveal>

              {stops.length > 0 && (
                <Reveal delay={0.15}>
                  <RoutePanel inDistrict={inDistrict} stops={stops} />
                </Reveal>
              )}
            </div>
          </div>
        </section>

        {/* Content: sticky table of contents + editorial sections */}
        <section className="relative py-16 sm:py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-12">
            <div className="grid gap-12 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-20 max-w-6xl mx-auto">
              <aside className="hidden lg:block">
                <nav aria-label="Auf dieser Seite" className="sticky top-32">
                  <p className="text-[11px] font-black uppercase tracking-[0.3em] text-white/40 mb-5">Auf dieser Seite</p>
                  <ol className="space-y-1 border-l border-white/10">
                    {sections.map((sec, i) => {
                      const id = ids[i];
                      const isActive = active === id;
                      return (
                        <li key={id}>
                          <a
                            href={`#${id}`}
                            className={`-ml-px flex gap-3 border-l-2 py-2 pl-4 text-sm leading-snug transition-colors ${isActive ? "border-primary text-white" : "border-transparent text-white/45 hover:text-white/80"}`}
                          >
                            <span className={`font-mono text-xs pt-0.5 ${isActive ? "text-primary" : "text-white/30"}`}>{String(i + 1).padStart(2, "0")}</span>
                            {sec.h2}
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                </nav>
              </aside>

              <div>
                {sections.map((sec, i) => (
                  <Reveal key={ids[i]}>
                    <article id={ids[i]} className={`scroll-mt-32 ${i > 0 ? "border-t border-white/10 pt-12 mt-12" : ""}`}>
                      <span className="font-mono text-sm text-primary mb-3 block">{String(i + 1).padStart(2, "0")}</span>
                      <h2
                        className="font-display font-semibold tracking-[-0.01em] leading-[1.15] text-white mb-5 text-balance"
                        style={{ fontSize: "clamp(1.5rem,3vw,2.25rem)" }}
                      >
                        {sec.h2}
                      </h2>
                      <div className="district-prose max-w-[68ch] text-white/65 leading-relaxed space-y-4 text-base sm:text-[17px]">
                        {sec.body}
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Nearby districts + services */}
        {((stadtteileLinks && stadtteileLinks.length > 0) || (relatedLinks && relatedLinks.length > 0)) && (
          <section className="py-16 sm:py-20">
            <div className="container mx-auto px-4 sm:px-6 lg:px-12">
              <div className="grid gap-14 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-20 max-w-6xl mx-auto">
                {stadtteileLinks && stadtteileLinks.length > 0 && (
                  <Reveal>
                    <h2 className="text-[11px] font-black text-primary uppercase tracking-[0.3em] mb-4">Weitere Stadtteile</h2>
                    <ul className="border-t border-white/10">
                      {stadtteileLinks.map((link) => (
                        <li key={link.href} className="border-b border-white/10">
                          <Link
                            href={link.href}
                            className="group flex items-center justify-between gap-4 py-5 focus-visible:outline-none focus-visible:text-primary"
                          >
                            <span className="font-display font-semibold tracking-[-0.01em] leading-[1.15] text-white/80 group-hover:text-white transition-all duration-300 group-hover:translate-x-2" style={{ fontSize: "clamp(1.35rem,2.6vw,2rem)" }}>
                              {link.label.replace(/^Taxi\s+/, "")}
                            </span>
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 text-white/60 transition-all duration-300 group-hover:bg-primary group-hover:border-primary group-hover:text-primary-foreground">
                              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" />
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                )}
                {relatedLinks && relatedLinks.length > 0 && (
                  <Reveal delay={0.1}>
                    <h2 className="text-[11px] font-black text-primary uppercase tracking-[0.3em] mb-4">Weitere Leistungen</h2>
                    <ul className="border-t border-white/10">
                      {relatedLinks.map((link) => (
                        <li key={link.href} className="border-b border-white/10">
                          <Link
                            href={link.href}
                            className="group flex items-center justify-between gap-4 py-4 text-white/70 hover:text-primary transition-colors focus-visible:outline-none focus-visible:text-primary"
                          >
                            <span className="font-semibold">{link.label}</span>
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                )}
              </div>
            </div>
          </section>
        )}

        {/* FAQ */}
        {faq && faq.length > 0 && (
          <section className="py-16 sm:py-20">
            <div className="container mx-auto px-4 sm:px-6 lg:px-12">
              <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20 max-w-6xl mx-auto">
                <Reveal>
                  <span className="text-[11px] font-black text-primary uppercase tracking-[0.3em] mb-4 block">Häufige Fragen</span>
                  <h2 className="font-display font-semibold tracking-[-0.01em] leading-[1.15] mb-5" style={{ fontSize: "clamp(1.9rem,4vw,3rem)" }}>
                    Ihre Fragen, <span className="text-white/55">unsere Antworten</span>
                  </h2>
                  <p className="text-white/55 leading-relaxed max-w-sm">
                    Etwas nicht dabei? Rufen Sie uns an unter{" "}
                    <a href="tel:0201707060" className="text-primary font-semibold hover:underline">0201 707060</a>.
                  </p>
                </Reveal>
                <Reveal delay={0.1}>
                  <FAQList items={faq} />
                </Reveal>
              </div>
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="district-cta relative py-20 sm:py-28">
          <div aria-hidden className="district-cta-glow" />
          <div className="relative container mx-auto px-4 sm:px-6 lg:px-12">
            <Reveal className="max-w-6xl mx-auto flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <span className="text-[11px] font-black text-primary uppercase tracking-[0.3em] mb-4 block">{isDistrict ? `Taxi ${inDistrict}` : "Taxi B&B Essen"}</span>
                <h2 className="font-display font-semibold tracking-[-0.01em] leading-[1.08] text-balance" style={{ fontSize: "clamp(2.2rem,5.5vw,4.5rem)" }}>
                  Jetzt Taxi <span className="text-primary">bestellen</span>
                </h2>
                <p className="text-white/55 mt-5 max-w-md">
                  Taxi B&B GmbH · Menzelstraße 8-10 · 45147 Essen · 24/7 erreichbar
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                <a
                  href="tel:0201707060"
                  className="inline-flex items-center justify-center gap-3 whitespace-nowrap bg-primary text-primary-foreground font-black px-8 py-5 rounded-full hover:shadow-[0_0_36px_rgba(255,193,7,0.45)] transition-shadow text-lg tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Phone className="w-5 h-5" />
                  0201 707060
                </a>
                <Link
                  href={bookingHref}
                  className="group inline-flex items-center justify-center gap-2 whitespace-nowrap bg-white/[0.07] text-white font-bold px-8 py-5 rounded-full hover:bg-white/12 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Online anfragen
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </div>
    </Layout>
  );
}
