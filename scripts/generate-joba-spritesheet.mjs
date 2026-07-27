import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const CELL_W = 192;
const CELL_H = 208;
const SCALE = 2;
const W = 96;
const H = 104;
const COLS = 8;
const ROWS = 9;

const colors = {
  transparent: [0, 0, 0, 0],
  orange: [255, 122, 26, 255],
  orangeDark: [218, 87, 12, 255],
  cream: [255, 241, 214, 255],
  brown: [74, 36, 24, 255],
  brownLight: [115, 60, 32, 255],
  hoodie: [23, 26, 34, 255],
  hoodieLight: [38, 42, 52, 255],
  blush: [255, 138, 114, 255],
  yellow: [255, 194, 71, 255],
  gray: [233, 233, 239, 255],
  grayDark: [111, 116, 128, 255],
  white: [255, 255, 255, 255],
  shadow: [86, 57, 34, 70]
};

const rowSpecs = [
  { name: "idle", frames: 8 },
  { name: "runRight", frames: 8 },
  { name: "runLeft", frames: 8 },
  { name: "wave", frames: 8 },
  { name: "jump", frames: 8 },
  { name: "failed", frames: 8 },
  { name: "waiting", frames: 8 },
  { name: "typing", frames: 8 },
  { name: "review", frames: 8 }
];

const atlas = new Uint8Array(COLS * CELL_W * ROWS * CELL_H * 4);

const putPixel = (buffer, width, height, x, y, color) => {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const i = (Math.floor(y) * width + Math.floor(x)) * 4;
  buffer[i] = color[0];
  buffer[i + 1] = color[1];
  buffer[i + 2] = color[2];
  buffer[i + 3] = color[3];
};

const rect = (buffer, width, height, x, y, w, h, color) => {
  for (let yy = Math.floor(y); yy < Math.ceil(y + h); yy += 1) {
    for (let xx = Math.floor(x); xx < Math.ceil(x + w); xx += 1) {
      putPixel(buffer, width, height, xx, yy, color);
    }
  }
};

const ellipse = (buffer, width, height, cx, cy, rx, ry, color) => {
  const minX = Math.floor(cx - rx);
  const maxX = Math.ceil(cx + rx);
  const minY = Math.floor(cy - ry);
  const maxY = Math.ceil(cy + ry);

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) putPixel(buffer, width, height, x, y, color);
    }
  }
};

const triangle = (buffer, width, height, ax, ay, bx, by, cx, cy, color) => {
  const minX = Math.floor(Math.min(ax, bx, cx));
  const maxX = Math.ceil(Math.max(ax, bx, cx));
  const minY = Math.floor(Math.min(ay, by, cy));
  const maxY = Math.ceil(Math.max(ay, by, cy));
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const w0 = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
      const w1 = (cx - bx) * (y - by) - (cy - by) * (x - bx);
      const w2 = (ax - cx) * (y - cy) - (ay - cy) * (x - cx);
      if (area >= 0 ? w0 >= 0 && w1 >= 0 && w2 >= 0 : w0 <= 0 && w1 <= 0 && w2 <= 0) {
        putPixel(buffer, width, height, x, y, color);
      }
    }
  }
};

const line = (buffer, width, height, x1, y1, x2, y2, thickness, color) => {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * 2;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / Math.max(1, steps);
    ellipse(buffer, width, height, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, thickness, thickness, color);
  }
};

const textJoba = (buffer, x, y) => {
  const c = colors.white;
  rect(buffer, W, H, x, y, 2, 8, c);
  rect(buffer, W, H, x - 2, y + 6, 4, 2, c);
  rect(buffer, W, H, x + 5, y + 2, 5, 6, c);
  rect(buffer, W, H, x + 6, y + 1, 3, 1, c);
  rect(buffer, W, H, x + 6, y + 8, 3, 1, c);
  rect(buffer, W, H, x + 13, y, 2, 9, c);
  rect(buffer, W, H, x + 15, y + 3, 4, 5, c);
  rect(buffer, W, H, x + 22, y + 3, 5, 5, c);
  rect(buffer, W, H, x + 24, y + 1, 2, 8, c);
};

const drawLaptop = (buffer, x, y, open = true) => {
  rect(buffer, W, H, x, y + 13, 26, 3, colors.grayDark);
  rect(buffer, W, H, x + 3, y, 21, 15, colors.gray);
  rect(buffer, W, H, x + 5, y + 2, 17, 11, [198, 203, 214, 255]);
  if (open) {
    rect(buffer, W, H, x + 12, y + 6, 3, 3, colors.yellow);
  }
};

const drawBoard = (buffer, x, y) => {
  rect(buffer, W, H, x, y, 20, 28, colors.brown);
  rect(buffer, W, H, x + 2, y + 2, 16, 24, colors.white);
  rect(buffer, W, H, x + 6, y, 8, 3, colors.grayDark);
  rect(buffer, W, H, x + 5, y + 8, 10, 2, colors.gray);
  rect(buffer, W, H, x + 5, y + 14, 11, 2, colors.yellow);
  rect(buffer, W, H, x + 5, y + 20, 9, 2, colors.gray);
};

const drawMagnifier = (buffer, x, y) => {
  ellipse(buffer, W, H, x, y, 8, 8, colors.grayDark);
  ellipse(buffer, W, H, x, y, 5, 5, [225, 244, 250, 255]);
  line(buffer, W, H, x + 6, y + 6, x + 13, y + 13, 2, colors.grayDark);
};

const drawFox = (buffer, options = {}) => {
  const {
    dx = 0,
    dy = 0,
    squash = 1,
    side = 0,
    blink = false,
    happy = false,
    worried = false,
    wave = 0,
    step = 0,
    tail = 0,
    laptop = false,
    board = false,
    magnifier = false,
    point = false
  } = options;

  const baseX = 48 + dx;
  const baseY = 80 + dy;
  const bodyY = baseY - 11 + (1 - squash) * 8;
  const headX = baseX + side * 6;
  const headY = baseY - 47;

  ellipse(buffer, W, H, baseX, baseY + 13, 29, 6, colors.shadow);
  ellipse(buffer, W, H, baseX + 25 + side * 5, baseY - 8 + tail, 18, 25, colors.orangeDark);
  ellipse(buffer, W, H, baseX + 28 + side * 5, baseY - 13 + tail, 13, 18, colors.orange);
  ellipse(buffer, W, H, baseX + 35 + side * 5, baseY - 20 + tail, 8, 11, colors.cream);

  ellipse(buffer, W, H, baseX, bodyY, 24, 25 * squash, colors.hoodie);
  ellipse(buffer, W, H, baseX, bodyY - 4, 21, 10, colors.hoodieLight);
  rect(buffer, W, H, baseX - 12, bodyY - 5, 24, 22, colors.hoodie);
  textJoba(buffer, baseX - 14, bodyY - 2);

  triangle(buffer, W, H, headX - 24, headY - 12, headX - 15, headY - 39, headX - 6, headY - 10, colors.brown);
  triangle(buffer, W, H, headX + 5, headY - 10, headX + 16, headY - 39, headX + 25, headY - 12, colors.brown);
  triangle(buffer, W, H, headX - 22, headY - 12, headX - 15, headY - 33, headX - 7, headY - 11, colors.orange);
  triangle(buffer, W, H, headX + 7, headY - 11, headX + 16, headY - 33, headX + 23, headY - 12, colors.orange);
  triangle(buffer, W, H, headX - 17, headY - 14, headX - 14, headY - 26, headX - 9, headY - 13, colors.cream);
  triangle(buffer, W, H, headX + 10, headY - 13, headX + 16, headY - 26, headX + 19, headY - 14, colors.cream);

  ellipse(buffer, W, H, headX, headY, 28, 23, colors.orange);
  ellipse(buffer, W, H, headX - 11, headY + 7, 14, 9, colors.cream);
  ellipse(buffer, W, H, headX + 9, headY + 7, 14, 9, colors.cream);
  ellipse(buffer, W, H, headX, headY + 12, 13, 9, colors.cream);
  ellipse(buffer, W, H, headX, headY + 8, 3, 2, colors.brown);

  const eyeH = blink ? 1 : 8;
  const eyeY = headY - 2;
  ellipse(buffer, W, H, headX - 10 + side * 1, eyeY, 2.5, eyeH / 2, colors.brown);
  if (!options.wink) ellipse(buffer, W, H, headX + 10 + side * 1, eyeY, 2.5, eyeH / 2, colors.brown);
  else line(buffer, W, H, headX + 7, eyeY, headX + 13, eyeY, 1, colors.brown);

  rect(buffer, W, H, headX - 18, headY + 8, 5, 2, colors.blush);
  rect(buffer, W, H, headX + 14, headY + 8, 5, 2, colors.blush);

  if (worried) {
    line(buffer, W, H, headX - 5, headY + 14, headX + 5, headY + 14, 1, colors.brown);
  } else {
    line(buffer, W, H, headX - 6, headY + 13, headX, headY + 17, 1, colors.brown);
    line(buffer, W, H, headX, headY + 17, headX + 6, headY + 13, 1, colors.brown);
    if (happy) rect(buffer, W, H, headX - 2, headY + 16, 4, 3, colors.blush);
  }

  const footOffset = step;
  ellipse(buffer, W, H, baseX - 10 - footOffset, baseY + 11, 7, 5, colors.brown);
  ellipse(buffer, W, H, baseX + 10 + footOffset, baseY + 11, 7, 5, colors.brown);

  const leftArmY = bodyY + 4;
  const rightArmY = bodyY + 4 - wave;
  ellipse(buffer, W, H, baseX - 22, leftArmY, 6, 10, colors.brown);
  ellipse(buffer, W, H, baseX + 22, rightArmY, 6, 10, colors.brown);

  if (laptop) drawLaptop(buffer, baseX - 2, baseY - 3, true);
  if (board) drawBoard(buffer, baseX + 18, baseY - 25);
  if (magnifier) drawMagnifier(buffer, baseX - 28, baseY - 26);
  if (point) line(buffer, W, H, baseX + 16, bodyY + 2, baseX + 30, bodyY - 6, 2, colors.brown);
};

const frameOptions = (row, frame) => {
  const cycle = [0, 1, 2, 1, 0, -1, -2, -1][frame];
  switch (row) {
    case 0:
      return { dx: cycle * 0.6, dy: Math.abs(cycle) * 0.4, tail: cycle * 0.4, blink: frame === 3 };
    case 1:
      return { side: 0.35, dx: cycle, dy: Math.abs(cycle) % 2, step: cycle * 1.4, tail: -cycle * 0.6 };
    case 2:
      return { side: -0.35, dx: -cycle, dy: Math.abs(cycle) % 2, step: -cycle * 1.4, tail: cycle * 0.6 };
    case 3:
      return { wink: frame >= 1 && frame <= 4, happy: true, wave: [0, 5, 11, 6, 12, 5, 0, 0][frame] };
    case 4:
      return { dy: [0, 5, -9, -16, -10, 6, 2, 0][frame], squash: [1, 0.82, 1.08, 1, 1, 0.78, 1.08, 1][frame], happy: frame > 1 };
    case 5:
      return { dx: [0, -2, 2, -2, 2, -1, 1, 0][frame], worried: true, blink: frame === 5 };
    case 6:
      return { dy: [0, 1, 1, 0, -1, 0, 1, 0][frame], blink: frame === 4, tail: cycle * 0.3 };
    case 7:
      return { laptop: true, dy: frame % 2, blink: frame === 6, side: 0.12 };
    case 8:
      return { board: true, magnifier: frame < 3, point: frame >= 2 && frame <= 4, happy: frame >= 4, wink: frame === 5 };
    default:
      return {};
  }
};

const upscaleIntoAtlas = (source, col, row) => {
  const startX = col * CELL_W;
  const startY = row * CELL_H;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const si = (y * W + x) * 4;
      const color = [source[si], source[si + 1], source[si + 2], source[si + 3]];
      for (let yy = 0; yy < SCALE; yy += 1) {
        for (let xx = 0; xx < SCALE; xx += 1) {
          putPixel(atlas, COLS * CELL_W, ROWS * CELL_H, startX + x * SCALE + xx, startY + y * SCALE + yy, color);
        }
      }
    }
  }
};

for (let row = 0; row < rowSpecs.length; row += 1) {
  for (let frame = 0; frame < rowSpecs[row].frames; frame += 1) {
    const buffer = new Uint8Array(W * H * 4);
    drawFox(buffer, frameOptions(row, frame));
    upscaleIntoAtlas(buffer, frame, row);
  }
}

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}

const crc32 = (buffer) => {
  let c = 0xffffffff;
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
};

const encodePng = (width, height, rgba) => {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
};

mkdirSync("src/assets/pet", { recursive: true });
writeFileSync("src/assets/pet/joba-spritesheet.png", encodePng(COLS * CELL_W, ROWS * CELL_H, atlas));
writeFileSync(
  "src/assets/pet/joba-spritesheet.json",
  `${JSON.stringify(
    {
      image: "joba-spritesheet.png",
      columns: COLS,
      rows: ROWS,
      frameWidth: CELL_W,
      frameHeight: CELL_H,
      states: Object.fromEntries(rowSpecs.map((spec, row) => [spec.name, { row, frames: spec.frames }]))
    },
    null,
    2
  )}\n`
);
