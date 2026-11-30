// 栈帧的示意图。地址和数值是编的，用来说明画法，不是哪一次运行的结果。
import { fileURLToPath } from "node:url";
import { createFigure } from "../figure.mjs";

const out = name => fileURLToPath(new URL(`./out/${name}`, import.meta.url));

const rows = [
  ["调用者的栈帧", "0x7ffe…f8", "……"],
  ["返回地址", "0x7ffe…f0", "0x00401780"],
  ["保存的 RBP", "0x7ffe…e8", "0x7ffe…f0"],
  ["局部变量 b", "0x7ffe…e0", "20 (0x14)"],
  ["局部变量 a", "0x7ffe…d8", "10 (0x0a)"],
  ["第 5 个参数", "0x7ffe…d0", "…"],
];

const fig = createFigure({ width: 500, height: 248, title: "栈帧", desc: "调用一个函数时的栈帧。RBP 指向保存起来的旧 RBP，RSP 指向栈顶。" });
const cells = fig.stack(120, 16, 260, rows.map(() => 36));

rows.forEach(([name, addr, value], i) => {
  const c = cells[i];
  fig.text(110, c.cy, addr, { baseline: "middle", anchor: "end", mono: true, muted: true });
  fig.text(c.x + 10, c.cy, name, { baseline: "middle" });
  fig.text(c.x + c.w - 10, c.cy, value, { baseline: "middle", anchor: "end", mono: true });
});

for (const [i, reg] of [[2, "RBP"], [4, "RSP"]]) {
  fig.arrow([452, cells[i].cy, 386, cells[i].cy]);
  fig.text(458, cells[i].cy, reg, { baseline: "middle", mono: true });
}

for (const f of fig.save(out("stack-frame.svg"))) console.log(`▶ 已生成 ${f.file.replace(process.cwd() + "/", "")}（${f.theme}，${f.bytes} 字节）`);
