# Iamwle 个人网站

基于 Astro 7、TypeScript 6 和 Tailwind CSS 4 的静态站点。访问根路径 `/` 即可打开个人主页。全站共用 BG.jpg 背景。站内无需数据库，内容通过 Markdown 发布。

## 本地运行

本地和 GitHub 构建使用 `.nvmrc` 指定的 Node.js 26.15.0，搭配 npm 11。已安装 nvm 时，在仓库根目录运行以下命令。

```sh
nvm install
nvm use
npm ci
npm run dev -- --host 127.0.0.1
```

打开 [个人主页](http://127.0.0.1:4321/) 或 [博客](http://127.0.0.1:4321/blog/)。若端口已被占用，以终端显示的地址为准。前台运行时按 Ctrl+C 停止。若提示服务已在后台运行，用 `npm run dev -- status` 查看地址，用 `npm run dev -- stop` 停止。

## 常用修改

| 想修改的内容          | 入口                                                                                     |
| --------------- | -------------------------------------------------------------------------------------- |
| 作者、欢迎语和导航链接      | [site.ts](src/config/site.ts)                                                          |
| 中英文界面和分享文案       | [中文语言包](src/i18n/zh-CN.ts)、[英文语言包](src/i18n/en.ts)                               |
| 社交链接、个人资料与兴趣    | [social.ts](src/config/social.ts)、[sidebar.ts](src/config/sidebar.ts)                  |
| 首页快捷入口 | [shortcuts.ts](src/config/shortcuts.ts) |
| 首页文章数、博客分页、RSS 和阅读速度 | [blog.ts](src/config/blog.ts) |
| 收藏网站和分类         | [websites.ts](src/config/websites.ts)                                                  |
| 关于页个人介绍         | 编辑 [about.md](src/pages/about.md) 中第二个 `---` 下方的正文                                |
| 新增文章            | 复制 [草稿模板](src/content/blog/example-draft.md)，写好后设置 `draft: false`                      |
| 背景原图            | [BG.jpg](public/images/BG.jpg)，保留文件名和大小写                                               |
| 模块说明、文章字段、扩展和发布 | [项目使用与扩展指南](docs/PROJECT_GUIDE.md)                                                     |

点击页面右上角的 **中文 / EN** 即可切换界面语言。默认显示中文，浏览器会记住选择。切换时保留原网址、关于页的个人介绍和文章原文。新增或修改文案请参考[界面语言](docs/PROJECT_GUIDE.md#界面语言)。

## 项目架构

| 任务 | 目录 |
| --- | --- |
| 编辑内容与配置 | `src/content/blog/`、`src/pages/about.md`、`src/config/`、`src/i18n/` |
| 组合页面与导航 | `src/pages/` 定义网址，`src/layouts/` 提供页面骨架，`src/components/` 按布局、首页、博客、文章和通用功能分组 |
| 修改样式与交互 | `src/styles/`、`src/scripts/` |
| 调整内容读取与构建 | `src/utils/` 处理文章、图片尺寸和分享信息，`src/build/` 生成搜索索引、图片和归档脚本，`scripts/site-assets.mjs` 处理字体与许可 |
| 测试与发布 | `scripts/browser/`、`.github/workflows/build.yml`、`wrangler.jsonc` |

详见[页面与组件](docs/PROJECT_GUIDE.md#页面与组件)和[搜索索引](docs/PROJECT_GUIDE.md#搜索索引)。

博客按页生成静态 HTML，第二页地址为 `/blog/page/2/`。原来的 `/blog/?page=2` 书签仍可使用。搜索和标签筛选按需加载 `/blog/search.json`，覆盖所有已发布文章。

## 构建和部署

运行类型检查、字体与 RSS 测试、构建和站内链接检查，再启动生产预览。`check:links` 也会核对分页、搜索索引、RSS、背景版本及结构化数据。构建后可用本机 Chrome 执行 `npm run test:browser` 检查交互。运行 `npm run test:webkit` 可复查移动端排版，首次使用或升级 Playwright 后请先运行 `npx playwright-core install webkit`。

```sh
npm run check
npm run test:assets
npm run build
npm run check:links
npm run preview
```

静态托管平台使用 `npm run build` 构建，发布 `dist/`。规范链接、分享图地址、RSS 和站点地图默认使用 [www.iamwle.top](https://www.iamwle.top/)。如需更换域名，可在构建环境中设置 `PUBLIC_SITE_URL`。

GitHub 工作流默认执行检查。启用 [GitHub 测试通过后发布](docs/PROJECT_GUIDE.md#通过测试后发布到-cloudflare) 前，请先停用 Cloudflare 原有的独立自动部署，避免两条流程同时发布。贡献图同步仍为可选功能。
