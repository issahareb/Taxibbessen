import { createFrameSequence, drawCover, isPhoneViewport, prefersLessMedia } from "./frame-scrubber";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function sceneFrame(progress: number, count: number) {
  const frame = Math.round(clamp(progress) * (count - 1));
  return {
    sheet: Math.floor(frame / 6),
    tile: frame % 6,
    preview: Math.floor(frame / 2),
  };
}

function createScene(
  name: "hero" | "city" | "transfer",
  canvas: HTMLCanvasElement,
  onReady: () => void,
) {
  const count = name === "hero" ? 91 : 120;
  const path = import.meta.env.BASE_URL + "scroll-v1/" + name + "/";
  const sheets = createFrameSequence(Math.ceil(count / 6), n => path + (n - 1) + ".webp", {
    concurrency: 2,
    windowRadius: 1,
    warmupRadius: 0,
    prefetchDistance: 3,
    prioritizeCurrentAfterWarmup: true,
    onReady,
  });
  let overviewFailed = false;
  const overview = createFrameSequence(1, () => path + "overview.webp", {
    windowRadius: 0,
    prefetchDistance: 1,
    prioritizeCurrentAfterWarmup: true,
    onError() { overviewFailed = true; onReady(); },
    onReady,
  });
  let active = false;
  let previousSource: ImageBitmap | HTMLImageElement | null = null;
  let previousTile = -1;
  let painted = false;

  function suspend() {
    if (!active) return;
    active = false;
    previousSource = null;
    sheets.suspend();
    overview.suspend();
  }

  return {
    update(progress: number, nearby: boolean, visible: boolean, resized: boolean) {
      if (!nearby) {
        suspend();
        return;
      }
      const { sheet, tile, preview } = sceneFrame(progress, count);
      if (!active) {
        active = true;
        overviewFailed = false;
        overview.finishWarmup();
        overview.start();
      }
      // A single small overview must be playable before full-size downloads
      // compete for bandwidth, especially on the very first swipe.
      const fallback = overviewFailed ? null : overview.exact(0);
      if (!fallback && !overviewFailed) return;
      sheets.start(sheet);
      if (!visible) return;
      if (progress > 0) sheets.finishWarmup();
      const exact = sheets.exact(sheet);
      const source = exact ?? fallback;
      if (!source) return;
      const nextTile = exact ? tile : preview;
      if (resized || source !== previousSource || nextTile !== previousTile) {
        drawCover(canvas, source, nextTile, exact ? 3 : 8, exact ? 2 : Math.ceil(count / 16));
        previousSource = source;
        previousTile = nextTile;
        painted = true;
      }
    },
    hasPainted: () => painted,
    suspend,
    destroy() {
      sheets.destroy();
      overview.destroy();
    },
  };
}

interface SceneElements {
  hero: HTMLCanvasElement;
  poster: HTMLImageElement;
  city: HTMLCanvasElement;
  transfer: HTMLCanvasElement;
  services: HTMLElement;
  story: HTMLElement;
  faq: HTMLElement;
}

// One layout measurement and one clock for the three background layers.
// Stable layer height prevents the mobile address bar from moving the playhead.
export function mountScrollScenes({ hero, poster, city, transfer, services, story, faq }: SceneElements) {
  const heroLayer = hero.parentElement!;
  const cityLayer = city.parentElement!;
  const transferLayer = transfer.parentElement!;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const phone = window.matchMedia("(max-width: 767px)");
  let raf = 0;
  let previousTime = 0;
  let position = window.scrollY;
  let resized = true;
  let vh = 1;
  let servicesTop = 1;
  let storyTop = 1;
  let faqTop = 1;
  let disposed = false;

  function schedule() {
    if (!disposed && !raf && !document.hidden) raf = requestAnimationFrame(render);
  }

  const foreground = createScene("hero", hero, schedule);
  const ride = createScene("city", city, schedule);
  const airport = createScene("transfer", transfer, schedule);

  function suspend() {
    foreground.suspend();
    ride.suspend();
    airport.suspend();
  }

  function render(time: number) {
    raf = 0;
    const y = window.scrollY;
    if (resized) {
      vh = heroLayer.clientHeight || window.innerHeight;
      servicesTop = Math.max(1, services.getBoundingClientRect().top + y);
      storyTop = story.getBoundingClientRect().top + y;
      faqTop = faq.getBoundingClientRect().top + y;
    }
    const startCity = servicesTop + vh * 0.4;
    const startTransfer = storyTop + vh * 0.1;
    const endTransfer = Math.max(faqTop + vh * 0.8, startTransfer + vh);
    const heroOpacity = clamp(1 - (y - servicesTop - vh * 0.15) / (vh * 0.35));
    const cityOpacity = clamp((y - servicesTop - vh * 0.55) / (vh * 0.35));
    const transferOpacity = Math.min(clamp((y - startTransfer) / (vh * 0.5)), clamp(1 - (y - endTransfer) / (vh * 0.5)));
    const mobile = isPhoneViewport();
    heroLayer.style.opacity = String(mobile ? heroOpacity : Number(cityOpacity < 1));
    cityLayer.style.opacity = String(transferOpacity === 1 ? 0 : cityOpacity);
    transferLayer.style.opacity = String(transferOpacity);

    if (mobile && !prefersLessMedia()) {
      // Filter uneven touch events, without replaying a backlog after a jump.
      const dt = Math.min(50, time - previousTime);
      const jump = Math.abs(y - position) > vh;
      position = jump || !previousTime ? y : position + (y - position) * (1 - Math.exp(-dt / 65));
      previousTime = time;
      if (Math.abs(y - position) < 0.5) position = y;
      const heroProgress = clamp(position / servicesTop);
      const cityProgress = clamp((position - startCity) / Math.max(1, storyTop - startCity));
      const transferProgress = clamp((position - startTransfer) / (endTransfer - startTransfer));
      foreground.update(heroProgress, y < servicesTop + vh * 0.65, heroOpacity > 0, resized);
      ride.update(cityProgress, y > servicesTop - vh * 0.65 && y < startTransfer + vh * 0.6,
        cityOpacity > 0 && transferOpacity < 1, resized);
      airport.update(transferProgress, y > startTransfer - vh && y < endTransfer + vh,
        transferOpacity > 0, resized);
      poster.style.opacity = String(foreground.hasPainted() ? clamp(1 - heroProgress * 25) : 1);
      if (position !== y) schedule();
    } else {
      suspend();
      poster.style.opacity = "1";
    }
    resized = false;
  }

  function resize() {
    resized = true;
    schedule();
  }
  function restore() {
    previousTime = 0;
    if (document.hidden) suspend();
    else resize();
  }
  const observer = new ResizeObserver(resize);
  for (const element of [heroLayer, services, story, faq, document.body]) observer.observe(element);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", resize);
  window.addEventListener("pageshow", restore);
  phone.addEventListener("change", restore);
  motion.addEventListener("change", restore);
  document.addEventListener("visibilitychange", restore);
  schedule();
  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    observer.disconnect();
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pageshow", restore);
    phone.removeEventListener("change", restore);
    motion.removeEventListener("change", restore);
    document.removeEventListener("visibilitychange", restore);
    foreground.destroy();
    ride.destroy();
    airport.destroy();
  };
}
