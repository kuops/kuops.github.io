// 三份可执行文件里各有什么，谁用哪一样。示意，图里没有地址和字节。
// 依据 2026-12-01 的实测，Ubuntu 24.04、GCC 13.3、GDB 15.1：
//   readelf -S：arena（-g）有 .debug_info 和 .symtab；arena-plain 没有 .debug_*，.symtab 还在；
//   file /usr/bin/ls 是 stripped。GDB 里 break main 在前两份能下、在 ls 下不了，
//   print player 只在 arena 能看。记录在 attachments/writing/ch03-notes.md 和 symbols-in-ida.md。
import { fileURLToPath } from "node:url";
import { createFigure } from "../../../../../scripts/figures/figure.mjs";

const out = name => fileURLToPath(new URL(`../../../../../content/books/re-foundations/start/first-reverse-linux-images/${name}`, import.meta.url));

const WHO_W = 92;   // “谁用”那一列
const ROW_W = 130;  // 行标题那一列
const COL_W = 96;   // 每份程序一列
const RH = 46;      // 行高
const TOP = 48;     // 表格从哪儿开始
const WHO_X = 16;
const ROW_X = WHO_X + WHO_W + 30;
const COL_X = i => ROW_X + ROW_W + 16 + i * (COL_W + 12);

const rows = [
  { name: "指令和数据", note: "程序运行只用这个" },
  { name: "函数名", note: "平时就在文件里" },
  { name: "调试信息", note: "加了 -g 才有" },
];
const cols = [
  { file: "arena", note: "带 -g", has: [true, true, true] },
  { file: "arena-plain", note: "不带 -g", has: [true, true, false] },
  { file: "ls", note: "系统自带", has: [true, false, false] },
];

const fig = createFigure({
  width: COL_X(2) + COL_W + 16,
  height: TOP + RH * 3 + 16,
  title: "三份可执行文件里各有什么，谁用哪一样",
  desc: "指令和数据三份都有，CPU 运行只用这一样，所以 ls 没有名字照样能跑。函数名平时就留在文件里，break main 靠它。调试信息要加 -g 才有，print player 和停下来显示源码靠它。ls 两样都没有。",
});

// 左边：谁用
const who = fig.stack(WHO_X, TOP, WHO_W, [RH, RH * 2], { seed: 5, fill: "none" });
fig.text(who[0].cx, who[0].cy, "CPU 运行", { anchor: "middle", baseline: "middle" });
fig.text(who[1].cx, who[1].cy, "调试器", { anchor: "middle", baseline: "middle" });

// 中间：行标题
rows.forEach((r, i) => {
  const cy = TOP + RH * i + RH / 2;
  fig.text(ROW_X + ROW_W / 2, cy - 8, r.name, { anchor: "middle", baseline: "middle", size: 14 });
  fig.text(ROW_X + ROW_W / 2, cy + 12, r.note, { anchor: "middle", baseline: "middle", size: 12, muted: true });
});

// 小箭头：谁用哪几行
const y1 = TOP + RH * 0.5, y2 = TOP + RH * 1.5, y3 = TOP + RH * 2.5, ym = TOP + RH * 2;
const bx = WHO_X + WHO_W, vx = bx + 13, tipX = ROW_X - 4;
fig.arrow([bx + 3, y1, tipX, y1], { color: "ink", head: 7 });
fig.polyline([[bx + 3, ym], [vx, ym]], { color: "ink" });
fig.polyline([[vx, y2], [vx, y3]], { color: "ink" });
fig.arrow([vx, y2, tipX, y2], { color: "ink", head: 7 });
fig.arrow([vx, y3, tipX, y3], { color: "ink", head: 7 });

// 右边：三份程序
cols.forEach((c, i) => {
  const x = COL_X(i);
  fig.text(x + COL_W / 2, 22, c.file, { anchor: "middle", mono: true, size: 13 });
  fig.text(x + COL_W / 2, 38, c.note, { anchor: "middle", size: 12, muted: true });
  const cells = fig.stack(x, TOP, COL_W, [RH, RH, RH], { seed: 20 + i, fill: "none" });
  cells.forEach((cell, r) => {
    if (c.has[r]) {
      fig.box(cell.x, cell.y, cell.w, cell.h, { seed: 20 + i, fill: "solid" });
      fig.text(cell.cx, cell.cy, "有", { anchor: "middle", baseline: "middle", size: 14 });
    } else {
      fig.text(cell.cx, cell.cy, "没有", { anchor: "middle", baseline: "middle", size: 13, muted: true });
    }
  });
});

for (const f of fig.save(out("02-whats-in-the-file.svg"))) console.log(`▶ 已生成 ${f.file.replace(process.cwd() + "/", "")}（${f.bytes} 字节）`);
console.log(`  画布 ${fig.width} x ${fig.height}`);
