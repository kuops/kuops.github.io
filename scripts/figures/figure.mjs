/**
 * 用坐标画手绘风格的 SVG 示意图。坐标的单位就是像素，想放哪儿就写哪儿。
 *
 *   import { createFigure } from "./figure.mjs";
 *
 *   const fig = createFigure({ width: 500, height: 248, title: "栈帧" });
 *   const box = fig.box(120, 16, 260, 36);
 *   fig.text(box.x + 10, box.cy, "返回地址", { baseline: "middle" });
 *   fig.save("out/stack-frame.svg"); // 深浅各出一份
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import rough from "roughjs";

// 图不画背景。页面上垫着模板的底色（浅色 #e6e6e6，深色 #353c4d），颜色按那个底配。
export const themes = {
  light: { text: "#282728", muted: "#666666", accent: "#006cac", ink: "#9370DB", hatch: "#D9D2F6", fill: "#ECECFF" },
  dark: { text: "#eaedf3", muted: "#a0a0a0", accent: "#61afef", ink: "#c678dd", hatch: "#6b5880", fill: "#3a3045" },
};

// 页面的网络字体用不到图片上，这里是模板回退链里的系统字体。
export const fonts = {
  sans: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
  mono: 'ui-monospace, "SF Mono", "Cascadia Mono", Consolas, "DejaVu Sans Mono", monospace',
};

// rough 只认颜色字符串。先用占位色画，输出时再换成主题里的颜色。
const ROLE = { fill: "#000001", hatch: "#000002", ink: "#000003", accent: "#000004" };
const NAME = Object.fromEntries(Object.entries(ROLE).map(([k, v]) => [v, k]));

const r1 = n => String(Math.round(n * 10) / 10);
const roundD = d => d.replace(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi, m => r1(parseFloat(m))).replace(/, /g, " ");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function createFigure({ width, height, title, desc }) {
  const gen = rough.generator();
  const fills = [];
  const strokes = [];
  const texts = [];
  let autoSeed = 7;

  function take(o) {
    return { seed: o.seed ?? autoSeed++, roughness: o.roughness ?? 1, bowing: o.bowing ?? 1 };
  }

  function collect(drawable, dash) {
    for (const p of gen.toPaths(drawable)) {
      if (p.fill && p.fill !== "none") fills.push({ role: NAME[p.fill] ?? p.fill, d: p.d });
      else if (p.stroke && p.stroke !== "none") strokes.push({ role: NAME[p.stroke] ?? p.stroke, width: p.strokeWidth, dash, d: p.d });
    }
  }

  function outline(x, y, w, h, o, dash) {
    const role = o.color ?? "ink";
    collect(gen.rectangle(x, y, w, h, { ...take(o), stroke: ROLE[role], strokeWidth: o.width ?? 1.3, strokeLineDash: dash ?? [] }), dash);
  }

  // 一个框：左上角加宽高。fill 默认是淡阴影线，"solid" 是实心浅色，"none" 只描边。
  function box(x, y, w, h, o = {}) {
    const t = take(o);
    if (o.fill === "solid") collect(gen.rectangle(x, y, w, h, { ...t, stroke: "none", fill: ROLE.fill, fillStyle: "solid" }));
    else if (o.fill !== "none") collect(gen.rectangle(x, y, w, h, { ...t, stroke: ROLE.hatch, strokeWidth: 0.5, fill: ROLE.hatch, fillStyle: "hachure", fillWeight: 0.5, hachureGap: o.gap ?? 9, hachureAngle: -41 }));
    outline(x, y, w, h, o, o.dash);
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  }

  // 上下紧挨的一列框。共用一个种子，相邻的边才重合成一条线。
  function stack(x, y, w, heights, o = {}) {
    const seed = o.seed ?? autoSeed++;
    const cells = [];
    let top = y;
    for (const h of heights) {
      cells.push(box(x, top, w, h, { ...o, seed }));
      top += h;
    }
    return cells;
  }

  function line(x1, y1, x2, y2, o = {}) {
    const dash = o.dash;
    collect(gen.line(x1, y1, x2, y2, { ...take(o), stroke: ROLE[o.color ?? "ink"], strokeWidth: o.width ?? 1.3, strokeLineDash: dash ?? [] }), dash);
  }

  function polyline(points, o = {}) {
    const dash = o.dash;
    collect(gen.linearPath(points, { ...take(o), stroke: ROLE[o.color ?? "ink"], strokeWidth: o.width ?? 1.3, strokeLineDash: dash ?? [] }), dash);
  }

  // 一个箭头，画在最后一个点上。
  function arrow(points, o = {}) {
    const pts = typeof points[0] === "number" ? [[points[0], points[1]], [points[2], points[3]]] : points;
    const t = take(o);
    const [tx, ty] = pts[pts.length - 1];
    const [px, py] = pts[pts.length - 2];
    const th = Math.atan2(ty - py, tx - px);
    const len = o.head ?? 9;
    const opt = { ...t, stroke: ROLE[o.color ?? "ink"], strokeWidth: o.width ?? 1.4 };
    const body = pts.slice(0, -1).concat([[tx - len * 0.5 * Math.cos(th), ty - len * 0.5 * Math.sin(th)]]);
    if (body.length > 2) collect(gen.linearPath(body, opt), o.dash);
    else collect(gen.line(body[0][0], body[0][1], body[1][0], body[1][1], opt), o.dash);
    const a = th + Math.PI - Math.PI / 6;
    const b = th + Math.PI + Math.PI / 6;
    collect(gen.line(tx, ty, tx + len * Math.cos(a), ty + len * Math.sin(a), { ...opt, seed: t.seed + 101 }));
    collect(gen.line(tx, ty, tx + len * Math.cos(b), ty + len * Math.sin(b), { ...opt, seed: t.seed + 202 }));
  }

  // 一行字：x、y 是基线的起点。baseline: "middle" 时 y 表示字的垂直中心。
  function text(x, y, str, o = {}) {
    const size = o.size ?? 13;
    texts.push({ x, y: y + (o.baseline === "middle" ? size * 0.36 : 0), size, anchor: o.anchor ?? "start", role: o.color ?? (o.muted ? "muted" : "text"), mono: !!o.mono, bold: !!o.bold, str });
  }

  function svg(theme = "light") {
    const c = themes[theme];
    const groups = (arr, kind) => {
      const m = new Map();
      for (const s of arr) {
        const k = `${s.role}|${s.width}|${s.dash?.join(" ")}`;
        if (!m.has(k)) m.set(k, { ...s, d: [] });
        m.get(k).d.push(s.d);
      }
      return [...m.values()].map(g => {
        const attrs = kind === "fill" ? `fill="${c[g.role]}"` : `fill="none" stroke="${c[g.role]}" stroke-width="${g.width}" stroke-linecap="round" stroke-linejoin="round"${g.dash?.length ? ` stroke-dasharray="${g.dash.join(" ")}"` : ""}`;
        return `<g ${attrs}>${g.d.map(d => `<path d="${roundD(d)}"/>`).join("")}</g>`;
      }).join("");
    };
    const t = texts.map(x => `<text x="${r1(x.x)}" y="${r1(x.y)}" font-size="${x.size}" text-anchor="${x.anchor}" fill="${c[x.role]}"${x.bold ? ' font-weight="600"' : ""} class="${x.mono ? "figure-mono" : "figure-sans"}">${esc(x.str)}</text>`).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title ?? "")}">` +
      `<title>${esc(title ?? "")}</title>${desc ? `<desc>${esc(desc)}</desc>` : ""}` +
      `<style>.figure-sans{font-family:${fonts.sans}}.figure-mono{font-family:${fonts.mono}}</style>` +
      groups(fills, "fill") + groups(strokes, "stroke") + t +
      `</svg>`;
  }

  // 深浅各出一份：浅色用给定的路径，深色在后面加 -dark。返回写下的文件。
  function save(path, o = {}) {
    if (!path.endsWith(".svg")) throw new Error(`文件名要以 .svg 结尾：${path}`);
    mkdirSync(dirname(path), { recursive: true });
    return (o.themes ?? ["light", "dark"]).map(t => {
      const file = t === "light" ? path : path.replace(/\.svg$/, "-dark.svg");
      const s = svg(t);
      writeFileSync(file, s);
      return { theme: t, file, bytes: Buffer.byteLength(s) };
    });
  }

  return { width, height, box, stack, line, polyline, arrow, text, svg, save };
}
