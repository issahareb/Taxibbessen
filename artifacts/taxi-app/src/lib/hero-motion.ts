import { prefersLessMedia } from "./frame-scrubber";

const LAST = 90;
const SHEETS = 15;
type Sheet = HTMLImageElement;

export function nextHeroFrame(current: number, target: number) {
  return current + Math.sign(Math.min(LAST, Math.max(0, Math.round(target))) - current);
}

export function heroTile(index: number) {
  const tile = index - 1; // index 0 is the static poster
  return { sheet: Math.floor(tile / 6), x: (tile % 3) * 600, y: (Math.floor(tile / 3) % 2) * 1062 };
}

// Follow the front bumper, allowing a little extra road before the buttons.
export function roadOffset(index: number) {
  const t = index / LAST;
  return 28 - 23 * t * t * (3 - 2 * t);
}

async function decode(blob: Blob): Promise<Sheet> {
  const image = new Image();
  image.decoding = 'async';
  image.alt = '';
  image.src = URL.createObjectURL(blob);
  try { await image.decode(); return image; }
  catch (error) { release(image); throw error; }
}

function release(image: Sheet) {
  image.remove();
  URL.revokeObjectURL(image.src);
}

export function mountHero(track: HTMLDivElement, strip: HTMLDivElement, base: string) {
  const scene = strip.parentElement;
  const stage = track.firstElementChild;
  if (!scene || !stage || prefersLessMedia()) return;
  const title = stage.querySelector<HTMLElement>(".hero-title");
  const abort = new AbortController();
  const blobs = new Map<number, Promise<Blob>>();
  const ready = new Map<number, Sheet>();
  const pending = new Set<number>();
  const failed = new Set<number>();
  let painted = 0, target = 0, center = 0, raf = 0;
  let visible = true, moved = false;
  const schedule = () => {
    if (visible && !abort.signal.aborted && !raf) raf = requestAnimationFrame(render);
  };

  function download(i: number) {
    if (blobs.has(i)) return blobs.get(i)!;
    const job = fetch(base + 'hero-motion-v1/' + i + '.webp', {
      signal: abort.signal, priority: i === center ? 'auto' : 'low',
    }).then(response => {
      if (!response.ok) throw new Error('Hero sheet unavailable');
      return response.blob();
    });
    blobs.set(i, job);
    job.catch(() => blobs.delete(i));
    return job;
  }

  async function prepare(i: number) {
    if (i < 0 || i >= SHEETS || pending.has(i) || ready.has(i) || failed.has(i)) return;
    pending.add(i);
    try {
      const image = await decode(await download(i));
      if (abort.signal.aborted || Math.abs(i - center) > 1 || !visible) release(image);
      else {
        strip.append(image);
        ready.set(i, image);
        schedule();
      }
    } catch {
      // Hold the last good image on a network failure. Retry on new input.
      failed.add(i);
      blobs.delete(i);
    } finally { pending.delete(i); }
  }

  function buffer(i: number) {
    center = i;
    for (const [k, image] of ready) {
      if (!visible || Math.abs(k - center) > 1) { release(image); ready.delete(k); }
    }
    if (!visible) return;
    void prepare(center);
    if (!moved) return;
    void prepare(center + 1);
    void prepare(center - 1);
    // Keep only compressed data further ahead; at most 3 decoded sheets.
    const direction = target < painted ? -1 : 1;
    for (let d = 2; d <= 4; d++) {
      const k = center + direction * d;
      if (k >= 0 && k < SHEETS && !failed.has(k)) void download(k);
    }
  }

  let shown: Sheet | undefined;
  function paint(index: number) {
    if (index > 0) {
      const { sheet, x, y } = heroTile(index);
      const image = ready.get(sheet);
      if (!image) return false;
      // Move the existing decoded layer by a whole tile. No canvas copies
      // or repeated image source changes on the scroll path.
      image.style.transform = 'translate3d(' + (-100 * x / 1800) + '%, ' + (-100 * y / 2124) + '%, 0)';
      if (shown !== image) {
        if (shown) shown.style.opacity = "0";
        image.style.opacity = "1";
        shown = image;
      }
    } else if (shown) {
      shown.style.opacity = "0";
      shown = undefined;
    }
    scene!.style.transform = 'translateY(' + roadOffset(index) + '%)';
    title?.style.setProperty('--title-opacity', String(Math.min(1, Math.max(0, (52 - index) / 22))));
    painted = index;
    return true;
  }

  let restoring = window.scrollY > 0;
  let bufferedKey = "";
  function render() {
    raf = 0;
    const box = track.getBoundingClientRect();
    visible = box.bottom > 0 && box.top < window.innerHeight && !document.hidden;
    if (!visible) {
      restoring = true;
      bufferedKey = "";
      shown = undefined;
      buffer(center);
      return;
    }
    const distance = Math.max(1, box.height - stage!.clientHeight);
    target = Math.round(Math.min(1, Math.max(0, -box.top / distance)) * LAST);
    moved ||= target > 0;
    const next = restoring ? target : nextHeroFrame(painted, target);
    const nextSheet = heroTile(Math.max(1, next)).sheet;
    const key = nextSheet + "/" + moved + "/" + (target < painted);
    if (key !== bufferedKey || !ready.has(nextSheet)) {
      bufferedKey = key;
      buffer(nextSheet);
    }
    if ((next !== painted || (next > 0 && !shown)) && !paint(next)) return; // resume only on decode
    restoring = false;
    if (painted !== target) schedule();
  }
  const update = () => {
    visible = true;
    if (failed.size) { failed.clear(); bufferedKey = ""; }
    schedule();
  };
  const prime = () => { moved = true; update(); };
  track.dataset.motion = 'on';
  const options = { signal: abort.signal, passive: true };
  window.addEventListener("scroll", update, options);
  window.addEventListener("resize", update, options);
  window.addEventListener("pageshow", update, options);
  document.addEventListener("visibilitychange", update, options);
  track.addEventListener("touchstart", prime, { ...options, once: true });
  // Give the poster and fonts a head start, then buffer the first swipe.
  const warmup = window.setTimeout(() => {
    if (visible && !document.hidden && !moved) prime();
  }, 800);
  schedule();
  return () => {
    window.clearTimeout(warmup);
    abort.abort();
    cancelAnimationFrame(raf);
    for (const image of ready.values()) release(image);
    ready.clear();
    blobs.clear();
    delete track.dataset.motion;
    title?.style.removeProperty("--title-opacity");
    scene.style.transform = "";
  };
}
