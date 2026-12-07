import type { ReactNode } from "react";
import { ContentPageTemplate } from "@/components/DistrictPageTemplate";

interface FAQItem { q: string; a: string; }
interface RelatedLink { href: string; label: string; }
interface ContentSection { h2: string; body: ReactNode; }

interface ServicePageTemplateProps {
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
}

/** Leistungsseiten: gleiches offenes Layout wie die Stadtteil-Seiten, ohne Routen-Panel. */
export function ServicePageTemplate(props: ServicePageTemplateProps) {
  const { h1 } = props;
  const service = h1.includes("Flughafen") ? "Flughafentransfer" : h1.includes("Großraum") ? "Großraumtaxi" : h1.includes("Kranken") || h1.includes("Dialyse") ? "Krankenfahrt" : h1.includes("Kurier") ? "Kurierfahrt" : "";
  const bookingHref = service ? `/?service=${encodeURIComponent(service)}#fahrtanfrage` : "/#fahrtanfrage";
  return <ContentPageTemplate {...props} variant="service" bookingHref={bookingHref} />;
}
