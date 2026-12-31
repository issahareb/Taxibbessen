type Packet = [offset: number, size: number, displayIndex: number];
interface ClipIndex {
  codec: string;
  description: number[];
  length: number;
  groups: Packet[][];
}

// Each group in these MP4s starts at a keyframe and contains up to six
// frames. Keep only the current group and one neighbour on each side.
export function createDesktopFrames(
  video: HTMLVideoElement,
  scene: string,
  schedule: () => void,
  fallback: () => void,
) {
  const abort = new AbortController();
  const canvas = document.createElement("canvas");
  canvas.className = video.className;
  canvas.style.transform = "translateZ(0)";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d", { alpha: false });
  const frames = new Map<number, VideoFrame>();
  const groupForFrame: number[] = [];
  let groups: Packet[][] = [];
  let bytes: ArrayBuffer;
  let decoder: VideoDecoder | undefined;
  let busy = false;
  let current = -1;
  let direction = 1;
  let painted = -1;

  function release() {
    for (const [index, frame] of frames) {
      if (current < 0 || Math.abs(groupForFrame[index] - current) > 1) {
        frame.close();
        frames.delete(index);
      }
    }
  }

  function destroy() {
    abort.abort();
    if (decoder && decoder.state !== "closed") decoder.close();
    current = -1;
    release();
    canvas.remove();
  }
  function fail() {
    if (abort.signal.aborted) return;
    destroy();
    fallback();
  }

  async function load() {
    const source = video.querySelector("source");
    if (!source || !context) return fail();
    const [metadata, media] = await Promise.all([
      fetch(import.meta.env.BASE_URL + "scroll-v1/" + scene + "/index.json", { signal: abort.signal }),
      fetch(source.src, { signal: abort.signal }),
    ]);
    if (!metadata.ok || !media.ok) return fail();
    const index: ClipIndex = await metadata.json();
    bytes = await media.arrayBuffer();
    if (abort.signal.aborted || bytes.byteLength !== index.length) return fail();
    groups = index.groups;
    groups.forEach((packets, group) => {
      for (const [, , frame] of packets) groupForFrame[frame] = group;
    });
    decoder = new VideoDecoder({
      output(frame) {
        const id = frame.timestamp;
        if (current < 0 || Math.abs(groupForFrame[id] - current) > 1) {
          frame.close();
          return;
        }
        frames.get(id)?.close();
        frames.set(id, frame);
        schedule();
      },
      error: fail,
    });
    decoder.configure({ codec: index.codec, description: new Uint8Array(index.description) });
    schedule();
  }

  async function decode(group: number) {
    if (!decoder) return;
    busy = true;
    const packets = groups[group];
    packets.forEach(([offset, size, index], i) => {
      decoder!.decode(new EncodedVideoChunk({
        type: i === 0 ? "key" : "delta",
        // WebCodecs returns this tag unchanged even with reordered frames.
        timestamp: index,
        data: new Uint8Array(bytes, offset, size),
      }));
    });
    await decoder.flush();
    busy = false;
    schedule();
  }

  function render(progress: number, nearby: boolean) {
    if (!decoder || abort.signal.aborted) return;
    if (!nearby) {
      current = -1;
      release();
      return;
    }
    const index = Math.round(progress * (groupForFrame.length - 1));
    const group = groupForFrame[index];
    if (group !== current) {
      if (current >= 0) direction = Math.sign(group - current);
      current = group;
      release();
    }
    if (!busy) {
      const candidates = progress === 0 || progress === 1
        ? [current]
        : [current, current + direction, current - direction];
      for (const candidate of candidates) {
        if (groups[candidate]?.some(([, , id]) => !frames.has(id))) {
          void decode(candidate).catch(fail);
          break;
        }
      }
    }
    // If a fast wheel event overtakes the decoder, use the furthest decoded
    // frame on the way to the target. Late frames must never move us back.
    let next = index;
    if (!frames.has(index)) {
      next = painted;
      for (const id of frames.keys()) {
        if (index > painted && id > next && id <= index) next = id;
        if (index < painted && id < next && id >= index) next = id;
      }
    }
    const frame = frames.get(next);
    if (!frame || next === painted || !context) return;
    if (canvas.width !== frame.displayWidth || canvas.height !== frame.displayHeight) {
      canvas.width = frame.displayWidth;
      canvas.height = frame.displayHeight;
    }
    context.drawImage(frame, 0, 0);
    if (!canvas.isConnected) video.after(canvas);
    painted = next;
  }

  void load().catch(fail);
  return { render, destroy };
}
