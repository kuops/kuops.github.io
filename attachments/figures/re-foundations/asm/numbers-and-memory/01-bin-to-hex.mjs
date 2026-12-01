// 一个字节怎么写成两位十六进制：从中间分成两组，每组四位对应一位。
// 数据是算术事实，不来自某次运行：1011 0100 = 0xB4 = 180。
import { fileURLToPath } from "node:url";
import { createFigure } from "../../../../../scripts/figures/figure.mjs";

const out = name => fileURLToPath(new URL(`../../../../../content/books/re-foundations/asm/numbers-and-memory-images/${name}`, import.meta.url));

const BITS = ["1", "0", "1", "1", "0", "1", "0", "0"];
const HEX = ["B", "4"];
const CW = 40; // 一个位格子的宽
const CH = 40; // 格子的高
const X0 = 130; // 第一组的左边
const GAP = 40; // 两组之间的空
const TOP = 24; // 上排的顶
const BOTTOM = TOP + CH + 44; // 下排的顶

const fig = createFigure({ width: 540, height: 196, title: "二进制转十六进制", desc: "字节 1011 0100 从中间分成两组，1011 是 B，0100 是 4，合起来是 0xB4，也就是十进制的 180。" });

fig.text(112, TOP + CH / 2, "二进制", { anchor: "end", baseline: "middle" });
BITS.forEach((b, i) => {
  const group = Math.floor(i / 4);
  const c = fig.box(X0 + group * (4 * CW + GAP) + (i % 4) * CW, TOP, CW, CH, { seed: 11 + i });
  fig.text(c.cx, c.cy, b, { anchor: "middle", baseline: "middle", mono: true, size: 16 });
});

fig.text(112, BOTTOM + CH / 2, "十六进制", { anchor: "end", baseline: "middle" });
HEX.forEach((h, group) => {
  const x = X0 + group * (4 * CW + GAP);
  fig.arrow([x + 2 * CW, TOP + CH + 6, x + 2 * CW, BOTTOM - 6], { color: "accent" });
  const c = fig.box(x, BOTTOM, 4 * CW, CH, { seed: 41 + group });
  fig.text(c.cx, c.cy, h, { anchor: "middle", baseline: "middle", mono: true, size: 18, color: "accent" });
});

const middle = X0 + (8 * CW + GAP) / 2;
fig.text(middle, BOTTOM + CH + 40, "1011 0100 = 0xB4 = 180", { anchor: "middle", mono: true, size: 14 });

for (const f of fig.save(out("01-bin-to-hex.svg"))) console.log(`▶ 已生成 ${f.file.replace(process.cwd() + "/", "")}（${f.bytes} 字节）`);
