import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createFrameSequence } from "../src/lib/frame-scrubber";

const originalFetch = globalThis.fetch;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const originalBitmap = Object.getOwnPropertyDescriptor(globalThis, "createImageBitmap");
let reducedMotion = false;
let requests: { url: string; priority: unknown }[] = [];
Object.defineProperty(globalThis, "window", { configurable: true, value: {
  matchMedia: () => ({ matches: reducedMotion }),
} });
Object.defineProperty(globalThis, "createImageBitmap", { configurable: true, value: async () => ({
  width: 600, height: 1067, close() {},
}) });
globalThis.fetch = async (url, options) => {
  requests.push({ url: String(url), priority: options?.priority });
  return new Response(new Uint8Array([1]), { status: 200 });
};
const settle = () => new Promise<void>(resolve => setImmediate(resolve));
after(() => {
  globalThis.fetch = originalFetch;
  for (const [key, descriptor] of [["window", originalWindow], ["createImageBitmap", originalBitmap]] as const) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

test("foreground warmup keeps two frames ready, then restores the normal buffer", async () => {
  requests = [];
  const sequence = createFrameSequence(91, frame => `/frame-${frame}.jpg`, { warmupRadius: 1 });
  sequence.start();
  await settle();
  assert.deepEqual(requests.map(request => request.url), ["/frame-1.jpg", "/frame-2.jpg"]);
  assert(sequence.exact(0));
  assert(sequence.exact(1));
  assert(requests.every(request => request.priority === "low"));
  sequence.finishWarmup();
  await settle();
  // exact(1) moved the playhead, so its normal window spans frames 0–13.
  assert.equal(new Set(requests.map(request => request.url)).size, 14);
  sequence.finishWarmup();
  sequence.start();
  await settle();
  assert.equal(requests.length, 14);
  sequence.destroy();
});

test("an early scroll fills the normal window around the requested frame", async () => {
  requests = [];
  const sequence = createFrameSequence(91, frame => `/frame-${frame}.jpg`, { warmupRadius: 1 });
  sequence.start();
  sequence.finishWarmup();
  sequence.exact(60);
  await settle();
  assert(sequence.exact(60));
  assert(requests.some(request => request.url === "/frame-61.jpg"));
  sequence.destroy();
  const count = requests.length;
  sequence.finishWarmup();
  sequence.exact(0);
  await settle();
  assert.equal(requests.length, count);
});

test("the hero prioritizes the current frame after scrolling starts", async () => {
  requests = [];
  const sequence = createFrameSequence(91, frame => `/frame-${frame}.jpg`, {
    concurrency: 2,
    windowRadius: 6,
    warmupRadius: 1,
    prioritizeCurrentAfterWarmup: true,
  });
  sequence.start();
  await settle();
  assert(requests.every(request => request.priority === "low"));
  sequence.finishWarmup();
  sequence.exact(60);
  await settle();
  assert.deepEqual(requests.find(request => request.url === "/frame-61.jpg"), {
    url: "/frame-61.jpg", priority: "high",
  });
  assert.deepEqual(requests.find(request => request.url === "/frame-62.jpg"), {
    url: "/frame-62.jpg", priority: "low",
  });
  sequence.destroy();
});

test("reduced motion still avoids every frame request", async () => {
  requests = [];
  reducedMotion = true;
  const sequence = createFrameSequence(91, frame => `/frame-${frame}.jpg`, { warmupRadius: 1 });
  sequence.finishWarmup();
  sequence.start();
  await settle();
  assert.equal(requests.length, 0);
  sequence.destroy();
  reducedMotion = false;
});

import { nextHeroFrame, heroTile, roadOffset } from "../src/lib/hero-motion";

test("a full swipe and its reversal visit every mobile hero frame in order", () => {
  let index = 0;
  for (let frame = 1; frame <= 90; frame++) {
    index = nextHeroFrame(index, 90);
    assert.equal(index, frame);
  }
  assert.equal(nextHeroFrame(90, 130), 90);
  for (let frame = 89; frame >= 0; frame--) {
    index = nextHeroFrame(index, 0);
    assert.equal(index, frame);
  }
  assert.equal(nextHeroFrame(0, -1), 0);
});

test("90 moving frames after the poster map to 15 sheets without overlap", () => {
  for (let i = 1; i <= 90; i++) {
    const { sheet, x, y } = heroTile(i);
    assert.ok(sheet >= 0 && sheet < 15);
    assert.ok(x >= 0 && x + 600 <= 1800 && y >= 0 && y + 1061 <= 2124);
    assert.equal(6 * sheet + x / 600 + 3 * y / 1062, i - 1);
    assert.ok(roadOffset(i) <= roadOffset(i - 1));
    assert.ok(roadOffset(i - 1) - roadOffset(i) < .4);
  }
});

test("the bumper stays above the actual controls throughout the approach", () => {
  // Lower edge measured in the portrait source, normalized to the frame height.
  for (const [i, edge] of [[0, .66], [17, .69], [33, .74], [48, .79], [63, .85], [78, .90], [90, .91]]) {
    assert.ok(edge + roadOffset(i) / 100 < .98);
  }
});

import { mountHero } from "../src/lib/hero-motion";

test("a delayed sheet holds the car at frame 6 and resumes at 7; reversing reuses downloads", async () => {
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const mock = (key: string, value: unknown) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable:true });
  };
  let top = 0, queued: FrameRequestCallback | undefined, live = 0, peak = 0;
  let unblock!: () => void;
  const gate = new Promise<void>(resolve => { unblock = resolve; });
  const calls: string[] = [];
  const shown: number[] = [];
  const browser = Object.assign(new EventTarget(), {
    matchMedia: () => ({ matches:false }), scrollY:0, innerHeight:720, setTimeout, clearTimeout,
  });
  const stage = { clientHeight:720, querySelector: () => null };
  const track = Object.assign(new EventTarget(), {
    dataset:{}, firstElementChild:stage, getBoundingClientRect: () => ({ top, bottom: top + 1620, height:1620 }),
  });
  const scene = { style: { set transform(value: string) {
    if (!value) return;
    const percent = parseFloat(value.slice(11));
    shown.push(Array.from({length:91}, (_, i) => i).find(i => Math.abs(roadOffset(i) - percent) < .0001)!);
  } } };
  const strip = { parentElement:scene, append() { peak = Math.max(peak, ++live); } };
  const tick = async () => {
    const cb = queued;
    queued = undefined;
    cb?.(0);
    await settle();
  };
  mock("window", browser);
  mock("document", Object.assign(new EventTarget(), { hidden:false }));
  mock("requestAnimationFrame", (cb: FrameRequestCallback) => { queued = cb; return 1; });
  mock("cancelAnimationFrame", () => { queued = undefined; });
  mock("Image", class { style = {}; async decode() {} remove() { live--; } });
  mock("fetch", async (path:string) => {
    calls.push(path);
    if (path === "/hero-motion-v1/1.webp") await gate;
    return new Response(new Uint8Array([0]));
  });
  let dispose: (() => void) | undefined;
  try {
    dispose = mountHero(track as unknown as HTMLDivElement, strip as unknown as HTMLDivElement, "/");
    await tick();
    top = -900;
    browser.dispatchEvent(new Event("scroll"));
    for (let i=0; i<20; i++) await tick();
    assert.deepEqual(shown, [1,2,3,4,5,6]);
    unblock();
    for (let i=0; i<100; i++) await tick();
    assert.deepEqual(shown, Array.from({length:90}, (_,i) => i+1));
    top = 0;
    browser.dispatchEvent(new Event("scroll"));
    for (let i=0; i<100; i++) await tick();
    assert.deepEqual(shown.slice(90), Array.from({length:90}, (_,i) => 89-i));
    assert.equal(calls.length, 15);
    assert.ok(peak <= 3);
    dispose?.();
    dispose = undefined;
    assert.equal(live, 0);
  } finally {
    dispose?.();
    for (const [key, previous] of saved) {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
