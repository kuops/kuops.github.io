// 八位有符号整数的两种解读，按数值从小到大排：左边一半是负数，右边一半是非负数。
// 数据是算术事实，不来自某次运行。
import { fileURLToPath } from "node:url";
import { createFigure } from "../../../../../scripts/figures/figure.mjs";

const out = name => fileURLToPath(new URL(`../../../../../content/books/re-foundations/asm/numbers-and-memory-images/${name}`, import.meta.url));

const halves = [
  { name: "负数", dec: ["-128", "-1"], hex: ["0x80", "0xFF"] },
  { name: "正数和 0", dec: ["0", "127"], hex: ["0x00", "0x7F"] },
];
const W = 266;
const H = 124;
const X0 = 108;
const TOP = 20;

const fig = createFigure({ width: 650, height: 182, title: "八位有符号整数的范围", desc: "二百五十六个状态分成两半：负数从 -128 到 -1，对应 0x80 到 0xFF；正数和 0 从 0 到 127，对应 0x00 到 0x7F。" });

fig.text(X0 - 16, TOP + 64, "十进制", { anchor: "end", muted: true });
fig.text(X0 - 16, TOP + 98, "十六进制", { anchor: "end", muted: true });

halves.forEach((h, i) => {
  const x = X0 + i * W;
  const c = fig.box(x, TOP, W, H, { seed: 61 + i });
  fig.text(c.cx, TOP + 28, h.name, { anchor: "middle", bold: true });
  for (const [pair, y, mono] of [[h.dec, TOP + 64, false], [h.hex, TOP + 98, true]]) {
    fig.text(x + 16, y, pair[0], { mono });
    fig.text(c.cx, y, "…", { anchor: "middle", muted: true });
    fig.text(x + W - 16, y, pair[1], { anchor: "end", mono });
  }
});

const split = X0 + W;
fig.line(split, TOP - 6, split, TOP + H + 6, { width: 2.4 });

const arrowY = TOP + H + 34;
fig.text(split, arrowY - 10, "数值从小到大", { anchor: "middle", muted: true });
fig.arrow([X0, arrowY, X0 + 2 * W, arrowY], { color: "ink" });

for (const f of fig.save(out("03-twos-complement-line.svg"))) console.log(`▶ 已生成 ${f.file.replace(process.cwd() + "/", "")}（${f.bytes} 字节）`);
