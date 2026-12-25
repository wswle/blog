import assert from "node:assert/strict";
import { preview } from "astro";
import { chromium } from "playwright-core";
import { checkHome } from "./browser/home.mjs";
import { checkBookmarks } from "./browser/bookmarks.mjs";
import { checkArchive } from "./browser/archive.mjs";
import { checkArticle } from "./browser/article.mjs";
import { checkSearch } from "./browser/search.mjs";
import { checkFallback } from "./browser/fallback.mjs";

// 只访问本地构建，使用独立浏览器上下文，不读取用户的浏览记录。
const host = "127.0.0.1";
const server = await preview({ server: { host, port: 49321 }, logLevel: "error" });
const baseURL = `http://${host}:${server.port}`;
let browser;
try {
    browser = await chromium.launch({ channel: "chrome" });
    const page = await browser.newPage({ baseURL, viewport: { width: 1366, height: 768 } });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));

    await checkHome(page);
    const siteTotal = await checkBookmarks(page);
    const { articles, pageSize } = await checkArchive(page, baseURL);
    if (articles.length) {
        await checkArticle(page, articles[0]);
        await checkSearch(page, pageSize);
    }
    await checkFallback(browser, baseURL, siteTotal, articles.length);
    assert.deepEqual(errors, []);
    console.log("首屏稳定性、导航、侧栏、双语排版、搜索高亮、标签筛选、分页、分享提示、书签和无脚本访问检查通过");
} finally {
    await browser?.close();
    await server.stop();
}
