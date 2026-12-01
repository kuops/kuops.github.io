// 一个四字节的数在内存里怎么放：低地址放低字节。
// 字节和地址来自 2026-12-01 的一次实测，GCC 13.3、-O0、Ubuntu 24.04，GDB 15.1 里 x/4xb &distance 的输出，
// 原始记录在 attachments/writing/ch04/linux-gdb.txt。地址只在那一次成立，换一台机器不一样，图注里要说明。
import { fileURLToPath } from "node:url";
import { createFigure } from "../../../../../scripts/figures/figure.mjs";

const out = name => fileURLToPath(new URL(`../../../../../content/books/re-foundations/asm/numbers-and-memory-images/${name}`, import.meta.url));

const CELLS = [
  { addr: "0x555555558018", byte: "78" },
  { addr: "0x555555558019", byte: "56" },
  { addr: "0x55555555801A", byte: "34" },
  { addr: "0x55555555801B", byte: "12" },
];
const CW = 118;
const CH = 60;
const X0 = 56;
const TOP = 44;

const fig = createFigure({ width: 560, height: 214, title: "小端：低地址放低字节", desc: "变量 distance 的值是 0x12345678，在内存里从低地址到高地址依次是 78、56、34、12 四个字节。" });

fig.text(X0 - 12, 22, "地址", { anchor: "end", muted: true, size: 12 });
fig.text(X0 - 12, TOP + CH / 2, "内存里", { anchor: "end", baseline: "middle" });
CELLS.forEach((c, i) => {
  const x = X0 + i * CW;
  fig.text(x + CW / 2, 22, c.addr, { anchor: "middle", muted: true, mono: true, size: 12 });
  const b = fig.box(x, TOP, CW, CH, { seed: 23 + i });
  fig.text(b.cx, b.cy, c.byte, { anchor: "middle", baseline: "middle", mono: true, size: 22 });
});

const first = X0 + CW / 2;
const last = X0 + 3.5 * CW;
fig.text(first, TOP + CH + 26, "最低的字节", { anchor: "middle", color: "accent" });
fig.text(last, TOP + CH + 26, "最高的字节", { anchor: "middle", color: "accent" });

const arrowY = TOP + CH + 62;
fig.text(X0 + 2 * CW, arrowY - 10, "拼成一个数的时候，从右往左读", { anchor: "middle", muted: true });
fig.arrow([last, arrowY, first, arrowY], { color: "ink" });
fig.text(X0 + 2 * CW, arrowY + 38, "0x12345678", { anchor: "middle", mono: true, size: 20, color: "accent" });

for (const f of fig.save(out("02-byte-order.svg"))) console.log(`▶ 已生成 ${f.file.replace(process.cwd() + "/", "")}（${f.bytes} 字节）`);
