// -2 在一个字节里的编码怎么来的：先写 2，按位取反，再加一。
// 数据是算术事实，不来自某次运行。同一组字节在 2026-11-30 的实测里出现过：
// 程序里写 int negative = -2，GCC 13.3 和 MSVC 19.52 编出来的数据段都是 FE FF FF FF。
import { fileURLToPath } from "node:url";
import { createFigure } from "../../../../../scripts/figures/figure.mjs";

const out = name => fileURLToPath(new URL(`../../../../../content/books/re-foundations/asm/numbers-and-memory-images/${name}`, import.meta.url));

const rows = [
  { label: "先写 2", bits: "00000010", hex: "0x02", changed: -1 },
  { label: "按位取反", bits: "11111101", hex: "0xFD", changed: -1 },
  { label: "加一", bits: "11111110", hex: "0xFE", changed: 7 },
];
const N = 8;
const CW = 32;
const RH = 44;
const X0 = 128;
const TOP = 20;

const fig = createFigure({ width: 470, height: 172, title: "求 -2 的补码", desc: "先写 2 的八位 0000 0010，按位取反得 1111 1101，再加一得 1111 1110，也就是 0xFE。" });

const cells = fig.stack(X0, TOP, N * CW, rows.map(() => RH), { seed: 83 });
rows.forEach((r, i) => {
  const c = cells[i];
  fig.text(X0 - 16, c.cy, r.label, { anchor: "end", baseline: "middle" });
  r.bits.split("").forEach((b, k) => {
    if (k > 0) fig.line(X0 + k * CW, c.y, X0 + k * CW, c.y + c.h, { seed: 83 + k });
    if (k === r.changed) {
      const f = fig.box(X0 + k * CW, c.y, CW, c.h, { fill: "solid", seed: 83 });
      fig.text(f.cx, f.cy, b, { anchor: "middle", baseline: "middle", mono: true, size: 16, color: "accent" });
    } else {
      fig.text(X0 + k * CW + CW / 2, c.cy, b, { anchor: "middle", baseline: "middle", mono: true, size: 16 });
    }
  });
  fig.text(X0 + N * CW + 20, c.cy, r.hex, { baseline: "middle", mono: true, color: "accent" });
});

for (const f of fig.save(out("04-twos-complement-steps.svg"))) console.log(`▶ 已生成 ${f.file.replace(process.cwd() + "/", "")}（${f.bytes} 字节）`);
