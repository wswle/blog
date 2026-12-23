# 项目使用与扩展指南

站点采用 Astro 静态构建。文章、导航、字体和背景在构建时准备，访问者的浏览器负责搜索、切换标签、分享、阅读进度等交互。页面可以直接部署到支持静态文件的服务。

## 运行环境

- `.nvmrc` 指定 Node.js 22.16.0。`package.json` 声明 npm 10.9 及以上的 10.x 版本。用 `node -v`、`npm -v` 和 `which node` 确认当前终端使用的版本和位置。
- 第一次运行或锁文件变化后执行 `npm ci`。构建时需要开发依赖，请保留 `devDependencies`。
- `npm run dev -- --host 127.0.0.1` 在本机开发，默认端口为 4321。出现连接被拒绝时，先查看终端进程是否仍在运行，端口是否变化。
- 在可信局域网中调试手机时，可运行 `npm run dev -- --host 0.0.0.0`，从手机访问电脑的局域网地址和对应端口。手机上的 `127.0.0.1` 指向手机自己。
- `npm run build` 输出 `dist/`。`npm run preview` 提供最近一次构建的本地预览，改完源文件需要重新构建才能更新预览。

## 页面与组件

| 页面或文件 | 作用和扩展方式 |
| --- | --- |
| `src/pages/index.astro` | 根路径 `/` 直接显示主页。用 `intro`、`sidebar`、`content` 三个插槽组合主页。桌面侧栏在正文范围内固定，个人资料卡与贡献图底边对齐，接近页脚时自动让位。高度不足时优先显示完整侧栏，窄屏使用折叠按钮。 |
| `src/pages/homepage.astro` | 兼容旧书签。Cloudflare 通过 `public/_redirects` 将 `/homepage` 和 `/homepage/` 永久重定向到 `/`。本地预览用页面脚本保留查询参数和锚点，禁用脚本时自动返回主页。 |
| `src/layouts/Layout.astro` | 共用导航、正文、背景、回到顶部和页脚。默认窄版，博客列表和文章页共用 `contentWidth="wide"`，外层最宽 83rem。扣除两侧留白后，内容卡片最宽 80rem，与导航对齐。短页面页脚贴底，长页面跟在正文之后。窄屏在解析侧栏前就绑定折叠按钮，禁用脚本时侧栏保持展开。 |
| `src/layouts/WebBlogSwitcher.astro` | 在常用网站和博客卡片之间切换，支持左右方向键、Home、End、空格，以及 `#content-web` 和 `#content-blog` 直达链接。「跳到正文」会保留当前标签。脚本不可用时两组内容同时显示。 |
| `src/pages/blog/index.astro` | 博客归档。调整 `pageSize` 可修改每页篇数，默认 6 篇。屏幕宽度小于 640px 时，点「全部标签」展开筛选，选中标签或按 Esc 即可收起。按钮会显示当前标签，文章卡片里的同名标签也会高亮。点击卡片标签会保留搜索词、原地筛选并回到第一页，浏览器后退可恢复之前的筛选和页码。标签链接支持在新标签页打开。禁用脚本时隐藏筛选区并展示全部文章。 |
| `src/scripts/blog-archive.js` | 生产构建时由 esbuild 压缩并内联到归档页，首次显示时恢复 `/blog/?page=2` 或 `/blog/?tag=前端&q=Astro` 等书签。自动移除空搜索参数、纠正超出范围的页码，保留其他参数和锚点。只搜索标题和标签，中英文均支持部分匹配，英文忽略大小写。先筛选再分页，高亮当前页的匹配文字，跨语言命中时同时显示译名。清空搜索框会保留已选标签。有搜索词或选中标签时才显示「清除筛选」，点击可同时重置两者。 |
| `src/pages/blog/[...slug].astro` | 文章目录、阅读时间、进度、主题、代码复制、分享和相邻文章。玻璃和深色主题的选择保存在 `iamwle:article-theme`。文章头部为按钮和分享提示预留位置。系统分享不可用时尝试复制链接，复制失败时提示手动操作。禁用脚本时隐藏主题与分享按钮。 |
| [`src/pages/about.md`](../src/pages/about.md) | 编辑关于页的个人介绍，访问地址为 `/about/`。 |
| `src/layouts/About.astro` | 控制关于页的卡片样式、标题和导航按钮。 |
| `src/pages/404.astro` | 生成 `/404.html`，提供返回首页和博客的入口，禁止索引。托管平台需将不存在的路径交给此页并返回 404 状态。 |
| `src/pages/rss.xml.ts` | 从已发布列表取最新 10 篇，带发布日期、摘要和分类。 |

`src/components/` 中的组件可以分别修改。

| 组件 | 职责 |
| --- | --- |
| `PageHead.astro` | 共用标题、描述、站点图标、规范链接和 RSS 发现链接，并调用 `ShareMeta.astro` 输出分享预览。 |
| `ShareMeta.astro` | 把分享标题、摘要、封面地址和图片说明写入静态 HTML，供读取 Open Graph 和 Twitter Card 的应用使用。旧地址 `/homepage/` 也使用首页的预览。 |
| `LanguageSwitch.astro`、`Label.astro` | 右上角的语言切换按钮和双语文案。页面通过 `src/i18n/client.ts` 更新文字和属性。 |
| `Background.astro` | 按设备比例选择手机、平板或横屏背景，再按显示尺寸选择 WebP 宽度。保留原始 JPG 作为回退。 |
| `HeaderSection.astro` | 主页标题、欢迎语、社交图标和独立缓存的贡献图。禁用脚本时直接显示可手动复制的微信号。 |
| `Sidebar.astro` | 个人信息、兴趣和最近文章，时间线从文章集合自动生成。 |
| `WebsiteGrid.astro` | WEBSITE 快捷入口。修改文件顶部 `links` 数组可增加或调整卡片。 |
| `WebList.astro` | 网站名称单行显示，超长时用省略号。卡片始终显示分类标签，选中分类时标签高亮，切回“全部”时恢复灰色。搜索会高亮匹配文字，跨语言搜索会补充匹配原文。点 × 或按 Esc 清空关键词并保留分类。无结果时可清除全部筛选。分类保存在 `localStorage` 的 `iamwle:website-category` 中。禁用脚本时隐藏搜索框和筛选按钮，保留全部网站链接。 |
| `BlogList.astro` | 主页展示最近 6 篇文章，标题显示已发布总数。可调整 `slice(0, 6)` 的上限。 |
| `PostTags.astro` | 复用可点击的标签，跳转到博客筛选结果。 |
| `Icon.astro` | 将导入的 Font Awesome 图标渲染为 SVG，随 HTML 输出。 |
| `BackToTop.astro`、`FooterSection.astro` | 窄屏下，返回顶部按钮位于正文末尾与页脚之间。博客、文章等页面从 768px 起允许按钮随屏幕滚动，首页从 1280px 起启用。文章页右侧空间充足时，按钮靠屏幕右侧。外侧放不下时，按钮贴齐文章卡片右边框，避开正文。按钮始终在页脚上方留出间距。页脚共用导航、署名和构建年份。 |

## 编辑关于页

打开 [about.md](../src/pages/about.md)，保留开头三行布局配置，从第二个 `---` 下方开始写。页面已自带“关于”标题，正文可用 `##` 添加小标题。署名直接写在正文里，更名时也要在这里修改。保存后在本地开发服务器的 `/about/` 查看效果。个人介绍不会出现在博客列表或 RSS 中。

```md
你好，我是 **Iamwle**。

## 最近在做什么

- 整理常用网站
- 写下学习笔记

[看看我的博客](/blog/)
```

## 界面语言

点击页面右上角的 **中文 / EN** 切换界面语言。网站默认显示中文，浏览器用 `localStorage` 的 `iamwle:language` 保存选择。禁用存储时，本页仍可切换。切换时保留网址、搜索条件和当前标签页。关于页的个人介绍、文章标题、摘要、正文和 RSS 都保留原文。

1. 在 [zh-CN.ts](../src/i18n/zh-CN.ts) 和 [en.ts](../src/i18n/en.ts) 中维护同名的键。例如 `nav.home` 分别对应“首页”和“Home”。两边都要保留 `{author}`、`{count}` 等原有占位符。
2. 在 Astro 组件中导入 `Label.astro`，用 `<Label id="nav.home" />` 输出文本。带参数时可写成 `<Label id="home.about" values={{ author: siteConfig.author }} />`。
3. 从 `src/i18n/index.ts` 导入 `translatedAttribute` 可以翻译属性，例如 `<input {...translatedAttribute("placeholder", "web.placeholder")} />`。客户端动态提示用 `t()` 取当前语言，并监听 `iamwle:languagechange` 更新已显示的内容。
4. 发布新中文标签时，在两份语言包中添加同名的 `tag.*` 条目。中文值须与文章中的标签相同，搜索可匹配两种语言。合并标签时，在 `src/scripts/blog-archive.js` 的 `mergedTags` 中记录旧名称和对应的新标签，旧筛选链接会自动切换到新标签。

生产构建会运行 `src/i18n/validate.ts`，检查两份语言包的键、空值和占位符，并核对收藏网站、兴趣标签和已发布文章的中文标签。出现错误时按提示在两份语言包补齐即可。草稿不参与检查。

## 配置入口

`src/config/site.ts` 保存作者、欢迎语和导航链接。语言包中的 `site.title` 和 `site.description` 控制站点标题和介绍，`share.*` 控制首页、博客列表与关于页的分享文案。导航文字可用 `nav.*` 键。

`src/config/social.ts` 管理首页的联系方式。图标按 `socialLinks` 数组的顺序显示。修改 `email` 即可更新邮箱提示和收件人。新增链接时，在文件顶部导入图标，并在数组中添加包含 `name`、`href` 和 `icon` 的条目。

- 微信图标点击后复制 `wechatId`。浏览器不允许写入剪贴板时，会显示并选中微信号，方便手动复制。
- Telegram 图标直接打开对话链接。配置 `telegramUser` 时填写用户名，省略开头的 `@`。

`src/config/sidebar.ts` 管理 `location`、`role`、`interests` 和 `recentPosts`。将最近文章数量设为 0 可以隐藏时间线。

屏幕宽度小于 640px 时，分类按钮按三列等宽排列。更宽的屏幕默认每行最多五个按钮，各行填满可用宽度。分类区本身达到 45rem（中文）或 62rem（英文）后，当前九个按钮可以排成一行。侧栏展开占用的宽度会自动扣除。

手机上的英文分类名太长时，可在 `src/i18n/en.ts` 的 `compactFilters` 中给同一个分类键设置简称。省略这项配置时显示全称。网站卡片和宽屏分类按钮始终使用全称。中英文界面都能用全称或简称搜索，例如输入 `Media` 或 `Entertainment` 都能找到影音娱乐分类下的网站。

网站名和博客标题共用 `src/scripts/highlight.js`。搜索时，单行文字优先显示第一次命中的关键词，空间不足时省略前后文。清空搜索后恢复原来的显示方式。

在 `src/config/websites.ts` 的 `sites` 数组中新增一项即可自动创建相应分类。下面的例子需要在两份语言包中添加 `category.dev`（开发 / Development）和 `bookmark.typescript`（阅读 TypeScript 手册与示例。 / Read the TypeScript handbook and examples.）。不需要翻译的品牌名可以直接填写。

```ts
{
    name: "TypeScript",
    url: "https://www.typescriptlang.org/",
    category: "category.dev",
    description: "bookmark.typescript",
    mark: "TS",
    tone: "from-blue-500 to-blue-800",
},
```

`mark` 使用简短的卡片缩写。`tone` 写出完整 Tailwind 类名，避免构建时遗漏。分类顺序由各分类首次出现的顺序决定，保留“全部”给系统筛选按钮。

## 写作与发布

复制 `src/content/blog/example-draft.md` 到同一目录，按内容取名，例如 `my-first-post.md`。它的默认访问地址为 `/blog/my-first-post/`。建议用小写英文和连字符，已发布的文件改名会改变链接。

```md
---
title: 第一篇笔记
description: 记录这次调整页面布局的过程。
pubDate: 2026-12-12
tags: [前端]
draft: true
---

## 起因

在这里写正文。

### 手机上的布局

在这里写小节。
```

### 文章字段

字段由 `src/content/config.ts` 校验。

| 字段 | 是否必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 文章标题，默认也用作分享标题 |
| `description` | 是 | 文章摘要和页面描述，默认也用作分享摘要，不参与站内文章搜索 |
| `shareTitle` | 否 | 单独设置分享标题，自动生成的封面也使用它 |
| `shareDescription` | 否 | 单独设置分享摘要，建议用一两句话交代文章中最有意思的细节 |
| `pubDate` | 是 | 发布日期，用于排序，建议使用 YYYY-MM-DD |
| `updatedDate` | 否 | 文章最后更新日期 |
| `tags` | 否 | 只填写能帮助读者查找同类文章的主题。可省略或填 `[]`，此时不显示标签栏。构建时会去掉首尾空格、空字符串和重复项。 |
| `heroImage` | 否 | 主页卡片封面和分享图。使用 `/images/cover.webp` 形式的根路径或完整 HTTPS 地址 |
| `draft` | 否 | 默认为 false，设为 true 可从列表、详情、分享图、RSS 和站点地图排除文章 |

博客列表的卡片在各屏幕宽度下保持等高，标题显示一行，摘要最多显示两行，超出部分显示省略号。搜索时优先展示标题中第一次匹配的文字，空间不足时从两侧省略上下文，清空搜索框后恢复正常显示。摘要第一行使用完整宽度，第二行右侧多留一到两个汉字的空间。没有标签的文章也会保留标签行的空间。文章详情页仍显示完整标题和摘要。

写完后将 `draft` 改成 `false`，重新构建和发布。未来日期仅用于排序，不能代替草稿开关。二级、三级标题会生成目录。带围栏的代码块会显示复制按钮。

`src/utils/blog.ts` 统一筛选、排序、日期显示、标签链接和阅读时长估算。日期按上海时区显示。相邻导航中“上一篇”指更早发布的文章。

### 分享链接预览

在文章开头的两个 `---` 之间按需添加以下字段。它们只影响链接预览和系统分享，站内列表、文章正文与 RSS 继续使用原来的标题和摘要。

```yaml
shareTitle: 个人网站加载慢，先改哪里？
shareDescription: 手机上的小卡片需要下载几千像素的原图吗？从图片、视频和字体入手，给首屏减减负。
```

`src/utils/share.ts` 统一选择文案和封面。未指定 `heroImage` 时，`src/pages/og/[...slug].jpg.ts` 复用 BG.jpg 的取景和渐变底图，用项目字体绘制标题、首个标签和日期，生成 1200 × 630 的 JPG。标题优先在标点处断行，最多显示三行。如需指定特殊字体或插画，填写 `heroImage` 即可替换整张图。

执行 `npm run build` 后，文章封面保存在 `dist/og/posts/`。首页、博客列表与关于页分别使用 `dist/og/default.jpg`、`dist/og/pages/blog.jpg` 和 `dist/og/pages/about.jpg`。即使新文章名为 `default.md` 也不会覆盖首页封面。`public/_redirects` 保留旧版文章封面的跳转规则，新增文章无需添加规则。

使用文章页的分享按钮时，系统分享和自动复制都使用页面的规范网址（`canonical`），去掉来源参数和章节定位，保留当前阅读位置。外部应用读取静态页面时默认拿到中文文案，可能会自行裁图、隐藏摘要或暂时保留旧预览。

## 图片、视频、字体与样式

- 替换 `public/images/BG.jpg` 可更换主页、博客、关于和 404 的背景。文件名区分大小写，保留原始 JPG 的公开链接。
- `src/utils/backgrounds.ts` 定义尺寸组合，`src/pages/media/[variant].webp.ts` 使用 Sharp 在构建时输出 `dist/media/`。竖屏图片居中裁剪。更换原图时可按主体位置调整取景和最大宽度。缓存期间旧图可能暂时可见。
- 正文图片可以写成 `![图片说明](/images/example.webp)`。视频可在 Markdown 中使用 `<video controls playsinline preload="none" src="https://example.com/clip.mp4"></video>`，发布前替换示例链接。媒体较大时可直接使用有访问权限的外部存储链接。
- `.gitignore` 仅放行 `public/images/`、`public/_headers`、`public/_redirects` 和 `public/favicon.svg`。若新增 `public/video/` 并需要随 Git 发布，记得添加 `!/public/video/`。
- `src/styles/global.css` 定义全局字体、焦点和小屏输入框样式。`tailwind.config.js` 定义字号、阴影、动画和排版。`font-sans` 用于手写风格界面，`font-body` 使用系统字体显示长正文。
- `scripts/site-assets.mjs` 开发时提供完整中文字体，生产构建从组件、配置和文章元数据提取所需字符，生成 `src/assets/ui.woff2`。该文件无需提交。额外的动态文案来源可加入脚本的文件筛选规则。构建结束时会复制字体和图标许可到 `dist/licenses/` 并排除输出中的 `.DS_Store`。
- `astro.config.mjs` 注册 MDX、Tailwind、资源处理和站点地图。`postcss.config.js` 管理 CSS 处理，`tsconfig.json` 使用 Astro 的严格类型配置。

## 添加页面

新建 `src/pages/contact.astro` 可以增加 `/contact/`。使用下列模板后，在 `src/config/site.ts` 的 `navLinks` 中添加链接即可同步更新顶部和页脚导航。

```astro
---
import Layout from "../layouts/Layout.astro";
---
<Layout title="联系我" description="联系方式">
    <section slot="content" class="rounded-2xl bg-zinc-950/80 p-6">
        <h1 class="text-3xl">联系我</h1>
        <p class="mt-4 font-body">在这里添加联系方式。</p>
    </section>
</Layout>
```

## 部署与自动化

1. 将仓库连接到静态托管平台，选用 Node.js 22.16.0、npm 10，使用 `npm ci` 安装、`npm run build` 构建，输出目录为 `dist`。现有根路径链接适用于域名根目录，子目录部署需要统一增加路径前缀。
2. `astro.config.mjs` 默认使用 [www.iamwle.top](https://www.iamwle.top/) 生成规范链接。若要更换正式域名，在平台构建环境中设置 `PUBLIC_SITE_URL`，填写包含协议且不带路径的域名。预览分支也会使用正式链接。
3. 发布前运行 `npm run build`，检查 `dist/rss.xml`、`dist/sitemap-index.xml` 和文章分享图地址。`public/_headers` 提供 Cloudflare Pages 缓存规则，带哈希的 `/_astro/` 资源长缓存，普通媒体和 RSS 使用较短缓存。
4. `.github/workflows/build.yml` 在推送 main、创建或更新拉取请求及手动触发时运行以下检查。可设置仓库变量 `PUBLIC_SITE_URL` 覆盖项目默认域名。此工作流不会发布。

| 本地命令 | 检查内容 |
| --- | --- |
| `npm run check` | Astro 组件和 TypeScript 类型 |
| `npm run build` | 翻译完整性与生产构建 |
| `npm run check:links` | 检查站内链接、锚点和资源文件，核对规范网址、Open Graph 与 Twitter 预览字段，以及自动生成封面的路径、格式和尺寸。不会访问外部网址。 |
| `npm run test:browser` | 使用本机 Chrome 和临时预览服务，对比外部脚本加载前后的侧栏位置、分页内容和文章标题位置，测试导航高亮、键盘操作、英文排版、长标题搜索高亮、越界页码纠正、主题记忆、分享提示和无脚本访问。测试仅在浏览器响应里复制文章卡片，项目文件不会出现测试文章。 |

### Cloudflare Workers 静态发布

当前站点使用 Cloudflare Workers Builds，项目名为 `blog`。生产分支为 `main`，项目根目录为仓库根目录。构建命令使用 `npm run build`，部署命令使用 `npx wrangler deploy`。

根目录的 `wrangler.jsonc` 指向已生成的 `dist/`，并指定缺失页面使用 `404.html`。请保留这个文件。图片缩放和封面绘制依赖 Node.js，只在静态构建阶段执行。如果部署日志出现 `astro add cloudflare` 或重复执行构建，先检查线上提交是否包含此配置，以及平台工作目录是否正确。

### 贡献图同步

主页默认展示 `src/assets/contributions.svg` 中保留的装饰动画。访客无需连接 GitHub。系统选择减少动态效果时，贡献图改为静态显示。

可选的 `.github/workflows/contributions.yml` 在手动触发时按仓库所有者的 GitHub 用户名生成贡献图。上传工作流后，从 GitHub 的 Actions 选择 **Sync GitHub contributions**，选定分支并运行。生成任务只有读取权限，更新任务需要仓库允许写入该分支。文件发生变化时，机器人只提交贡献图，随后由现有托管流程重新构建网站。

如需每天同步，在仓库的 Settings → Secrets and variables → Actions → Variables 添加 `SYNC_CONTRIBUTIONS`，值为 `true`。计划时间为北京时间每天 04:17。删除变量即可停用定时更新。默认不启用定时同步。
