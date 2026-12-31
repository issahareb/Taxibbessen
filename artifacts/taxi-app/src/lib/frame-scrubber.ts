/**
 * Keep compressed sheets for reversal but only a bounded window of decoded
 * pixels. The three portrait clips would otherwise occupy hundreds of MB
 * on iOS, where an ImageBitmap stays resident until explicitly closed.
 */
export interface FrameSequence {
  /** Begin at the requested position, including after scroll restoration. */
  start(index?: number): void;
  /** Release decoded pixels when a scene goes off screen. */
  suspend(): void;
  /** Expand an optional startup buffer once the foreground has painted. */
  finishWarmup(): void;
  /** Exact decoded frame; holds the current canvas while this frame loads. */
  exact(index: number): ImageBitmap | HTMLImageElement | null;
  /** Nearest already-decoded frame to `index`, or null while nothing is ready. */
  nearest(index: number): ImageBitmap | HTMLImageElement | null;
  destroy(): void;
}

interface Options {
  /** Preload compressed sheets ahead of the decode window. */
  prefetchDistance?: number;
  /** Parallel downloads. Kept low so a sequence never floods the connection. */
  concurrency?: number;
  /** Allow a lower-priority alternative when this source fails. */
  onError?: () => void;
  /** Wake the renderer when a requested frame finishes decoding. */
  onReady?: () => void;
  /** Frames kept decoded on each side of the current playback position. */
  windowRadius?: number;
  /** Smaller initial buffer; finishWarmup restores the normal decode window. */
  warmupRadius?: number;
  /** Give the current frame priority once the foreground has warmed up. */
  prioritizeCurrentAfterWarmup?: boolean;
}

type Frame = ImageBitmap | HTMLImageElement;

function closeFrame(frame: Frame): void {
  if ("close" in frame) frame.close();
}

export function createFrameSequence(
  count: number,
  pathFor: (frame: number) => string,
  {
    concurrency = 4,
    prefetchDistance = 0,
    windowRadius = 12,
    warmupRadius = windowRadius,
    prioritizeCurrentAfterWarmup = false,
    onReady,
    onError,
  }: Options = {},
): FrameSequence {
  const decoded = new Map<number, Frame>();
  const pending = new Set<number>();
  const downloads = new Map<number, Promise<Blob>>();
  const abort = new AbortController();
  let direction = 1;
  let downloading = 0;
  const queue: number[] = [];
  let disposed = false;
  let started = false;
  let active = 0;
  let currentCenter = 0;
  let warmedUp = false;
  let preloadRadius = Math.min(windowRadius, Math.max(0, warmupRadius));

  const canUseBitmap = typeof createImageBitmap === "function";

  function download(index: number, priority: RequestPriority) {
    const cached = downloads.get(index);
    if (cached) return cached;
    downloading++;
    const job = fetch(pathFor(index + 1), { priority, signal: abort.signal }).then(response => {
      if (!response.ok) throw new Error("Missing scroll image");
      return response.blob();
    }).finally(() => { downloading--; });
    if (prefetchDistance) {
      downloads.set(index, job);
      job.catch(() => downloads.delete(index));
    }
    return job;
  }

  function inWindow(index: number) {
    return started && !disposed && Math.abs(index - currentCenter) <= windowRadius;
  }

  async function decodeOne(index: number): Promise<void> {
    pending.add(index);
    const url = pathFor(index + 1);
    const priority = prioritizeCurrentAfterWarmup && warmedUp && index === currentCenter
      ? "high"
      : "low";
    try {
      let frame: Frame;
      if (canUseBitmap) {
        const blob = await download(index, priority);
        if (!inWindow(index)) return;
        frame = await createImageBitmap(blob);
      } else {
        frame = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.decoding = "async";
          img.fetchPriority = priority;
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`failed to load ${url}`));
          img.src = url;
        });
      }
      if (!inWindow(index)) {
        closeFrame(frame);
        return;
      }
      decoded.set(index, frame);
      onReady?.();
    } catch {
      if (inWindow(index)) onError?.();
    } finally {
      pending.delete(index);
    }
  }

  function pump(): void {
    while (!disposed && active < concurrency && queue.length > 0) {
      const index = queue.shift() as number;
      if (decoded.has(index) || pending.has(index)) continue;
      active++;
      void decodeOne(index).finally(() => {
        active--;
        pump();
      });
    }
  }

  // Re-centers the decoded window on `center`: evicts frames that fell
  // outside it (closing their ImageBitmap) and queues the missing frames
  // inside it, nearest first so the playhead fills in before the edges. A
  // hard cap on top of the distance check is what actually bounds memory:
  // a burst of in-flight decodes can finish after the playhead has already
  // moved on, and without the cap those stragglers would sit resident until
  // the next reconcile happens to notice them individually.
  const hardCap = windowRadius * 2 + 1;

  function reconcile(center: number): void {
    const clamped = Math.min(count - 1, Math.max(0, center));
    if (clamped !== currentCenter) direction = Math.sign(clamped - currentCenter);
    currentCenter = clamped;

    for (const [index, frame] of decoded) {
      if (Math.abs(index - clamped) > windowRadius) {
        closeFrame(frame);
        decoded.delete(index);
      }
    }

    if (decoded.size > hardCap) {
      const byDistance = [...decoded.keys()].sort(
        (a, b) => Math.abs(a - clamped) - Math.abs(b - clamped),
      );
      for (const index of byDistance.slice(hardCap)) {
        closeFrame(decoded.get(index) as Frame);
        decoded.delete(index);
      }
    }

    queue.length = 0;
    for (let d = 0; d <= preloadRadius; d++) {
      const ahead = clamped + d * direction;
      const behind = clamped - d * direction;
      if (ahead >= 0 && ahead < count) queue.push(ahead);
      if (d > 0 && behind >= 0 && behind < count) queue.push(behind);
    }
    pump();
    if (canUseBitmap && warmedUp) {
      for (let d = windowRadius + 1; d <= prefetchDistance && downloading < concurrency; d++) {
        const index = clamped + direction * d;
        if (index >= 0 && index < count) void download(index, "low");
      }
    }
  }

  function suspend() {
    started = false;
    queue.length = 0;
    for (const frame of decoded.values()) closeFrame(frame);
    decoded.clear();
  }

  return {
    start(index = 0) {
      if (disposed || started || prefersLessMedia()) return;
      started = true;
      reconcile(index);
    },
    suspend,
    finishWarmup() {
      if (disposed || warmedUp) return;
      warmedUp = true;
      if (preloadRadius === windowRadius) return;
      preloadRadius = windowRadius;
      if (started) reconcile(currentCenter);
    },
    exact(index) {
      if (disposed || !started) return null;
      const clamped = Math.min(count - 1, Math.max(0, index));
      reconcile(clamped);
      return decoded.get(clamped) ?? null;
    },
    nearest(index) {
      if (disposed || !started) return null;
      reconcile(index);
      const clamped = Math.min(count - 1, Math.max(0, index));
      if (decoded.has(clamped)) return decoded.get(clamped) as Frame;
      for (let d = 1; d <= windowRadius; d++) {
        const low = decoded.get(clamped - d);
        if (low) return low;
        const high = decoded.get(clamped + d);
        if (high) return high;
      }
      return null;
    },
    destroy() {
      disposed = true;
      suspend();
      abort.abort();
      downloads.clear();
    },
  };
}

/**
 * Paints `source` into `canvas` the way `object-fit: cover` would, resizing the
 * backing store to the element's box first. Device pixel ratio is capped at 2:
 * beyond that the extra pixels cost fill rate without being visible on a
 * blurred background image.
 */
export function drawCover(
  canvas: HTMLCanvasElement,
  source: ImageBitmap | HTMLImageElement,
  tile = 0,
  columns = 1,
  rows = 1,
): void {
  const cssWidth = canvas.clientWidth;
  const cssHeight = canvas.clientHeight;
  if (cssWidth === 0 || cssHeight === 0) return;

  const width = ("naturalWidth" in source ? source.naturalWidth : source.width) / columns;
  const height = ("naturalHeight" in source ? source.naturalHeight : source.height) / rows;
  if (!width || !height) return;
  // Keep the backing store stable between preview and full-size tiles.
  const ratio = Math.min(window.devicePixelRatio || 1, 2, 540 / cssWidth, 960 / cssHeight);
  const targetWidth = Math.round(cssWidth * ratio);
  const targetHeight = Math.round(cssHeight * ratio);
  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return;

  const scale = Math.max(targetWidth / width, targetHeight / height);
  const cropWidth = targetWidth / scale;
  const cropHeight = targetHeight / scale;
  context.drawImage(
    source,
    (tile % columns) * width + (width - cropWidth) / 2,
    Math.floor(tile / columns) * height + (height - cropHeight) / 2,
    cropWidth, cropHeight, 0, 0, targetWidth, targetHeight,
  );
}

/** True while the viewport is phone-sized, where the portrait sequences are used. */
export function isPhoneViewport(): boolean {
  return window.matchMedia("(max-width: 767px)").matches;
}

/**
 * Visitors who asked for reduced motion, or who are on a metered connection,
 * keep the still poster instead of downloading a few megabytes of frames.
 */
export function prefersLessMedia(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return connection?.saveData === true;
}
