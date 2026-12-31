import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { BufferSource, EncodedPacketSink, Input, MP4 } from "mediabunny";
import { fileURLToPath } from "node:url";

// Six adjacent frames per sheet. The small overview spans the entire clip,
// so even a fling into an uncached part of the sequence can keep moving.
const scenes = {
  hero: { folder: "hero-frames", first: 7, count: 91, width: 480, height: 850, extension: "jpg" },
  city: { folder: "scroll-city-plates-20261026", first: 1, count: 120, width: 540, height: 960, extension: "webp" },
  transfer: { folder: "scroll-transfer-plates-20261026", first: 1, count: 120, width: 540, height: 960, extension: "webp" },
};

async function makeSheet(scene, sheet) {
  const overview = sheet === "overview";
  const columns = overview ? 8 : 3;
  const rows = overview ? Math.ceil(scene.count / 16) : 2;
  const width = overview ? 144 : scene.width;
  const height = overview ? 256 : scene.height;
  const tiles = [];
  for (let tile = 0; tile < columns * rows; tile++) {
    const index = overview ? tile * 2 : sheet * 6 + tile;
    if (index >= scene.count) break;
    const number = String(index + scene.first).padStart(3, "0");
    const path = fileURLToPath(new URL(
      `../public/${scene.folder}/frame_${number}.${scene.extension}`, import.meta.url,
    ));
    const input = overview || scene.extension === "jpg"
      ? await sharp(path).resize(width, height, { fit: "fill" }).png().toBuffer()
      : path;
    tiles.push({ input, left: (tile % columns) * width, top: Math.floor(tile / columns) * height });
  }
  return sharp({ create: { width: columns * width, height: rows * height, channels: 3, background: "#111" } })
    .composite(tiles)
    .webp({ quality: overview ? 44 : 70, effort: 3 })
    .toBuffer();
}

// Keep the MP4 parser out of the browser. The index points into the original
// file in decode order, with a separate display index for reordered B-frames.
async function videoIndex(name) {
  const bytes = await readFile(new URL("../public/" + name + "-plates-20261026-desktop.mp4", import.meta.url));
  const input = new Input({ formats: [MP4], source: new BufferSource(bytes) });
  try {
    const track = await input.getPrimaryVideoTrack();
    const config = await track.getDecoderConfig();
    const packets = new EncodedPacketSink(track);
    const groups = [];
    let offset = 0;
    for await (const packet of packets.packets()) {
      if (packet.type === "key") groups.push([]);
      const start = bytes.indexOf(packet.data, offset);
      if (start < 0) throw new Error("Missing video packet in " + name);
      groups.at(-1).push([start, packet.byteLength, packet.timestamp]);
      offset = start + packet.byteLength;
    }
    const ordered = groups.flat().sort((a, b) => a[2] - b[2]);
    ordered.forEach((packet, index) => { packet[2] = index; });
    return JSON.stringify({
      codec: config.codec,
      description: Array.from(new Uint8Array(config.description)),
      length: bytes.length,
      groups,
    });
  } finally {
    input.dispose();
  }
}

export function scrollSheets() {
  const assets = new Map();
  for (const [name, scene] of Object.entries(scenes)) {
    const folder = "scroll-v1/" + name + "/";
    assets.set(folder + "index.json", () => videoIndex(name));
    assets.set(folder + "overview.webp", () => makeSheet(scene, "overview"));
    for (let i = 0; i < Math.ceil(scene.count / 6); i++) {
      assets.set(folder + i + ".webp", () => makeSheet(scene, i));
    }
  }
  return {
    name: "scroll-sheets",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const generate = assets.get(req.url?.split("?")[0].slice(1));
        if (!generate) return next();
        try {
          res.setHeader("Content-Type", req.url.includes(".json") ? "application/json" : "image/webp");
          res.end(await generate());
        } catch (error) {
          next(error);
        }
      });
    },
    async generateBundle() {
      for (const [fileName, generate] of assets) {
        this.emitFile({ type: "asset", fileName, source: await generate() });
      }
    },
  };
}
