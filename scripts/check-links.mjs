import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { parse } from "parse5";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { checkPublication } from "./check-publication.mjs";

const origin = new URL(process.env.PUBLIC_SITE_URL || "https://www.iamwle.top").origin;
const files = new Set(readdirSync("dist", { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => "/" + relative("dist", join(entry.parentPath, entry.name)).replaceAll("\\", "/")));
const pages = new Map();
const publication = new Map();
const backgroundVersion = createHash("sha256").update(readFileSync("dist/images/BG.jpg")).digest("hex").slice(0, 12);
const links = [];
const errors = new Set();

function scan(node, file, ids, meta) {
    const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
    if (attrs.id) ids.add(attrs.id);
    if (attrs.id === "blog-articles") meta.archive = true;
    if ("data-search-field" in attrs && node.tagName === "a") meta.cards.push(attrs.href);
    if (node.tagName === "h1") meta.heading ??= node.childNodes.map(child => child.value ?? "").join("");
    if ("data-post-tag" in attrs && ids.has("post-article") && !ids.has("post-body")) meta.tags.push(attrs["data-post-tag"]);
    const urls = [attrs.href, attrs.src, attrs.poster];
    if (attrs.srcset && !attrs.srcset.startsWith("data:")) {
        for (const entry of attrs.srcset.split(",")) urls.push(entry.trim().split(/\s+/)[0]);
    }
    if (node.parentNode?.tagName === "head") {
        if (node.tagName === "script" && attrs.type === "application/ld+json") {
            meta.structured = JSON.parse(node.childNodes[0].value);
        }
        if (node.tagName === "link" && attrs.rel === "canonical") meta.canonical = attrs.href;
        if (node.tagName === "meta" && (attrs.property || attrs.name)) {
            meta[attrs.property || attrs.name] = attrs.content;
        }
    }
    for (const url of urls) {
        if (!url) continue;
        if (node.parentNode?.attrs?.some(attr => attr.name === "id" && attr.value === "page-background") &&
            new URL(url, origin).searchParams.get("v") !== backgroundVersion) {
            errors.add(file + " 背景版本与原图不一致 " + url);
        }
        links.push({ file, url });
    }
    for (const child of node.childNodes ?? []) scan(child, file, ids, meta);
}

async function checkShare(file, meta) {
    const route = file === "/homepage/index.html" ? "/" : file.replace(/\/index\.html$/, "/");
    const expected = new URL(route, origin).href;
    const isArticle = route.startsWith("/blog/") && !meta.archive;
    if (meta.canonical !== expected) errors.add(file + " 缺少或错误的 canonical，应为 " + expected);
    if (meta["og:url"] !== expected) errors.add(file + " 分享网址缺失或错误");
    if (meta["og:type"] !== (isArticle ? "article" : "website")) errors.add(file + " 缺少或错误的 og:type");
    for (const key of ["og:site_name", "og:locale"]) {
        if (!meta[key]?.trim()) errors.add(file + " 缺少 " + key);
    }
    if (meta["twitter:card"] !== "summary_large_image") errors.add(file + " 缺少大图分享卡片声明");
    for (const key of ["title", "description", "image", "image:alt"]) {
        if (!meta["og:" + key]?.trim() || meta["og:" + key] !== meta["twitter:" + key]) {
            errors.add(file + " 分享信息缺失或不一致 " + key);
        }
    }
    const url = meta["og:image"];
    if (!/^https?:\/\//.test(url) || !URL.canParse(url)) {
        errors.add(file + " 分享图缺少完整地址");
        return;
    }
    const image = new URL(url);
    if (image.origin !== origin) return;
    const path = decodeURIComponent(image.pathname);
    if (!files.has(path)) {
        errors.add(file + " 找不到分享图 " + path);
        return;
    }
    // 自定义图片允许复用，只有自动绘制的封面需要按文章路径分开并声明尺寸。
    if (!path.startsWith("/og/")) return;
    if (isArticle && path !== route.replace(/^\/blog\//, "/og/posts/").replace(/\/$/, ".jpg")) {
        errors.add(file + " 文章封面路径与文章不匹配 " + path);
    }
    const { width, height, format } = await sharp("dist" + path).metadata();
    if (format !== "jpeg" || meta["og:image:type"] !== "image/jpeg"
        || meta["og:image:width"] !== String(width) || meta["og:image:height"] !== String(height)) {
        errors.add(file + " 分享图的格式或尺寸声明错误 " + path);
    }
}

for (const file of files) {
    if (!file.endsWith(".html")) continue;
    const ids = new Set();
    const meta = { cards: [], tags: [] };
    scan(parse(readFileSync("dist" + file, "utf8")), file, ids, meta);
    // 404 页面按设计没有规范地址，旧首页仍需使用根路径的完整分享信息。
    if (file !== "/404.html") {
        try {
            await checkShare(file, meta);
            if (file !== "/homepage/index.html") publication.set(meta.canonical, meta);
        } catch (error) {
            errors.add(`${file} 无法读取分享图 ${meta["og:image"]}（${error.message}）`);
        }
    }
    pages.set(file, ids);
}

for (const { file, url } of links) {
    try {
        const target = new URL(url, origin + file);
        if (target.origin !== origin) continue;
        const path = decodeURIComponent(target.pathname);
        const index = path.replace(/\/?$/, "/index.html");
        const destination = pages.has(index) ? index : path;
        const ids = pages.get(destination);
        if (files.has(destination) && (!target.hash || !ids || ids.has(decodeURIComponent(target.hash.slice(1))))) continue;
    } catch {
        // 无效网址或转义符也需报告所在页面。
    }
    errors.add(file + " → " + url);
}
if (!pages.size) throw new Error("没有构建产物，请先执行 npm run build");
if (errors.size) throw new Error([...errors].join("\n"));
const records = JSON.parse(readFileSync("dist/blog/search.json", "utf8"));
const items = checkPublication(origin, publication, records, readFileSync("dist/rss.xml", "utf8"));
console.log(`已检查 ${pages.size} 个页面的链接、资源版本、分享与结构化数据，核对 ${records.length} 篇文章的分页和索引、${items} 条 RSS`);
