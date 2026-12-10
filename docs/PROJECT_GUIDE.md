# 项目使用与扩展指南

本文按当前代码说明网站结构、配置入口、内容工作流和常见扩展方法。项目采用 Astro 静态输出：页面在构建时生成 HTML，浏览器端只为筛选、标签切换和分享等交互加载少量脚本。没有在线管理后台、运行时数据库或服务端文章上传接口。

## 目录结构

```text
.
├── site.config.ts                # 站点信息、全局导航、社交链接、分享文案
├── astro.config.mjs              # Astro 集成与正式站点 URL
├── tailwind.config.js            # Tailwind 内容扫描、自定义主题和插件
├── postcss.config.js             # Tailwind 与 Autoprefixer
├── package.json                  # 依赖、Node/npm 要求和命令
├── .nvmrc                        # 推荐 Node 版本
├── docs/                         # 本项目使用和扩展说明
├── public/                       # 不经打包处理的公开资源
│   ├── LG5A.mp4                  # 欢迎页背景视频
│   └── images/                   # 正文布局背景图
└── src/
    ├── pages/                    # 按文件路径生成网页和 RSS
    ├── layouts/                  # 页面外壳与首页内容切换
    ├── components/               # 页面可复用模块
    ├── content/                  # 博客文章与文章字段校验
    └── styles/global.css         # 全站基础样式
```

### 根目录配置文件

| 文件 | 作用 |
| --- | --- |
| `package.json` / `package-lock.json` | 声明依赖、Node/npm 版本范围和 npm 命令；lock 文件锁定实际依赖版本。 |
| `.nvmrc` | `nvm use` 读取的推荐 Node 版本。 |
| `tsconfig.json` | 继承 Astro strict TypeScript 配置，并启用 React JSX 类型设置。 |
| `astro.config.mjs` | 注册 Astro 集成，并从 `PUBLIC_SITE_URL` 读取站点域名。 |
| `tailwind.config.js` | 设置扫描范围、自定义字体、字号、阴影、动画和 Typography 插件。 |
| `postcss.config.js` | 运行 Tailwind CSS 和 Autoprefixer。 |
| `.gitignore` | 排除依赖目录、构建产物、本地生成文件和 `public/`。 |

## 每个模块的职责

### 页面 `src/pages/`

| 文件 | 生成页面 | 用途 |
| --- | --- | --- |
| `index.astro` | `/` | 独立欢迎页；展示背景视频、标题和进入主页按钮。 |
| `homepage.astro` | `/homepage/` | 个人主页组合入口；把侧边栏、页头、快捷入口和网站/博客切换装进 `Layout`。 |
| `about.astro` | `/about/` | 关于页面；姓名来自 `site.config.ts`，正文目前在此文件编辑。 |
| `blog/index.astro` | `/blog/` | 文章归档；读取已发布文章，提供关键词搜索、标签筛选和筛选结果提示。筛选条件写在 `?q=`、`?tag=` 查询参数中。 |
| `blog/[...slug].astro` | `/blog/<slug>/` | 根据 Markdown 文件生成文章详情页；包含日期、标签、分享和返回归档链接。 |
| `rss.xml.js` | `/rss.xml` | 生成最近 10 篇已发布文章的 RSS；草稿不会进入 feed。 |

`src/pages` 下的文件名就是 URL 结构。新增 `src/pages/contact.astro` 会生成 `/contact/`。带方括号的 `[...slug].astro` 是 Astro 的动态路由模板，构建时由 `getStaticPaths()` 为每篇非草稿文章生成静态页面。

### 页面外壳与组合布局 `src/layouts/`

- **`Layout.astro`**：管理 HTML 元信息、全站背景、导航、主内容区域和页脚。页面通过 `content` slot 放正文；需要左侧栏的页面再提供 `sidebar` slot。提供 `title`、`description` 和 `contentWidth` 属性。页面外壳至少占满视口高度，短页面的页脚会落在底部，长页面的页脚排在正文之后。
- **侧边栏布局规则**：提供 `sidebar` slot 时使用桌面双栏布局；没有侧边栏时切换为居中的单栏布局。`contentWidth` 可用 `narrow`（默认，正文导航最大宽度为 `max-w-3xl`）或 `wide`（`max-w-4xl`）。正文自己的宽度由页面组件控制，应与该属性保持一致。
- **`WebBlogSwitcher.astro`**：个人主页的“常用网站 / 博客文章”标签栏。它组合 `WebList` 和 `BlogList`，同步 `#content-web` / `#content-blog` 地址片段，并支持方向键及 Home/End 键切换。

新增普通页面的基本模板：

```astro
---
import Layout from "../layouts/Layout.astro";
---

<Layout title="联系 | Iamwle" description="联系信息。" contentWidth="narrow">
  <Fragment slot="content">
    <section class="mx-auto w-full max-w-3xl rounded-3xl border border-white/10 bg-zinc-950/80 p-6">
      <h1 class="text-3xl font-bold">联系</h1>
      <p class="mt-4 text-zinc-300">在这里添加页面内容。</p>
    </section>
  </Fragment>
</Layout>
```

如果新页面需要左侧栏，按 `src/pages/homepage.astro` 的写法提供 `sidebar` slot，并相应调整内容宽度。

### 可复用组件 `src/components/`

| 文件 | 用途 | 常见修改 |
| --- | --- | --- |
| `HeaderSection.astro` | 主页品牌标题、说明、社交链接和装饰性贡献图 SVG。 | 社交链接在 `site.config.ts` 配置；贡献图是组件内 SVG，不会连接 GitHub API。 |
| `Sidebar.astro` | 原始侧边栏的个人资料、兴趣标签和时间线。 | 修改文件顶部的 `tags`、`timeline` 数组；外观在文件内 `<style>` 调整。 |
| `WebsiteGrid.astro` | 主页的四个快捷入口：网站、博客、关于和 RSS。 | 修改文件顶部 `links` 数组中的 `title`、`href`、`iconClass`。 |
| `WebList.astro` | 常用网站目录、分类、搜索和无结果提示。 | 修改文件顶部 `sites` 数组；分类按钮会从数据自动生成。 |
| `BlogList.astro` | 主页博客标签页中的文章卡片列表。 | 文章来自内容集合；卡片结构和首页展示样式在此调整。 |
| `FooterSection.astro` | 全站页脚导航和版权信息。 | 导航读取 `site.config.ts`；版权姓名读取同一配置。 |

**添加常用网站**：在 `WebList.astro` 的 `sites` 数组增加一项。字段包括名称、网址、分类、简介、卡片缩写和渐变色：

```js
{
  name: "服务名称",
  url: "https://example.com/",
  category: "效率",
  description: "一句话介绍这个网站。",
  mark: "EX",
  tone: "from-sky-500 to-indigo-700",
}
```

`category` 是筛选依据；使用新分类名称会自动新增分类按钮。`mark` 适合放 1–4 个字符。`tone` 使用 Tailwind 渐变颜色类。

**添加主页快捷入口**：在 `WebsiteGrid.astro` 的 `links` 数组增加 `{ title, href, iconClass }`。图标类使用 Font Awesome 6 名称；外链如果需要新标签页，应设置 `target="_blank"` 并附加 `rel="noopener noreferrer"`。

### 博客内容 `src/content/`

- **`src/content/config.ts`**：定义 `blog` 集合以及 frontmatter 字段校验规则。
- **`src/content/blog/*.md`**：一篇文章一个 Markdown 文件。文件名（不含扩展名）作为 URL slug。
- **`example-draft.md`**：可复制的草稿示例。设置 `draft: true` 后不会生成详情页、列表条目或 RSS 项目。

## 配置站点

### 全局信息与导航

编辑根目录 `site.config.ts`：

- `siteConfig.author`：作者名称，用于页脚、关于页等。
- `siteConfig.title`：默认页面标题。
- `siteConfig.description`：默认描述和社交预览摘要。
- `siteConfig.lang`、`siteConfig.ogLocale`：页面语言及 Open Graph 语言。
- `siteConfig.shareMessage`：文章分享时附带的默认分享文字。
- `navLinks`：全局导航数组，每项为 `{ text, href }`。更改这里会同步页头/页脚导航。
- `socialLinks`：社交入口数组，每项为 `{ name, href, icon }`。链接必须是你自己的有效主页；`icon` 是 Font Awesome 图标类，例如 `fab fa-github`。空数组时保留模板中的装饰图标。

`site.config.ts` 用 TypeScript 接口检查字段形状；新增配置字段时，要同时更新接口和导出对象。文章 RSS 的 feed 标题和简介目前写在 `src/pages/rss.xml.js`，需要自定义时直接编辑该文件。

配置示例：

```ts
export const navLinks = [
  { text: "首页", href: "/homepage/" },
  { text: "博客", href: "/blog/" },
  { text: "关于", href: "/about/" },
];

export const socialLinks = [
  { name: "GitHub", href: "https://github.com/你的账号", icon: "fab fa-github" },
];
```

导航链接可使用站内路径（如 `/blog/`）、主页锚点（如 `#content-blog`）或绝对外链。社交链接在新标签页打开。

### 文章字段

`src/content/config.ts` 当前定义字段如下：

| 字段 | 必填 | 规则与用途 |
| --- | --- | --- |
| `title` | 是 | 文章标题。 |
| `description` | 是 | 简介，也用作页面描述和文章摘要。 |
| `pubDate` | 是 | 发布日期，推荐 `YYYY-MM-DD`。 |
| `updatedDate` | 否 | 最近更新日期；提供后会显示在详情页。 |
| `heroImage` | 否 | 图片路径；主页博客卡片会显示它。图片通常放在 `public/`，例如 `/images/cover.webp`。 |
| `tags` | 否 | 字符串数组；用于文章卡片和归档筛选。未填写时默认为 `life`。 |
| `draft` | 否 | `true` 隐藏草稿；省略时默认为 `false`。 |

完整文章示例：

````md
---
title: 我的第一篇文章
description: 用一两句话介绍文章内容。
pubDate: 2026-12-06
updatedDate: 2026-12-07
heroImage: /images/first-post.webp
tags:
  - 随笔
  - 前端
draft: true
---

正文使用标准 Markdown。可使用标题、链接、图片、引用、列表和代码围栏。

```js
console.log("Hello, blog!");
```
````

开始发布前，将 `draft` 改为 `false` 或删除这一行。保存 Markdown 后，Astro 开发服务器会更新页面；正式网站需重新构建并部署。

### 背景、图片、视频和图标

- 欢迎页视频：替换 `public/LG5A.mp4`；引用地址在 `src/pages/index.astro` 的 `<source>`。
- 站内背景图：替换 `public/images/bg_1752236367_8931.jpeg`，或者同时更新 `src/layouts/Layout.astro` 的背景 URL。
- 页面内图片：将文件放入 `public/images/`，在 Markdown 或 Astro 中使用 `/images/文件名.webp`。
- 当前 `.gitignore` 也忽略了整个 `public/` 目录。资源放入该目录后本地可以使用；若要通过 Git 部署新资源，请先移除 `.gitignore` 中的 `public/` 规则，或对需要纳入版本管理的文件执行 `git add -f public/路径/文件名`。已被 Git 跟踪的文件不会因为忽略规则自动取消跟踪。
- 全站字体：使用 Chewy 显示拉丁字母、ZCOOL KuaiLe 显示中文。`Layout.astro` 和独立欢迎页分别载入 Google Fonts；若不希望依赖外网，可将字体文件放入 `public/`，再通过 `@font-face` 本地加载。
- Font Awesome：`Layout.astro` 从 CDN 加载图标样式。离线环境下图标可能不显示；主页品牌页有独立字体引用。

## 样式与响应式布局

- `src/styles/global.css`：Tailwind 基础导入、全局横向溢出保护、媒体元素宽度和点击高亮设置。
- `tailwind.config.js`：字体、标题字号、阴影和淡入动画等扩展；添加自定义 Tailwind 类后确认 `content` 路径能扫描到对应文件。
- 页面与组件的多数样式写在 Astro markup 的 Tailwind 类中；`Sidebar.astro` 和欢迎页还包含局部 CSS。
- 栅格以单列起步，再使用 `sm:`、`md:`、`xl:`、`2xl:` 逐步增强。新增页面应给内容容器设置 `w-full`、最大宽度和小屏内边距。
- `Layout.astro` 的 `contentWidth` 同时约束页面导航宽度。若正文容器使用 `max-w-4xl`，传 `contentWidth="wide"`，使导航边缘与正文对齐。
- `HeaderSection.astro` 的贡献图较宽，在窄屏提供内部横向滚动；新增横向内容时也应限制溢出范围。

## RSS、sitemap 与正式构建

`astro.config.mjs` 注册 React、MDX、Tailwind 和 sitemap 集成。当前页面主要使用 Astro 组件；集成保留了后续使用 React/MDX 的能力。Astro 默认使用静态构建，输出在 `dist/`。

部署时将 `PUBLIC_SITE_URL` 设置为实际站点根域名，例如：

```sh
PUBLIC_SITE_URL=https://example.com npm run build
```

Windows PowerShell：

```powershell
$env:PUBLIC_SITE_URL = "https://example.com"
npm run build
```

该变量用于 sitemap 和 RSS 的绝对地址。没有设置时，sitemap 集成会提示跳过；RSS 页面使用本地地址作为开发回退值，因此上线前应配置真实域名。部署静态站点时，把构建生成的 `dist/` 目录发布到静态托管服务即可。

## 新增页面和组件

1. 在 `src/pages/` 新建 Astro 文件决定 URL。
2. 通过 `Layout` 的 `content` slot 使用全局背景、导航和页脚。
3. 选择 `narrow` 或 `wide`，并让正文最大宽度与导航保持一致。
4. 可复用的页面区块放入 `src/components/`，由页面导入组合。
5. 需要首页入口时，再编辑 `WebsiteGrid.astro` 或 `site.config.ts` 的导航。

将页面专用内容优先放在对应 `.astro` 文件；将可复用的展示模块抽成组件；将重复的站点文本和链接放配置/数据数组；文章正文放 Markdown 内容集合。这样能减少重复页面逻辑。

## 常用命令

```sh
npm run dev       # 本地开发服务器
npm run build     # 生成静态站点到 dist/
npm run preview   # 本地预览最近一次构建
npm run astro     # 直接调用 Astro CLI
```

修改依赖后更新 `package-lock.json` 并提交。当前 `package.json` 没有单独的测试脚本；构建可以检查 Astro 页面和内容集合的编译问题。
