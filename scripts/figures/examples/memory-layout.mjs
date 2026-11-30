/**
 * 一个进程的地址空间，从高地址到低地址。
 *
 * 地址来自执行 cat /proc/self/maps 的一次输出，环境是 WSL2 上的 Ubuntu 24.04；
 * 节名来自 readelf -lW /usr/bin/cat 输出里的 Section to Segment mapping。
 * 每次运行地址都会不同。纵向不按比例，每个缺口都省略了若干映射。
 * 这些要写进图注，不画在图里。
 */
import { fileURLToPath } from "node:url";
import { createFigure } from "../figure.mjs";

const out = name => fileURLToPath(new URL(`./out/${name}`, import.meta.url));

const ADDR_X = 116; // 地址右对齐到这里
const X = 126; // 框的左边
const W = 412; // 框的宽度
const LIB = "/usr/lib/x86_64-linux-gnu/";

// top 是每块的上界，也就是 maps 里那一行的终点
const areas = [
  { top: "0x7ffd8087c000", name: "栈", path: "[stack]", tail: "rw-p", grow: "朝低地址增长" },
  { top: "0x753e70484000", name: "动态链接器", path: LIB + "ld-linux-x86-64.so.2", tail: "5 行映射" },
  { top: "0x753e70413000", name: "C 标准库", path: LIB + "libc.so.6", tail: "5 行映射" },
  { top: "0x57c012d44000", name: "堆", path: "[heap]", tail: "rw-p", grow: "朝高地址增长" },
];
const program = [
  { top: "0x57bfe4399000", sections: ".data .bss", perm: "rw-p" },
  { top: "0x57bfe4398000", sections: ".init_array .fini_array .data.rel.ro .dynamic .got", perm: "r--p" },
  { top: "0x57bfe4397000", sections: ".rodata .eh_frame_hdr .eh_frame", perm: "r--p" },
  { top: "0x57bfe4395000", sections: ".init .plt .plt.got .plt.sec .text .fini", perm: "r-xp" },
  { top: "0x57bfe4390000", sections: ".interp .dynsym .dynstr .rela.dyn .rela.plt 等", perm: "r--p" },
];
const programBottom = "0x57bfe438e000";

const GAP = 34; // 缺口的高度
const RX = X + W + 18; // 右侧标注的位置
const fig = createFigure({ width: 660, height: 592, title: "一个进程的地址空间", desc: "cat 进程的地址空间，从高到低是栈、动态链接器、C 标准库、堆和程序本身。" });
let y = 14;

// 框外左侧写上界地址，框内上排是名字，下排是路径和权限
function area(a) {
  const c = fig.box(X, y, W, 52, { fill: "solid" });
  y += 52;
  fig.text(ADDR_X, c.y + 22, a.top, { anchor: "end", mono: true, muted: true });
  fig.text(c.x + 10, c.y + 22, a.name);
  fig.text(c.x + 10, c.y + 42, a.path, { size: 12, mono: true, muted: true });
  fig.text(c.x + c.w - 10, c.y + 42, a.tail, { size: 12, anchor: "end", muted: true });
  if (a.grow) {
    const down = a.grow.includes("低");
    fig.arrow([RX, down ? c.y + 10 : c.y + c.h - 10, RX, down ? c.y + c.h - 10 : c.y + 10], { color: "accent" });
    fig.text(RX + 14, c.cy, a.grow, { baseline: "middle", color: "accent" });
  }
}

// 缺口：这里省略了别的映射，画三个点
function gap() {
  for (let i = -1; i <= 1; i++) fig.line(X + W / 2 - 2, y + GAP / 2 + i * 7, X + W / 2 + 2, y + GAP / 2 + i * 7, { width: 2.2 });
  y += GAP;
}

for (const [i, a] of areas.entries()) {
  area(a);
  if (i < areas.length - 1) gap();
}

const rows = fig.stack(X, y, W, program.map(() => 40), { fill: "solid" });
rows.forEach((c, i) => {
  fig.text(ADDR_X, c.y + 15, program[i].top, { anchor: "end", mono: true, muted: true });
  fig.text(c.x + 10, c.y + 25, program[i].sections, { size: 12, mono: true });
  fig.text(c.x + c.w - 10, c.y + 25, program[i].perm, { size: 12, anchor: "end", mono: true, muted: true });
});
const top = rows[0].y;
const bottom = rows[4].y + rows[4].h;
fig.text(ADDR_X, bottom + 17, programBottom, { anchor: "end", mono: true, muted: true });
fig.polyline([[RX + 4, top], [RX - 4, top], [RX - 4, bottom], [RX + 4, bottom]], { width: 1.1 });
fig.text(RX + 10, (top + bottom) / 2, "/usr/bin/cat", { baseline: "middle", size: 12, mono: true });

for (const f of fig.save(out("memory-layout.svg"))) console.log(`▶ 已生成 ${f.file.replace(process.cwd() + "/", "")}（${f.theme}，${f.bytes} 字节）`);
