// 看到一个字节是 0xFE，怎么知道它是 -2：同样的操作再做一遍，得到它的绝对值。
// 数据是算术事实，不来自某次运行。
import { fileURLToPath } from "node:url";
import { createFigure } from "../../../../../scripts/figures/figure.mjs";

const out = name => fileURLToPath(new URL(`../../../../../content/books/re-foundations/asm/numbers-and-memory-images/${name}`, import.meta.url));

const rows = [
  { label: "看到", bits: "11111110", hex: "0xFE", changed: -1 },
  { label: "按位取反", bits: "00000001", hex: "0x01", changed: -1 },
  { label: "加一", bits: "00000010", hex: "2", changed: 7 },
];
const N = 8;
const CW = 32;
const RH = 44;
const X0 = 128;
const TOP = 20;

const fig = createFigure({ width: 470, height: 172, title: "从 0xFE 还原出 -2", desc: "0xFE 的八位是 1111 1110，按位取反得 0000 0001，再加一得 0000 0010，也就是 2，所以原来的数是 -2。" });

const cells = fig.stack(X0, TOP, N * CW, rows.map(() => RH), { seed: 97 });
rows.forEach((r, i) => {
  const c = cells[i];
  fig.text(X0 - 16, c.cy, r.label, { anchor: "end", baseline: "middle" });
  r.bits.split("").forEach((b, k) => {
    if (k > 0) fig.line(X0 + k * CW, c.y, X0 + k * CW, c.y + c.h, { seed: 97 + k });
    if (k === r.changed) {
      const f = fig.box(X0 + k * CW, c.y, CW, c.h, { fill: "solid", seed: 97 });
      fig.text(f.cx, f.cy, b, { anchor: "middle", baseline: "middle", mono: true, size: 16, color: "accent" });
    } else {
      fig.text(X0 + k * CW + CW / 2, c.cy, b, { anchor: "middle", baseline: "middle", mono: true, size: 16 });
    }
  });
  fig.text(X0 + N * CW + 20, c.cy, r.hex, { baseline: "middle", mono: true, color: "accent" });
});

for (const f of fig.save(out("05-twos-complement-reverse.svg"))) console.log(`▶ 已生成 ${f.file.replace(process.cwd() + "/", "")}（${f.bytes} 字节）`);
