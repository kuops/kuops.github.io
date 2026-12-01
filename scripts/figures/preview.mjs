/**
 * 生成一个深浅各半的页面，把画好的图直接写进页面，在浏览器里看效果。
 * 做法照模板：图内联，外面一层页面底色的面板，颜色取自 CSS 变量。
 * 示意图的变量直接读 custom/Head.astro，预览的和页面上的用的是同一份；模板自己的几个颜色变量在这里写死两套。
 *
 *   node scripts/figures/preview.mjs                  预览两个示例的全部输出
 *   node scripts/figures/preview.mjs a.svg b.svg …    预览指定的图
 *
 * 页面在 <系统临时目录>/opencode/figure-preview/index.html，在这个目录里起一个静态服务器打开：
 *   cd /tmp/opencode/figure-preview && python3 -m http.server 4399 --bind 127.0.0.1
 *   http://127.0.0.1:4399/        端口被占用就换一个
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const exampleOut = join(here, "examples", "out");
const given = process.argv.slice(2);
const files = (given.length
  ? given
  : readdirSync(exampleOut).filter(f => f.endsWith(".svg")).map(f => join(exampleOut, f))
).filter(f => f.endsWith(".svg"));
if (!files.length) {
  console.error("没有可预览的图。先跑画图脚本，或者把要预览的 .svg 路径列在后面。");
  process.exit(1);
}

const outDir = join(tmpdir(), "opencode", "figure-preview");
mkdirSync(outDir, { recursive: true });

const figures = files.map(file => {
  const svg = readFileSync(file, "utf8").trim();
  if (!svg.startsWith("<svg")) throw new Error(`不是 SVG，或者开头不是 <svg>：${file}`);
  return { name: basename(file), svg };
});

const headStyles = readFileSync(
  join(here, "..", "..", "custom", "Head.astro"),
  "utf8"
).match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1];
if (!headStyles) throw new Error("custom/Head.astro 里没找到 <style>");
// 页面上 :root 的规则对两种主题都生效，预览页让它两半都有；深色的规则挂在 html[data-theme="dark"] 上，挪到深色那一半
const figureVariables = headStyles
  .trim()
  .replace(":root", ".light, .dark")
  .replace('html[data-theme="dark"]', ".dark");

const half = theme => {
  const dark = theme === "dark";
  return `<section class="${theme}"><h2>${dark ? "深色模式" : "浅色模式"}</h2>${figures.map(f => f.svg).join("\n")}</section>`;
};

writeFileSync(
  join(outDir, "index.html"),
  `<!doctype html>
<meta charset="utf-8">
<title>示意图预览</title>
<style>
  body { margin: 0; font-family: system-ui, "Noto Sans SC", sans-serif; }
  section { padding: 28px 16px 20px; }
  h2 { margin: 0 0 20px; text-align: center; font-size: 15px; font-weight: 600; }
  .light { background: #fdfdfd; color: #282728; --background: #fdfdfd; --foreground: #282728; --muted: #e6e6e6; --muted-foreground: #666666; --accent: #006cac; --border: #ece9e9; }
  .dark { background: #282c34; color: #eaedf3; --background: #282c34; --foreground: #eaedf3; --muted: #353c4d; --muted-foreground: #a0a0a0; --accent: #c678dd; --border: #3e4451; }
  /* 下面照模板对内联示意图的规则 */
  svg { display: block; margin: 0 auto 20px; max-width: 100%; height: auto; padding: 1rem; border: 1px solid var(--border); border-radius: 0.5rem; background-color: var(--background); }
${figureVariables}
</style>
${half("light")}${half("dark")}
`
);

console.log(`▶ 预览页在 ${join(outDir, "index.html")}，共 ${figures.length} 张图`);
console.log(`  用静态服务器打开：cd ${outDir} && python3 -m http.server 4399 --bind 127.0.0.1，然后访问 http://127.0.0.1:4399/`);
