import { createDesktopFrames } from "./lib/desktop-frames";
import { prefersLessMedia } from "./lib/frame-scrubber";

const DESKTOP_QUERY = "(min-width: 768px)";
const HERO_SOURCE = "hero-plates-20261026-desktop.mp4";
const AIRPORT_SOURCE = "transfer-plates-20261026-desktop.mp4";
const CITY_SOURCE = "city-plates-20261026-desktop.mp4";
const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const absoluteTop = (element: Element | null) =>
  element ? element.getBoundingClientRect().top + window.scrollY : 0;
const getSourceName = (video: HTMLVideoElement) =>
  (video.querySelector("source")?.getAttribute("src") ?? video.currentSrc ?? video.src)
    .split("?")[0]?.split("/").pop() ?? "";

let cleanupActiveController: (() => void) | null = null;

function startDesktopVideoController() {
  cleanupActiveController?.();
  cleanupActiveController = null;
  if (!window.matchMedia(DESKTOP_QUERY).matches || prefersLessMedia()) return;

  const items = Array.from(document.querySelectorAll<HTMLVideoElement>("video"))
    .map((video) => ({
      video,
      name: getSourceName(video),
      target: 0,
      loading: false,
      buffer: null as ReturnType<typeof createDesktopFrames> | null,
    }))
    .filter(({ name }) => name === HERO_SOURCE || name === AIRPORT_SOURCE || name === CITY_SOURCE);
  if (!items.length) return;

  let raf = 0;
  let disposed = false;
  let layoutDirty = true;
  let servicesTop = 1;
  let cityStart = 0;
  let cityFinish = 1;
  let appear = 0;
  let finish = 1;

  function schedule() {
    if (!disposed && !raf && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function updateTargets() {
    if (layoutDirty) {
      servicesTop = Math.max(absoluteTop(document.getElementById("leistungen")), 1);
      cityStart = servicesTop + window.innerHeight * 0.4;
      const storyTop = absoluteTop(document.getElementById("geschichte"));
      cityFinish = Math.max(storyTop, cityStart + 1);
      appear = storyTop + window.innerHeight * 0.1;
      finish = Math.max(absoluteTop(document.getElementById("faq")) + window.innerHeight * 0.8, appear + window.innerHeight);
      layoutDirty = false;
    }
    for (const item of items) {
      const start = item.name === HERO_SOURCE ? 0 : item.name === CITY_SOURCE ? cityStart : appear;
      const end = item.name === HERO_SOURCE ? servicesTop : item.name === CITY_SOURCE ? cityFinish : finish;
      const distance = window.innerHeight;
      const shouldLoad = window.scrollY <= end + distance &&
        (item.name === HERO_SOURCE || (window.scrollY > 0 && window.scrollY + distance * 2 >= start));
      if (shouldLoad && !item.loading) {
        item.loading = true;
        const nativePlayback = () => {
          item.buffer = null;
          if (item.video.preload !== "auto") {
            item.video.preload = "auto";
            item.video.load();
          }
          schedule();
        };
        if (typeof VideoDecoder === "undefined") nativePlayback();
        else item.buffer = createDesktopFrames(item.video, item.name.split("-")[0], schedule, nativePlayback);
      }
      const progress = clamp((window.scrollY - start) / Math.max(end - start, 1));
      if (item.buffer) {
        item.buffer.render(progress, window.scrollY >= start - distance && window.scrollY <= end + distance);
        continue;
      }
      const duration = Number.isFinite(item.video.duration) ? item.video.duration : 0;
      // All three source clips are 24 fps. Seek to the middle of the
      // requested frame, so sub-frame scroll changes never restart a decode.
      const lastFrame = Math.max(0, Math.round(duration * 24) - 1);
      const index = Math.round(progress * lastFrame);
      item.target = index === 0 ? 0 : (index + 0.5) / 24;
    }
  }
  function frame() {
    raf = 0;
    if (disposed || document.hidden) return;
    updateTargets();
    // Coalesce scroll events per display refresh. While the decoder is busy,
    // seeked will wake us for the latest target, even after scrolling stops.
    for (const { video, loading, target, buffer } of items) {
      if (buffer || !loading || video.readyState < 1 || video.seeking) continue;
      if (Math.abs(video.currentTime - target) < 1 / 48) continue;
      video.currentTime = target;
    }
  }
  const resize = () => { layoutDirty = true; schedule(); };
  const resizeObserver = new ResizeObserver(resize);
  const main = document.querySelector("main");
  if (main) resizeObserver.observe(main);
  for (const { video } of items) {
    video.pause();
    video.addEventListener("loadedmetadata", schedule);
    video.addEventListener("loadeddata", schedule);
    video.addEventListener("canplay", schedule);
    video.addEventListener("seeked", schedule);
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", schedule);
  schedule();
  cleanupActiveController = () => {
    disposed = true;
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", schedule);
    for (const { video, buffer } of items) {
      buffer?.destroy();
      video.removeEventListener("loadedmetadata", schedule);
      video.removeEventListener("loadeddata", schedule);
      video.removeEventListener("canplay", schedule);
      video.removeEventListener("seeked", schedule);
    }
  };
}

let startFrame = 0;
const scheduleControllerStart = () => {
  cancelAnimationFrame(startFrame);
  startFrame = requestAnimationFrame(startDesktopVideoController);
};
const observer = new MutationObserver((mutations) => {
  const containsVideo = mutations.some((mutation) =>
    [...mutation.addedNodes, ...mutation.removedNodes].some((node) =>
      node instanceof Element && (node.matches("video") || node.querySelector("video")),
    ),
  );
  if (containsVideo) scheduleControllerStart();
});
observer.observe(document.documentElement, { childList: true, subtree: true });
window.matchMedia(DESKTOP_QUERY).addEventListener("change", scheduleControllerStart);
window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", scheduleControllerStart);
window.addEventListener("popstate", scheduleControllerStart);
scheduleControllerStart();
