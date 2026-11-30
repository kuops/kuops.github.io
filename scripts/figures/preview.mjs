/**
 * 生成一个深浅各半的页面，用 <img> 引用画好的图，在浏览器里看效果。
 * 页面照模板对正文图片的规则给图垫底色、加边框。
 *
 *   node scripts/figures/preview.mjs                  预览两个示例的全部输出
 *   node scripts/figures/preview.mjs a.svg b.svg …    预览指定的图，xxx-dark.svg 自动归到深色那一半
 *
 * 页面在 <系统临时目录>/opencode/figure-preview/index.html，在这个目录里起一个静态服务器打开：
 *   cd /tmp/opencode/figure-preview && python3 -m http.server 4399 --bind 127.0.0.1
 *   http://127.0.0.1:4399/        端口被占用就换一个
 */
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const exampleOut = join(here, "examples", "out");
const given = process.argv.slice(2);
const files = (given.length ? given : readdirSync(exampleOut).filter(f => f.endsWith(".svg")).map(f => join(exampleOut, f))).filter(f => f.endsWith(".svg"));

const outDir = join(tmpdir(), "opencode", "figure-preview");
mkdirSync(outDir, { recursive: true });

const sizeOf = file => {
  const m = readSvg(file).match(/<svg[^>]*\swidth="(\d+)"\sheight="(\d+)"/);
  if (!m) throw new Error(`读不到画布的宽高：${file}`);
  return [m[1], m[2]];
};
const readSvg = file => readFileSync(file, "utf8");

const figures = new Map();
for (const file of files) {
  const dark = basename(file).endsWith("-dark.svg");
  const name = basename(file).replace(/-dark\.svg$/, ".svg");
  copyFileSync(file, join(outDir, basename(file)));
  if (!figures.has(name)) figures.set(name, {});
  figures.get(name)[dark ? "dark" : "light"] = basename(file);
}

const half = theme => {
  const dark = theme === "dark";
  const imgs = [...figures].map(([name, f]) => {
    const file = f[theme];
    if (!file) return `<!-- ${name} 没有${dark ? "深" : "浅"}色版 -->`;
    const [w, h] = sizeOf(join(outDir, file));
    return `<img src="${file}" width="${w}" height="${h}" alt="${name}">`;
  });
  return `<section class="${theme}"><h2>${dark ? "深色模式" : "浅色模式"}</h2>${imgs.join("")}</section>`;
};

writeFileSync(join(outDir, "index.html"), `<!doctype html>
<meta charset="utf-8">
<title>示意图预览</title>
<style>
  body { margin: 0; font-family: system-ui, "Noto Sans SC", sans-serif; }
  section { padding: 28px 16px 20px; }
  h2 { margin: 0 0 20px; text-align: center; font-size: 15px; font-weight: 600; }
  .light { background: #fdfdfd; color: #282728; }
  .dark { background: #282c34; color: #eaedf3; }
  /* 下面照模板对正文图片的规则 */
  img { display: block; margin: 0 auto 20px; border: 1px solid var(--border); background-color: var(--muted); max-width: 100%; height: auto; }
  .light { --muted: #e6e6e6; --border: #ece9e9; }
  .dark { --muted: #353c4d; --border: #3e4451; }
</style>
${half("light")}${half("dark")}
`);

console.log(`▶ 预览页在 ${join(outDir, "index.html")}，共 ${figures.size} 张图`);
console.log(`  用静态服务器打开：cd ${outDir} && python3 -m http.server 4399 --bind 127.0.0.1，然后访问 http://127.0.0.1:4399/`);
