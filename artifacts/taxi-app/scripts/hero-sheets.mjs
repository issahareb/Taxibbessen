import sharp from "sharp";
import { fileURLToPath } from "node:url";

// The poster is JPEG 7. The 90 following frames fit exactly into 15 sheets.
// Keep chroma samples on even rows, with one padding row after each tile.
async function sheet(index) {
  const tiles = Array.from({ length: 6 }, (_, tile) => {
    const n = String(8 + index * 6 + tile).padStart(3, "0");
    return {
      input: fileURLToPath(new URL('../public/hero-frames/frame_' + n + '.jpg', import.meta.url)),
      left: (tile % 3) * 600, top: Math.floor(tile / 3) * 1062,
    };
  });
  return sharp({ create: { width: 1800, height: 2124, channels: 3, background: '#111111' } })
    .composite(tiles).webp({ quality: 70, effort: 4 }).toBuffer();
}

export function heroSheets() {
  return {
    name: 'taxi-hero-sheets',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const match = req.url?.match(/\/hero-motion-v1\/(\d+)\.webp$/);
        if (!match || Number(match[1]) >= 15) return next();
        try {
          const buf = await sheet(Number(match[1]));
          res.setHeader("Content-Type", "image/webp");
          res.end(buf);
        } catch (error) { next(error); }
      });
    },
    async generateBundle() {
      for (let i = 0; i < 15; ++i) {
        this.emitFile({ type: 'asset', fileName: 'hero-motion-v1/' + i + '.webp', source: await sheet(i) });
      }
    },
  };
}
