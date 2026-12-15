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

| 想修改的内容          | 入口                                                                                     |
| --------------- | -------------------------------------------------------------------------------------- |
| 作者、欢迎语和导航链接      | [site.ts](src/config/site.ts)                                                          |
| 中英文界面和分享文案       | [中文语言包](src/i18n/zh-CN.ts)、[英文语言包](src/i18n/en.ts)                               |
| 社交链接、个人资料与兴趣    | [social.ts](src/config/social.ts)、[sidebar.ts](src/config/sidebar.ts)                  |
| 收藏网站和分类         | [websites.ts](src/config/websites.ts)                                                  |
| 关于页个人介绍         | 编辑 [about.md](src/pages/about.md) 中第二个 `---` 下方的正文                                |
| 新增文章            | 复制 [草稿模板](src/content/blog/example-draft.md)，写好后设置 `draft: false`                      |
| 背景原图            | [public/images](public/images)，保留文件名和大小写                                               |
| 模块说明、文章字段、扩展和发布 | [项目使用与扩展指南](docs/PROJECT_GUIDE.md)                                                     |

进入首页后，点击右上角的 **中文 / EN** 即可切换界面语言。默认显示中文，浏览器会记住选择。切换时保留原网址、关于页的个人介绍和文章原文。新增或修改文案请参考[界面语言](docs/PROJECT_GUIDE.md#界面语言)。

## 构建和部署

运行类型检查、构建和站内链接检查，再启动生产预览。安装了 Chrome 时还可以在构建后运行 `npm run test:browser` 检查交互。

```sh
npm run check
npm run build
npm run check:links
npm run preview
```

静态托管平台使用 `npm run build` 构建，发布 `dist/`。规范链接、分享图地址、RSS 和站点地图默认使用 [www.iamwle.top](https://www.iamwle.top/)。如需更换域名，可在构建环境中设置 `PUBLIC_SITE_URL`。

GitHub 工作流区分构建检查和可选的贡献图同步。构建检查不会自动发布网站，详情见[部署与自动化](docs/PROJECT_GUIDE.md#部署与自动化)。
