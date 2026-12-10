# Iamwle 个人网站

基于 Astro 5、TypeScript 和 Tailwind CSS 的静态个人网站。包含欢迎页、个人主页、常用网站收纳、Markdown 博客、RSS 和 sitemap。项目没有运行时数据库或在线文章后台；新增内容后需要重新构建并部署。

## 快速开始

需要 Node.js `22.16.0`（见 `.nvmrc`）和 npm 10。

```sh
nvm install
nvm use
npm ci
npm run dev
```

开发服务器默认地址为 [http://localhost:4321](http://localhost:4321)。按 `Ctrl+C` 停止。要在同一局域网的手机上检查响应式页面，可运行 `npm run dev -- --host 0.0.0.0`，再用手机访问开发机的局域网 IP 和端口 `4321`。

## 页面与模块

| 地址 | 用途 |
| --- | --- |
| `/` | 带背景视频的欢迎页 |
| `/homepage/` | 个人主页、侧边栏、网站收纳和博客切换 |
| `/blog/` | 博客归档、搜索和标签筛选 |
| `/blog/<文件名>/` | 单篇文章 |
| `/about/` | 关于页面 |
| `/rss.xml` | 最近 10 篇已发布文章的 RSS |

各文件的职责、内容编辑和扩展步骤见 [项目使用与扩展指南](docs/PROJECT_GUIDE.md)。

## 写博客

在 `src/content/blog/` 新建 `.md` 文件，文件名会成为文章地址的一部分：

```md
---
title: 文章标题
description: 一句话摘要。
pubDate: 2026-12-06
tags:
  - 前端
draft: false
---

从这里开始写 Markdown 正文。
```

文章字段及草稿发布方式见 [文章字段说明](docs/PROJECT_GUIDE.md#文章字段)。

## 配置与发布

- 网站名称、描述、语言、导航、社交链接和分享文案：`site.config.ts`
- 首页常用网站列表：`src/components/WebList.astro`
- 首页侧边栏内容：`src/components/Sidebar.astro`
- 图片、视频等静态资源：`public/`
- 全站颜色和基础样式：`src/styles/global.css`、`tailwind.config.js`

正式构建时设置网站的规范域名，供 sitemap 和 RSS 生成绝对链接：

```sh
PUBLIC_SITE_URL=https://你的域名 npm run build
```

构建产物在 `dist/`。可用以下命令本地预览生产版本：

```sh
npm run build
npm run preview
```

未设置 `PUBLIC_SITE_URL` 时，Astro 会跳过 sitemap 生成；本地 RSS 会使用 `http://localhost:4321`。部署平台请在构建环境变量中配置真实域名。
