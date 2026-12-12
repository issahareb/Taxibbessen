import { useRef, useEffect, useState } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { getPageMeta } from "@/page-meta-manifest";
import { HOME_FAQ as FAQ_ITEMS } from "@/content/home";
import { Link } from "wouter";
import "./taxi-home.css";
import { CookieBanner } from "@/components/CookieBanner";
import { Layout } from "@/components/Layout";
import { HeroBookingWidget } from "@/components/HeroBookingWidget";
import { Phone, CalendarClock, ArrowRight, Mail, Globe, MessageCircle, ChevronDown } from "lucide-react";
import { m as motion, useInView } from "framer-motion";
import { useLanguage } from "@/i18n/useLanguage";
import { createFrameSequence, drawCover, prefersLessMedia, isPhoneViewport } from "@/lib/frame-scrubber";
import { DesktopScrollVideo } from "@/components/DesktopScrollVideo";

const SERVICE_ITEMS = [
  { src: "krankenfahrten.webp",    titleKey: "hero_service2_title", descKey: "hero_service2_desc", href: "/krankenfahrten-essen/" },
  { src: "geschaeftsfahrten.webp", titleKey: "hero_service1_title", descKey: "hero_service1_desc", href: "/fahrzeuge/" },
  { src: "flughafentransfer.webp", titleKey: "hero_service3_title", descKey: "hero_service3_desc", href: "/flughafentransfer-essen-duesseldorf/" },
  { src: "kurierdokumente.webp",   titleKey: "hero_service4_title", descKey: "hero_service4_desc", href: "/kurierdienst-essen/" },
  { src: "kurierdienst.webp",      titleKey: "hero_service5_title", descKey: "hero_service5_desc", href: "/kurierdienst-essen/" },
  { src: "hauszuhaus.webp",        titleKey: "hero_service6_title", descKey: "hero_service6_desc", href: "/book" },
] as const;

function ServicesRevealSection() {
  const { t, lang } = useLanguage();
  const base = import.meta.env.BASE_URL;
  return (
    <div className="service-list">
      {SERVICE_ITEMS.map(({ src, titleKey, descKey, href }, i) => (
        <Link key={src} className="service-item" href={href}>
          <div className="service-art" aria-hidden="true">
            <img src={base + "icons/line/" + src} alt="" width="440" height="200" loading="lazy" decoding="async" />
            <svg viewBox="0 0 170 25" fill="none">
              <path pathLength="1" d={[
                "M1 17H54L60 11L66 21L72 2L79 22L86 13L92 17H169",
                "M1 18H65Q72 18 78 12T92 6H169",
                "M1 21H48Q70 21 87 12T138 3H169",
                "M1 18H69L84 6L99 18H169",
                "M1 17H40M50 17H105M113 17H169",
                "M1 18H66V10L84 1L102 10V18H169",
              ][i]} />
            </svg>
          </div>
          <div>
            <h3>{t(titleKey)}</h3>
            <p>{t(descKey)}</p>
          </div>
          <span>{lang === "de" ? (href === "/book" ? "Fahrt anfragen" : href === "/fahrzeuge/" ? "Fahrzeuge ansehen" : "Mehr erfahren") : t("story_cta")}</span>
        </Link>
      ))}
    </div>
  );
}

function AeoFaktenblock() {
  return (
    <section
      aria-label="Offizielle Informationen zur Taxi B&B GmbH"
      className="py-12 sm:py-16 relative"
      style={{ zIndex: 2 }}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-12 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5 }}
          className="rounded-2xl border border-white/10 bg-[#151a21] px-6 py-7 sm:px-10 sm:py-9"
        >
          <p className="text-[10px] font-black text-primary/70 uppercase tracking-[0.35em] mb-4">
            Offizielle Informationen · Taxi B&amp;B GmbH
          </p>
          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
            {[
              ["Unternehmen", "Taxi B&B GmbH"],
              ["Rechtsform", "GmbH (HRB 36284 Essen)"],
              ["Gegründet", "1992 in Essen"],
              ["Standort", "Menzelstraße 8-10, 45147 Essen-Holsterhausen"],
              ["Telefon", "0201 707060"],
              ["Website", "taxibbessen.de"],
              ["Erreichbarkeit", "24 Stunden, 7 Tage die Woche"],
              ["Leistungen", "Taxiservice, Krankenfahrten, Dialysefahrten, Flughafentransfer, Großraumtaxi (bis 7 Pers.), Kurierdienst, Geschäftsfahrten"],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5">
                <dt className="text-white/75 text-[11px] uppercase tracking-wider font-semibold">{label}</dt>
                <dd className="text-white/80 leading-snug">{value}</dd>
              </div>
            ))}
          </dl>
        </motion.div>
      </div>
    </section>
  );
}

function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section
      id="faq"
      className="py-20 sm:py-28 relative"
      style={{ zIndex: 2 }}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false }}
          transition={{ duration: 0.5 }}
          className="mb-12 text-center"
        >
          <span className="text-[13px] font-black text-primary uppercase tracking-[0.45em] mb-4 block">
            Häufige Fragen & Unsere Antworten
          </span>
          <h2
            className="font-display font-black uppercase tracking-tighter leading-none"
            style={{ fontSize: "clamp(2rem,5vw,3.5rem)" }}
          >
            Ihre Fragen,<br />
            <span className="text-white/70">unsere Antworten</span>
          </h2>
        </motion.div>

        <div className="max-w-2xl mx-auto rounded-3xl border border-white/10 bg-[#151a21] overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.28)] divide-y divide-white/[0.06]">
          {FAQ_ITEMS.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: "-40px" }}
              transition={{ duration: 0.4, delay: idx * 0.04 }}
              className={`transition-colors ${
                openIdx === idx ? "bg-white/[0.045]" : "hover:bg-white/[0.025]"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="w-full flex items-start justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-left group"
                aria-expanded={openIdx === idx}
                aria-controls={`faq-answer-${idx}`}
              >
                <span className="text-sm sm:text-base font-bold text-white/85 group-hover:text-white transition-colors leading-snug pr-2">
                  {item.q}
                </span>
                <ChevronDown
                  className={`w-5 h-5 shrink-0 text-primary/80 transition-transform duration-300 mt-0.5 ${
                    openIdx === idx ? "rotate-180" : ""
                  }`}
                />
              </button>
              <motion.div
                initial={false}
                animate={{ height: openIdx === idx ? "auto" : 0, opacity: openIdx === idx ? 1 : 0 }}
                transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                aria-hidden={openIdx !== idx}
                inert={openIdx !== idx}
                id={`faq-answer-${idx}`}
                className="overflow-hidden"
              >
                <p className="text-sm text-white/80 leading-relaxed px-5 sm:px-6 pb-5">
                  {item.a}
                  {item.source && <> <a href={item.source.url} className="underline underline-offset-2">{item.source.label}</a></>}
                </p>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [phoneViewport, setPhoneViewport] = useState(isPhoneViewport);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setPhoneViewport(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const { t, lang } = useLanguage();
  const [headline, availability, since, call, request] = {
    de: ["Taxi in Essen.", "Rund um die Uhr.", "Seit 1992", "Jetzt anrufen", "Fahrt anfragen"],
    en: ["Taxi in Essen.", "Around the clock.", "Since 1992", "Call now", "Request a ride"],
    fr: ["Taxi à Essen.", "24 h sur 24.", "Depuis 1992", "Appeler", "Demander un taxi"],
    tr: ["Essen’de taksi.", "Günün her saati.", "1992’den beri", "Hemen ara", "Taksi iste"],
    ar: ["تاكسي في إسن", "على مدار الساعة", "منذ 1992", "اتصل الآن", "طلب رحلة"],
  }[lang];
  const openRequest = () => window.dispatchEvent(new Event("taxi:request"));

  const imgRef = useRef<HTMLCanvasElement>(null);
  const sharpOverlayRef = useRef<HTMLImageElement>(null);
  const servicesRef = useRef<HTMLElement>(null);
  const ctaHeadingRef = useRef<HTMLParagraphElement>(null);
  const ctaInView = useInView(ctaHeadingRef, { amount: 0.3, margin: "0px 0px 5% 0px" });
  const heroLayerRef = useRef<HTMLDivElement>(null);
  const storyImgRef = useRef<HTMLCanvasElement>(null);
  const storyLayerRef = useRef<HTMLDivElement>(null);
  const storySectionRef = useRef<HTMLElement>(null);
  const ctaSectionRef = useRef<HTMLElement>(null);
  const ctaImgRef = useRef<HTMLCanvasElement>(null);
  const ctaLayerRef = useRef<HTMLDivElement>(null);

  const { title: _homeTitle, description: _homeDesc } = getPageMeta('/');
  usePageMeta({
    title: _homeTitle,
    description: _homeDesc,
  });

  // Section anchors become available after React mounts. Booking anchors open the dialog.
  useEffect(() => {
    const id = window.location.hash.replace(/^#/, "");
    if (!id || id === "anfrage" || id === "fahrtanfrage") return;
    let tries = 0;
    const tryScroll = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "auto", block: "start" });
        return;
      }
      if (tries++ < 20) requestAnimationFrame(tryScroll);
    };
    requestAnimationFrame(tryScroll);
  }, []);

  // Image-sequence scrubber - bulletproof on iOS Safari, no <video> black-frame issues
  // Keep the original sharp poster. Frames 1–6 pull the taxi backwards
  // relative to that still; start the moving sequence at frame 7 instead.
  const HERO_FIRST_FRAME = 7;
  const FRAME_COUNT = 97 - HERO_FIRST_FRAME + 1;
  const framePath = (n: number) =>
    `${import.meta.env.BASE_URL}hero-frames/frame_${String(n + HERO_FIRST_FRAME - 1).padStart(3, "0")}.jpg`;

  useEffect(() => {
    const canvas = imgRef.current;
    const heroLayer = heroLayerRef.current;
    if (!canvas || !phoneViewport || prefersLessMedia()) return;

    let heroTargetOpacity = 1;
    let paintedIndex = -1;
    // Hero fades out on its OWN scroll progress - fully decoupled from the
    // story effect so there is zero coupling / silver-bleed risk.
    const getHeroOpacity = () => {
      const servicesEl = servicesRef.current;
      const servicesTop = servicesEl
        ? servicesEl.getBoundingClientRect().top + window.scrollY
        : window.innerHeight * 1.5;
      const vh = window.innerHeight;
      return Math.min(Math.max(1 - (window.scrollY - (servicesTop + vh * 0.15)) / (vh * 0.35), 0), 1);
    };

    // Warm the bounded decode window before the first gesture. The poster
    // stays visible until a decoded frame can actually be painted.
    // Keep two frames ready while idle. Expand on the first scroll gesture.
    const sequence = createFrameSequence(FRAME_COUNT, framePath, {
      concurrency: 2,
      windowRadius: 6,
      warmupRadius: 1,
      prioritizeCurrentAfterWarmup: true,
      onReady: () => requestRender(),
    });
    if (window.scrollY > 0) sequence.finishWarmup();

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let lastTimestamp = 0;
    let disposed = false;
    function requestRender() {
      if (!disposed && !rafId) rafId = requestAnimationFrame(rafLoop);
    }

    const getProgress = () => {
      const servicesEl = servicesRef.current;
      const servicesTop = servicesEl
        ? servicesEl.getBoundingClientRect().top + window.scrollY
        : window.innerHeight * 1.5;
      return Math.min(Math.max(window.scrollY / Math.max(servicesTop, 1), 0), 1);
    };

    const rafLoop = (timestamp: number) => {
      rafId = 0;
      const delta = Math.min((timestamp - lastTimestamp) / 1000 || 1 / 60, 0.05);
      lastTimestamp = timestamp;
      currentProgress += (targetProgress - currentProgress) * (1 - Math.exp(-8 * delta));
      const settled = Math.abs(targetProgress - currentProgress) <= 0.0001;
      if (settled) currentProgress = targetProgress;
      const idx = Math.round(currentProgress * (FRAME_COUNT - 1));
      if (heroTargetOpacity > 0.01 && idx !== paintedIndex) {
        const frame = sequence.exact(idx);
        if (frame) {
          drawCover(canvas, frame);
          paintedIndex = idx;
        }
      }
      if (sharpOverlayRef.current) {
        // Keep the poster until the canvas has a drawable frame.
        const sharpOpacity = paintedIndex < 0 ? 1 : Math.max(0, 1 - currentProgress * 25);
        sharpOverlayRef.current.style.opacity = String(sharpOpacity);
      }
      if (heroLayer) heroLayer.style.opacity = String(heroTargetOpacity);
      if (!settled) requestRender();
    };

    const onScroll = () => {
      // Idempotent fallback for restored scroll positions.
      sequence.finishWarmup();
      sequence.start();
      targetProgress = getProgress();
      heroTargetOpacity = getHeroOpacity();
      requestRender();
    };

    // Begin decoding immediately; keep the existing sharp poster during warmup.
    targetProgress = getProgress();
    heroTargetOpacity = getHeroOpacity();
    currentProgress = targetProgress;
    sequence.start();
    const onResize = () => {
      paintedIndex = -1;
      targetProgress = getProgress();
      heroTargetOpacity = getHeroOpacity();
      requestRender();
    };
    window.addEventListener("touchmove", sequence.finishWarmup, { passive: true, once: true });
    window.addEventListener("wheel", sequence.finishWarmup, { passive: true, once: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pageshow", onResize);
    requestRender();

    return () => {
      disposed = true;
      window.removeEventListener("touchmove", sequence.finishWarmup);
      window.removeEventListener("wheel", sequence.finishWarmup);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pageshow", onResize);
      if (rafId) cancelAnimationFrame(rafId);
      sequence.destroy();
    };
  }, [phoneViewport]);

  // ─── Story-section scroll video - second image-sequence, fades in at the
  // story section and reaches its last frame at the CTA section ───
  const STORY_FRAME_COUNT = 120;
  const storyFramePath = (n: number) =>
    `${import.meta.env.BASE_URL}scroll-city-plates-20261026/frame_${String(n).padStart(3, "0")}.webp`;

  useEffect(() => {
    const canvas = storyImgRef.current;
    const layer = storyLayerRef.current;
    // Observe the services section - the story animation begins while it's on screen,
    // so starting frame downloads then gives enough lead time before they're needed.
    const triggerEl = servicesRef.current;
    if (!canvas || !layer || !triggerEl) return;
    const animateFrames = phoneViewport && !prefersLessMedia();

    const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

    const sequence = createFrameSequence(STORY_FRAME_COUNT, storyFramePath, { onReady: () => requestRender() });

    let targetProgress = 0;
    let currentProgress = 0;
    let targetOpacity = 0;
    let currentOpacity = 0;
    let lastFrame = -1;
    let rafId = 0;
    let lastTimestamp = 0;
    let disposed = false;
    function requestRender() {
      if (!disposed && !rafId) rafId = requestAnimationFrame(rafLoop);
    }
    const measure = () => {
      const servicesEl = servicesRef.current;
      const s = storySectionRef.current;
      const vh = window.innerHeight;
      const servicesTop = servicesEl ? servicesEl.getBoundingClientRect().top + window.scrollY : 0;
      const storyTop = s ? s.getBoundingClientRect().top + window.scrollY : servicesTop + vh * 3;
      // Hero fades out via its own decoupled opacity - story can now safely
      // rise AFTER servicesTop (heading area covered by the black band) without
      // any silver-taxi bleed risk.
      const opacity = clamp((window.scrollY - (servicesTop + vh * 0.55)) / (vh * 0.35), 0, 1);
      // Start scrubbing once the heading's black band has scrolled up off the
      // top (the cards are on screen and enough of the frame is visible).
      const appear = servicesTop + vh * 0.4;
      // Reaches its last frame just ABOVE the story section's taxi-sign photo.
      const finish = storyTop;
      const progress = clamp((window.scrollY - appear) / Math.max(finish - appear, 1), 0, 1);
      return { progress, opacity };
    };

    const update = () => {
      const m = measure();
      targetProgress = m.progress;
      targetOpacity = m.opacity;
      requestRender();
    };

    const rafLoop = (timestamp: number) => {
      rafId = 0;
      const delta = Math.min((timestamp - lastTimestamp) / 1000 || 1 / 60, 0.05);
      lastTimestamp = timestamp;
      currentProgress += (targetProgress - currentProgress) * (1 - Math.exp(-8 * delta));
      // Opacity is NOT lerped - the measure() ramp already gives a smooth
      // linear fade; lerping on top just adds lag that lets the silver hero
      // bleed through at fast scroll speeds.
      currentOpacity = targetOpacity;
      if (animateFrames && currentOpacity > 0.01) {
        const idx = Math.min(
          STORY_FRAME_COUNT - 1,
          Math.max(0, Math.round(currentProgress * (STORY_FRAME_COUNT - 1))),
        );
        if (idx !== lastFrame) {
          const exact = sequence.exact(idx);
          const frame = exact ?? sequence.nearest(idx);
          if (frame) {
            drawCover(canvas, frame);
            // A fallback must not mark the requested frame as painted: onReady
            // must replace it when the exact frame finishes decoding.
            lastFrame = exact ? idx : -1;
          }
        }
      }
      layer.style.opacity = String(currentOpacity);
      if (Math.abs(targetProgress - currentProgress) > 0.0001) requestRender();
    };

    const onScroll = () => {
      update();
      if (animateFrames && triggerEl.getBoundingClientRect().top <= window.innerHeight * 0.65) sequence.start();
    };
    const onResize = () => { lastFrame = -1; onScroll(); };

    // Keep the first swipe's bandwidth for the hero. Warm the city sequence
    // as the services section approaches, including on restored scrolls.
    onScroll();
    currentProgress = targetProgress;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (rafId) cancelAnimationFrame(rafId);
      sequence.destroy();
    };
  }, [phoneViewport]);

  // ─── Third image-sequence - the "second video". Softly crossfades IN over
  // the story clip around the reviews section and scrubs through to the CTA,
  // where it holds its last frame. ───
  const CTA_FRAME_COUNT = 120;
  const ctaFramePath = (n: number) =>
    `${import.meta.env.BASE_URL}scroll-transfer-plates-20261026/frame_${String(n).padStart(3, "0")}.webp`;

  useEffect(() => {
    const canvas = ctaImgRef.current;
    const layer = ctaLayerRef.current;
    const sectionEl = ctaSectionRef.current;
    if (!canvas || !layer || !sectionEl) return;
    const animateFrames = phoneViewport && !prefersLessMedia();

    const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

    const sequence = createFrameSequence(CTA_FRAME_COUNT, ctaFramePath, { onReady: () => requestRender() });

    let targetProgress = 0;
    let currentProgress = 0;
    let targetOpacity = 0;
    let currentOpacity = 0;
    let lastFrame = -1;
    let rafId = 0;
    let lastTimestamp = 0;
    let disposed = false;
    function requestRender() {
      if (!disposed && !rafId) rafId = requestAnimationFrame(rafLoop);
    }
    let started = false;


    const measure = () => {
      const s = storySectionRef.current;
      const faqEl = document.getElementById("faq");
      const vh = window.innerHeight;
      const storyTop = s ? s.getBoundingClientRect().top + window.scrollY : 0;
      const faqRect = faqEl ? faqEl.getBoundingClientRect() : null;
      const faqTop = faqRect ? faqRect.top + window.scrollY : storyTop + vh * 4;
      // The last clip takes over right BELOW the story section's taxi-sign photo.
      // Start the fade early enough that it is fully opaque BEFORE the photo
      // bottom - while the photo still covers the background - so the story clip
      // is completely replaced; directly below the photo only this clip shows.
      const appear = storyTop + vh * 0.1;
      const finish = Math.max(faqTop + vh * 0.8, appear + vh);
      const progress = clamp((window.scrollY - appear) / Math.max(finish - appear, 1), 0, 1);
      // Fade in slowly over half a viewport - prevents flicker when scrolling up fast.
      const fadeIn = clamp((window.scrollY - appear) / (vh * 0.5), 0, 1);
      const fadeOut = clamp(1 - (window.scrollY - finish) / (vh * 0.5), 0, 1);
      const opacity = Math.min(fadeIn, fadeOut);
      return { progress, opacity };
    };

    const update = () => {
      const m = measure();
      targetProgress = m.progress;
      targetOpacity = m.opacity;
      requestRender();
    };

    const rafLoop = (timestamp: number) => {
      rafId = 0;
      const delta = Math.min((timestamp - lastTimestamp) / 1000 || 1 / 60, 0.05);
      lastTimestamp = timestamp;
      currentProgress += (targetProgress - currentProgress) * (1 - Math.exp(-8 * delta));
      // Opacity is NOT lerped - the measure() ramp is the smooth transition.
      currentOpacity = targetOpacity;
      if (animateFrames && currentOpacity > 0.01) {
        const idx = Math.min(
          CTA_FRAME_COUNT - 1,
          Math.max(0, Math.round(currentProgress * (CTA_FRAME_COUNT - 1))),
        );
        if (idx !== lastFrame) {
          const exact = sequence.exact(idx);
          const frame = exact ?? sequence.nearest(idx);
          if (frame) {
            drawCover(canvas, frame);
            // A fallback must not mark the requested frame as painted: onReady
            // must replace it when the exact frame finishes decoding.
            lastFrame = exact ? idx : -1;
          }
        }
      }
      layer.style.opacity = String(currentOpacity);
      if (Math.abs(targetProgress - currentProgress) > 0.0001) requestRender();
    };

    const onScroll = () => update();
    const onResize = () => { lastFrame = -1; update(); };

    const startLoop = () => {
      if (started) return;
      started = true;
      update();
      currentProgress = targetProgress;
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize);
      if (Math.abs(targetProgress - currentProgress) > 0.0001) requestRender();
    };

    // This background starts at the story section, well before the CTA form.
    // Warm it relative to that actual entrance, including restored scroll positions.
    startLoop();

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (animateFrames) sequence.start();
    }, { rootMargin: '150% 0px' });
    observer.observe(storySectionRef.current ?? sectionEl);

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (rafId) cancelAnimationFrame(rafId);
      sequence.destroy();
    };
  }, [phoneViewport]);

  return (
    <Layout>
      <div>
        {/* ─── FIXED IMAGE-SEQUENCE BACKGROUND - spans Hero + Services ─── */}
        <div ref={heroLayerRef} className="fixed top-0 left-0 w-full h-screen overflow-hidden pointer-events-none" style={{ height: "100lvh", zIndex: 1, backgroundColor: "#0b0a08" }}>
          {/* Mobil: scroll-gesteuerte Bildsequenz auf Canvas */}
          <canvas
            ref={imgRef}
            aria-hidden
            className="md:hidden block w-full h-full"
            // Match the retained poster's crop: the generated frames are
            // slightly wider and vertically offset. Overscan covers all edges.
            style={{ transform: "translateY(2%) scale(1.05)", transformOrigin: "center" }}
          />
          {/* LCP-Bild auf Mobile: fetchpriority="high" stellt sicher, dass der Browser
              es sofort mit höchster Priorität lädt - direkter Effekt auf LCP-Score */}
          <picture>
            <source media="(min-width: 768px)" srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
            <source type="image/avif" srcSet={`${import.meta.env.BASE_URL}hero-sharp-540w.avif 540w, ${import.meta.env.BASE_URL}hero-sharp-824w.avif 824w, ${import.meta.env.BASE_URL}hero-sharp-943w.avif 943w`} sizes="100vw" />
          <img
            ref={sharpOverlayRef}
            src={`${import.meta.env.BASE_URL}hero-sharp.webp`}
            srcSet={`${import.meta.env.BASE_URL}hero-sharp-540w.webp 540w, ${import.meta.env.BASE_URL}hero-sharp-824w.webp 824w, ${import.meta.env.BASE_URL}hero-sharp.webp 943w`}
            sizes="100vw"
            alt="Mercedes-Taxis von Taxi B&amp;B vor der Zentrale in Essen-Holsterhausen"
            aria-hidden
            width="1080"
            height="1920"
            fetchPriority="high"
            decoding="sync"
            className="md:hidden absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: "center", opacity: 1 }}
          />
          </picture>
          {/* Ab Tablet: Video, per Scroll gesteuert (src/desktop-video-scroll.ts) */}
          <DesktopScrollVideo name="hero-plates-20261026" />
          {/* Wasserzeichen der KI-Quelle unten rechts abdecken */}
          <div
            className="absolute bottom-0 right-0 pointer-events-none"
            style={{ width: 160, height: 48, background: "linear-gradient(to top left, #0b0a08 30%, transparent 100%)" }}
          />
        </div>

        {/* ─── CITY RIDE SCROLL BACKGROUND ─── */}
        <div
          ref={storyLayerRef}
          className="fixed top-0 left-0 w-full h-screen overflow-hidden pointer-events-none"
          style={{ height: "100lvh", zIndex: 1, opacity: 0, backgroundColor: "#100f12" }}
        >
          <img src={`${import.meta.env.BASE_URL}scroll-city-plates-20261026/frame_001.webp`} alt="" aria-hidden loading="lazy" decoding="async" className="md:hidden absolute inset-0 w-full h-full object-cover" />
          <canvas
            ref={storyImgRef}
            aria-hidden
            className="md:hidden relative block w-full h-full"
          />
          <DesktopScrollVideo name="city-plates-20261026" />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(to bottom, rgba(8,10,16,0.22) 0%, rgba(8,10,16,0.08) 45%, rgba(8,10,16,0.25) 100%)" }}
          />
        </div>

        {/* ─── CTA/AIRPORT BACKGROUND ─── */}
        <div
          ref={ctaLayerRef}
          className="fixed top-0 left-0 w-full h-screen overflow-hidden pointer-events-none"
          style={{ height: "100lvh", zIndex: 1, opacity: 0, backgroundColor: "#100a0a" }}
        >
          <img src={`${import.meta.env.BASE_URL}scroll-transfer-plates-20261026/frame_001.webp`} alt="" aria-hidden loading="lazy" decoding="async" className="md:hidden absolute inset-0 w-full h-full object-cover" />
          <canvas
            ref={ctaImgRef}
            aria-hidden
            className="md:hidden relative block w-full h-full"
          />
          {/* Ab Tablet: Video, per Scroll gesteuert */}
          <DesktopScrollVideo name="transfer-plates-20261026" />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(to bottom, rgba(8,10,16,0.22) 0%, rgba(8,10,16,0.08) 45%, rgba(8,10,16,0.25) 100%)" }}
          />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(to bottom, rgba(8,10,16,0.22) 0%, rgba(8,10,16,0.08) 45%, rgba(8,10,16,0.25) 100%)" }}
          />
        </div>

        <section className="taxi-hero">
          <div className="hero-title" id="hero-heading">
            <p>{since}</p>
            <h1>{headline}<br /><span>{availability}</span></h1>
          </div>
          <div className="hero-actions">
            <a id="hero-call-cta" data-track="phone_hero" href="tel:+49201707060">
              <Phone aria-hidden="true" />
              <span>{call}<strong dir="ltr">0201 707060</strong></span>
            </a>
            <button type="button" data-track="booking_cta" aria-haspopup="dialog" onClick={openRequest}>
              <CalendarClock aria-hidden="true" />{request}
            </button>
            <a data-track="whatsapp_hero" href="https://wa.me/491711111535" target="_blank" rel="noopener noreferrer">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-[#25D366]" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>WhatsApp
            </a>
          </div>
        </section>
        <CookieBanner />
        <HeroBookingWidget />
        <div className="taxi-quick" aria-label="Taxi B&B">
          <a data-track="phone_sticky" href="tel:+49201707060"><Phone size={17} />{call}</a>
          <button type="button" data-track="booking_cta" aria-haspopup="dialog" onClick={openRequest}><CalendarClock size={17} />{request}</button>
        </div>

        {/* ─── SERVICES ─── */}
        {/* Fixed video (at last frame) shines through as background */}
        <section id="leistungen" ref={servicesRef} className="py-24 lg:py-32 relative" style={{ zIndex: 2 }}>
          {/* Voll deckende Abdunklung - exakt wie deployed, dunkel→leicht→dunkel, kein schwebendes Band */}
          <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(to bottom, hsl(220,20%,4%) 0%, rgba(8,10,16,0.52) 20%, rgba(8,10,16,0.52) 80%, rgba(8,10,16,0.18) 100%)" }} />
          <div className="container mx-auto px-4 sm:px-6 lg:px-12 relative z-10">

            <div className="service-intro">
              <h2>{lang === "de" ? "Unsere Leistungen" : t("feat_title")}</h2>
              <p>{lang === "de" ? "Wir fahren Sie durch Essen, zum Flughafen und auf längeren Strecken. Wählen Sie aus, was Sie für Ihre Fahrt brauchen." : t("feat_subtitle")}</p>
            </div>

            <ServicesRevealSection />

            {/* ── 3 Badge-Logos am Ende der Services-Section ── */}
            <div className="mt-16 pt-10 border-t border-white/[0.07] grid grid-cols-3 gap-6">
              {[
                { src: "icons/247.png",        label: "24 Std., 7 Tage\ndie Woche",        delay: 0 },
                { src: "icons/grossraum7.png", label: "Großraumtaxis\nfür 7 Personen",   delay: 0.2 },
                { src: "icons/bundesweit.png", label: "Essen, Bundesweit\n& Ausland",       delay: 0.4 },
              ].map(({ src, label, delay }) => (
                <motion.div
                  key={src}
                  initial={{ opacity: 0, y: 28, scale: 0.92 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: false, margin: "-40px" }}
                  transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col items-center text-center gap-3"
                >
                  <picture>
                    <source type="image/avif" srcSet={`${import.meta.env.BASE_URL}${src.replace(/\.png$/, ".avif")}`} />
                    <source type="image/webp" srcSet={`${import.meta.env.BASE_URL}${src.replace(/\.png$/, ".webp")}`} />
                    <img
                      src={`${import.meta.env.BASE_URL}${src}`}
                      alt={label}
                      width="64"
                      height="64"
                      loading="lazy"
                      decoding="async"
                      className="h-16 w-auto object-contain"
                      style={{ mixBlendMode: "screen", filter: "contrast(2) brightness(1.1)" }}
                    />
                  </picture>
                  <span className="text-[10px] font-bold tracking-wide text-white/80 leading-tight whitespace-pre-line uppercase">
                    {label}
                  </span>
                </motion.div>
              ))}
            </div>

          </div>
        </section>

        {/* ─── BEWERTUNGS-CTA ─── */}
        <section className="py-16 sm:py-20 relative" style={{ zIndex: 2 }}>
          <div className="container mx-auto px-4 sm:px-6 lg:px-12">
            <motion.div
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: "-60px" }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-2xl mx-auto rounded-[24px] border border-primary/25 bg-[#151a21] shadow-[0_8px_40px_rgba(0,0,0,0.45)] p-8 sm:p-10 text-center"
            >
              {/* Sterne */}
              <div className="flex items-center justify-center gap-1.5 mb-4">
                {[1,2,3,4].map((n) => (
                  <svg key={n} className="w-7 h-7 text-primary" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
                {/* 5. Stern: 80% gefüllt für 4,8 */}
                <svg className="w-7 h-7" viewBox="0 0 20 20">
                  <defs>
                    <linearGradient id="star48">
                      <stop offset="80%" stopColor="#FFC107" />
                      <stop offset="80%" stopColor="rgba(255,255,255,0.2)" />
                    </linearGradient>
                  </defs>
                  <path fill="url(#star48)" d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              <p className="text-[11px] font-black text-primary uppercase tracking-[0.4em] mb-3">4,8 von 5 Sternen · Google</p>
              <h2 className="font-display font-black uppercase tracking-tighter leading-none mb-3" style={{ fontSize: "clamp(1.6rem,4vw,2.8rem)" }}>
                Zufrieden mit unserer Fahrt?
              </h2>
              <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-7 max-w-sm mx-auto">
                Helfen Sie anderen Fahrgästen und hinterlassen Sie uns eine Bewertung auf Google. Es dauert nur eine Minute.
              </p>
              <a
                href="https://www.google.com/maps/place/BB+Taxi+Essen,+Menzelstra%C3%9Fe+8-10,+45147+Essen/@51.44145,6.98577,16z/data=!4m6!3m5!1s0x47b8c2c2c2e3a687:0x62c65c2ad983a6f2!8m2!3d51.44145!4d6.98577!16s%2Fg%2F11vd3lt6kg"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center gap-2.5 bg-primary text-black font-semibold text-sm px-6 py-3 rounded-xl hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Jetzt auf Google bewerten
              </a>
            </motion.div>
          </div>
        </section>

        {/* ─── STORY SECTION ─── */}
        <section id="geschichte" ref={storySectionRef} className="py-24 lg:py-40 relative" style={{ zIndex: 2 }}>
          <div className="container mx-auto px-4 sm:px-6 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-28 items-center">
              {/* Image */}
              <motion.div
                initial={{ opacity: 0, x: -40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: false }}
                transition={{ duration: 0.8 }}
                className="relative"
              >
                <div className="aspect-[4/5] rounded-[40px] overflow-hidden bg-muted">
                  <img
                    src={`${import.meta.env.BASE_URL}story-bg.webp`}
                    srcSet={`${import.meta.env.BASE_URL}story-bg-400w.webp 400w, ${import.meta.env.BASE_URL}story-bg-800w.webp 800w, ${import.meta.env.BASE_URL}story-bg.webp 1x`}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    alt="Taxi B&B"
                    width="800"
                    height="1000"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-all duration-1000"
                  />
                </div>
                <div className="absolute -bottom-8 -right-6 lg:-right-10 w-44 h-44 rounded-[28px] p-6 flex flex-col justify-end shadow-2xl"
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    border: "1px solid rgba(255,255,255,0.18)",
                    boxShadow: "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.15)",
                  }}
                >
                  <span className="text-5xl font-display font-black leading-none mb-1" style={{ color: "#FFC107" }}>30+</span>
                  <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: "#FFC107CC" }}>Jahre Erfahrung</span>
                </div>
              </motion.div>

              {/* Text */}
              <motion.div
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: false }}
                transition={{ duration: 0.8 }}
                className="rounded-[24px] border border-white/[0.1] bg-[#151a21] shadow-[0_8px_32px_rgba(0,0,0,0.4)] p-8 lg:p-12"
              >
                <span className="text-[11px] font-black text-primary uppercase tracking-[0.45em] mb-6 block">
                  {t("story_pre")}
                </span>
                <h2 className="font-display font-black uppercase tracking-tighter mb-8 leading-[0.9]" style={{ fontSize: "clamp(2.5rem,6vw,5rem)" }}>
                  {t("story_h1")}<br />
                  <span className="text-white/75">{t("story_h2")}</span>
                </h2>
                <p className="text-lg text-white/80 leading-relaxed mb-10 font-medium">
                  {t("story_text")}
                </p>
                <Link href="/ueber-uns/" className="inline-flex items-center gap-4 text-sm font-black uppercase tracking-[0.2em] hover:text-primary transition-colors group">
                  {t("story_cta")}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
                </Link>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ─── CTA / KONTAKT ─── */}
        <section id="kontakt" ref={ctaSectionRef} className="py-20 sm:py-28 relative overflow-hidden" style={{ zIndex: 2 }}>
          <div className="absolute inset-0 opacity-[0.035]">
            <div className="w-full h-full" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,193,7,0.4) 1px, transparent 0)", backgroundSize: "32px 32px" }} />
          </div>
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="inline-block rounded-[24px] border border-white/[0.1] bg-[#151a21] shadow-[0_8px_32px_rgba(0,0,0,0.4)] p-8 lg:p-12 mb-10 max-w-full">
            {/* Semantic section heading */}
            <h2 className="text-[11px] font-black text-primary uppercase tracking-[0.45em] mb-5 block">
              Anfrage &amp; Kontakt
            </h2>
            {/* Visual reveal heading - decorative sub-headline */}
            <p
              ref={ctaHeadingRef}
              className="font-display font-black uppercase tracking-tighter mb-6 leading-[1.05]"
              style={{ fontSize: "clamp(1.85rem, 6.8vw, 5rem)" }}
            >
              {/* Lines 1 & 2 - static */}
              <span className="block text-white/90 whitespace-nowrap">Jetzt Ihre</span>
              <span className="block text-white/90 whitespace-nowrap">nächste Fahrt</span>
              {/* Line 3 - animiert einblenden */}
              <span className="block overflow-hidden pt-[0.08em] pb-[0.14em]">
                <motion.span
                  className="inline-block text-primary"
                  initial={{ y: "130%", scale: 0.9 }}
                  animate={ctaInView ? { y: "0%", scale: 1 } : { y: "130%", scale: 0.9 }}
                  transition={{ type: "spring", stiffness: 170, damping: 12, delay: 0.1 }}
                >
                  anfragen!
                </motion.span>
              </span>
            </p>
            <p className="text-base sm:text-lg max-w-xl text-muted-foreground leading-relaxed">
              {t("cta_sub")}
            </p>
            </div>
            <div className="contact-actions" aria-label="Kontaktmöglichkeiten">
              <a href="tel:0201707060" data-track="phone_contact" className="contact-action contact-action-primary">
                <Phone aria-hidden="true" /><span><strong>Jetzt anrufen</strong><small>0201 707060 · rund um die Uhr</small></span><ArrowRight aria-hidden="true" />
              </a>
              <a href="https://wa.me/491711111535" target="_blank" rel="noopener noreferrer" data-track="whatsapp_contact" className="contact-action">
                <MessageCircle aria-hidden="true" /><span><strong>WhatsApp</strong><small>Fahrtwunsch schreiben</small></span><ArrowRight aria-hidden="true" />
              </a>
              <a href="mailto:taxibb@outlook.com" data-track="email_contact" className="contact-action">
                <Mail aria-hidden="true" /><span><strong>E-Mail</strong><small>taxibb@outlook.com</small></span><ArrowRight aria-hidden="true" />
              </a>
              <button type="button" onClick={openRequest} aria-haspopup="dialog" data-track="booking_cta" className="contact-action text-left">
                <Globe aria-hidden="true" /><span><strong>Online anfragen</strong><small>Fahrtdetails im Formular senden</small></span><ArrowRight aria-hidden="true" />
              </button>
            </div>

          </div>
        </section>

        {/* ─── AEO-Faktenblock ─── */}
        <AeoFaktenblock />

        {/* ─── FAQ ─── */}
        <FAQSection />

      </div>
    </Layout>
  );
}
