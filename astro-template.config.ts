// 站点配置：标题、域名、作者、社交链接。拼装时原样拷进模板。
// 带 TODO 的几处上线前要改。
import { defineTemplateConfig } from "@/types/config";
import siteBackgroundDark from "@/assets/images/site-background-dark.webp";
import siteBackgroundLight from "@/assets/images/site-background-light.webp";

export default defineTemplateConfig({
  site: {
    // 站点地址。仓库叫 kuops.github.io，所以部署在根路径上；这里填绑定好的域名
    url: "https://blog.kernel.fans/",
    // TODO 换成你的站点名称
    title: "Shiny 的博客",
    description: "命里有时终须有，命里无时莫强求。",
    author: "Shiny Hou",
    // TODO 换成你自己的头像（放进 public/ 目录）
    avatar: "/avatar.jpg",
    lang: "zh",
    timezone: "Asia/Shanghai",
    dir: "ltr",
    // 不想要全站背景图，把整个 background 删掉
    background: {
      dark: siteBackgroundDark,
      light: siteBackgroundLight,
      opacity: { dark: 0.15, light: 0.05 },
      quality: { dark: 80, light: 60 },
    },
  },
  i18n: {
    // 需要英文版就加上 "en"
    locales: ["zh","en"],
  },
  posts: {
    perPage: 5,
    perIndex: 4,
  },
  features: {
    editPost: {
      enabled: false,
    },
  },
  weather: {
    proxy: "https://weather.kernel.fans",
  },
  // TODO 换成你的链接
  socials: [{ name: "github", url: "https://github.com/kuops" }],
  shareLinks: [],
});
