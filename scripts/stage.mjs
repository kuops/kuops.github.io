#!/usr/bin/env node
/**
 * 把内容仓库拼装成模板项目，放在 .build/ 里。
 *
 *   node scripts/stage.mjs dev [astro dev 的参数]   拼装（内容用软链，改了即时生效）并启动预览
 *   node scripts/stage.mjs build                     拼装（内容拷贝一份）并构建，产物在 .build/dist
 *   node scripts/stage.mjs new <文件名> [标题]       新建一篇文章
 *
 * 本地和 CI 用的是同一个脚本。模板地址和版本见 .template-ref。
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cp,
  lstat,
  readFile,
  rm,
  symlink,
  unlink,
  watch,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const buildDir = path.join(root, ".build");
const srcData = path.join(buildDir, "src", "data");
const installedMark = path.join(
  buildDir,
  "node_modules",
  ".template-installed"
);

const [command, ...args] = process.argv.slice(2);

function run(cmd, cmdArgs, cwd = buildDir) {
  const result = spawnSync(cmd, cmdArgs, { cwd, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

async function exists(target) {
  try {
    await lstat(target);
    return true;
  } catch {
    return false;
  }
}

/**
 * 删除 .build 里的一个路径。软链只删链接本身，不会进入它指向的内容目录。
 * 传进来的路径必须在 .build 里面。
 */
async function remove(target) {
  const relative = path.relative(buildDir, target);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`拒绝删除 .build 之外的路径：${target}`);
  }
  if (!(await exists(target))) return;
  if ((await lstat(target)).isDirectory()) {
    await rm(target, { recursive: true });
  } else {
    await unlink(target);
  }
}

async function readTemplateRef() {
  const lines = (await readFile(path.join(root, ".template-ref"), "utf8"))
    .split("\n")
    .map(line => line.trim())
    .filter(line => line && !line.startsWith("#"));
  if (lines.length < 2) {
    throw new Error(
      ".template-ref 里要写两行：模板仓库地址、版本（commit sha 或 tag）"
    );
  }
  return { repository: lines[0], ref: lines[1] };
}

/** .build 里有一份指定版本的模板，且是干净的工作区 */
async function ensureTemplate({ repository, ref }) {
  const normalize = url => url.replace(/\/$/, "").replace(/\.git$/, "");
  const hasClone = await exists(path.join(buildDir, ".git"));
  let current = "";

  if (hasClone) {
    const out = spawnSync("git", ["remote", "get-url", "origin"], {
      cwd: buildDir,
      encoding: "utf8",
    });
    current = (out.stdout ?? "").trim();
  }

  if (hasClone && normalize(current) !== normalize(repository)) {
    // 换模板了，整个 .build 重建
    if (path.basename(buildDir) !== ".build") throw new Error("buildDir 异常");
    await rm(buildDir, { recursive: true, force: true });
    console.log(`▶ 换了模板，重新克隆 ${repository}`);
    run("git", ["clone", repository, buildDir], root);
  } else if (!hasClone) {
    console.log(`▶ 克隆模板 ${repository}`);
    run("git", ["clone", repository, buildDir], root);
  } else {
    // 丢掉上一次拼装留下的改动，再切到指定版本
    await remove(srcData);
    run("git", ["checkout", "--", "."]);
    run("git", ["clean", "-fd"]);
    // 离线时拉不到新版本，但本地已有的版本还能用
    if (spawnSync("git", ["fetch", "origin"], { cwd: buildDir }).status !== 0) {
      console.warn("！拉取不到模板的最新信息，使用本地已有的版本");
    }
  }

  run("git", ["checkout", "--detach", ref]);
}

/** 模板的依赖文件变了，才重新安装依赖。只改了模板的代码时不重装。 */
async function ensureDeps() {
  const lock = await readFile(path.join(buildDir, "package-lock.json"));
  const pkg = await readFile(path.join(buildDir, "package.json"));
  const key = createHash("sha256").update(lock).update(pkg).digest("hex");
  if (await exists(installedMark)) {
    if ((await readFile(installedMark, "utf8")) === key) return;
  }
  console.log("▶ 安装模板依赖");
  run("npm", ["ci"]);
  await writeFile(installedMark, key);
}

/** 站点配置和 public/、custom/ 是拷进模板的，会覆盖模板自己的同名文件 */
async function copySiteFiles() {
  await cp(
    path.join(root, "astro-template.config.ts"),
    path.join(buildDir, "astro-template.config.ts")
  );
  for (const [from, to] of [
    ["public", "public"],
    ["custom", "src/custom"],
  ]) {
    if (await exists(path.join(root, from))) {
      await cp(path.join(root, from), path.join(buildDir, to), {
        recursive: true,
      });
    }
  }
}

/**
 * 预览期间，上面这几样有改动就重新拷一份，不用重启预览。
 * （内容目录是软链，本来就是实时的。）
 */
async function syncSiteFilesOnChange() {
  const dirs = ["public", "custom"];
  const isSource = name =>
    name === "astro-template.config.ts" ||
    dirs.some(dir => name === dir || name.startsWith(dir + path.sep));

  let timer;
  const onChange = name => {
    if (!name || !isSource(name)) return;
    // 保存一次会触发好几个事件，合并成一次拷贝
    clearTimeout(timer);
    timer = setTimeout(async () => {
      await copySiteFiles();
      console.log(`▶ 已同步 ${name}`);
    }, 100);
  };

  for (const target of [root, ...dirs.map(dir => path.join(root, dir))]) {
    if (target !== root && !(await exists(target))) continue;
    const watcher = watch(target, { recursive: target !== root });
    (async () => {
      for await (const event of watcher) onChange(event.filename);
    })().catch(() => {});
  }
}

async function stage(mode) {
  const template = await readTemplateRef();
  await ensureTemplate(template);
  await ensureDeps();

  await remove(srcData);
  if (mode === "dev") {
    await symlink(
      path.relative(path.dirname(srcData), path.join(root, "content")),
      srcData,
      "dir"
    );
  } else {
    await cp(path.join(root, "content"), srcData, { recursive: true });
  }
  await copySiteFiles();

  console.log(`▶ 已拼装到 .build/（模板 ${template.ref.slice(0, 7)}）`);
}

function dev(extraArgs) {
  const child = spawn("npm", ["run", "dev", "--", ...extraArgs], {
    cwd: buildDir,
    stdio: "inherit",
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => child.kill(signal));
  }
  child.on("exit", code => process.exit(code ?? 0));
}

async function newPost([slug, ...titleParts]) {
  if (!slug) {
    throw new Error('用法：npm run new -- <文件名> "标题"');
  }
  const title = titleParts.join(" ") || slug;
  const file = path.join(root, "content", "blog", `${slug}.md`);
  if (await exists(file)) throw new Error(`已经存在：${file}`);
  const date = new Date().toLocaleDateString("sv-SE");
  const frontmatter = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `pubDatetime: ${date}`,
    'description: ""',
    "---",
    "",
    "",
  ].join("\n");
  await writeFile(file, frontmatter);
  console.log(`▶ 已创建 ${path.relative(root, file)}`);
}

if (command === "dev") {
  await stage("dev");
  await syncSiteFilesOnChange();
  dev(args);
} else if (command === "build") {
  await stage("build");
  run("npm", ["run", "build"]);
} else if (command === "new") {
  await newPost(args);
} else {
  console.log("用法：npm run dev | npm run build | npm run new -- <文件名> [标题]");
  process.exit(1);
}
