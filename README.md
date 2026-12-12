# Iamwle 个人网站

基于 Astro 5、TypeScript 和 Tailwind CSS 的静态站点。欢迎页使用 SH.jpg，主页、博客、关于和 404 页面共用 BG.jpg。站内无需数据库，内容通过 Markdown 发布。

## 本地运行

推荐 Node.js 22.16.0 和 npm 10。已安装 nvm 时，在仓库根目录运行以下命令。

```sh
nvm install
nvm use
npm ci
npm run dev -- --host 127.0.0.1
```

打开 [欢迎页](http://127.0.0.1:4321/)、[个人主页](http://127.0.0.1:4321/homepage/) 或 [博客](http://127.0.0.1:4321/blog/)。开发服务器运行期间请保留终端。按 Ctrl+C 停止。如果端口已被占用，以终端显示的地址为准。

## 常用修改

| 想修改的内容 | 入口 |
| --- | --- |
| 作者、欢迎语、导航、分享文案 | [site.ts](src/config/site.ts) |
| 社交链接、个人资料与兴趣 | [social.ts](src/config/social.ts)、[sidebar.ts](src/config/sidebar.ts) |
| 收藏网站和分类 | [websites.ts](src/config/websites.ts) |
| 新增文章 | 复制 [草稿模板](src/content/blog/example-draft.md)，写好后设置 `draft: false` |
| 背景原图 | [public/images](public/images)，保留文件名和大小写 |
| 模块说明、文章字段、扩展和发布 | [项目使用与扩展指南](docs/PROJECT_GUIDE.md) |

## 构建和部署

将示例域名换成正式访问域名，执行生产构建并预览。

```sh
PUBLIC_SITE_URL=https://example.com npm run build
npm run preview
```

静态托管平台使用 `npm run build` 构建，发布 `dist/`。在平台环境变量中配置 `PUBLIC_SITE_URL`，用于生成规范链接、分享图地址、RSS 和站点地图。Cloudflare Pages 也可读取 `CF_PAGES_URL`。两者都没有时，构建使用本机地址并跳过站点地图。

GitHub 工作流区分构建检查和可选的贡献图同步。构建检查不会自动发布网站，详情见[部署与自动化](docs/PROJECT_GUIDE.md#部署与自动化)。
