import assert from "node:assert/strict";
import { preview } from "astro";
import { webkit } from "playwright-core";
import { checkArticleLayout, checkSummaries } from "./browser/reading.mjs";

const host = "127.0.0.1";
const server = await preview({ server: { host, port: 49322 }, logLevel: "error" });
let browser;
try {
    browser = await webkit.launch();
    const page = await browser.newPage({
        baseURL: `http://${host}:${server.port}`,
        viewport: { width: 393, height: 852 },
        isMobile: true,
        hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.setDefaultTimeout(8000);

    // 旧书签、静态分页和搜索重绘都需保留可见的两行摘要。
    const records = await (await page.request.get("/blog/search.json")).json();
    await page.goto("/blog/?page=2");
    const posts = records.length;
    if (posts) {
        await page.waitForURL(url => !url.searchParams.has("page"));
        const size = Number(await page.locator("[data-blog-filter]").getAttribute("data-page-size"));
        const visible = page.locator("[data-blog-card]:visible");
        assert.equal(new URL(page.url()).pathname, posts > size ? "/blog/page/2/" : "/blog/");
        assert.equal(await visible.count(), posts > size ? Math.min(size, posts - size) : posts);
        for (const width of [393, 320, 535, 768, 1366]) {
            await page.setViewportSize({ width, height: 852 });
            await page.evaluate(() => document.fonts.ready);
            assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
            await checkSummaries(page);
        }
        await page.locator("#blog-search").fill(records[0].title);
        await visible.first().locator("mark").first().waitFor();
        assert.equal(await visible.first().locator("h2 a").getAttribute("href"), records[0].url);
        await checkSummaries(page);
        await page.locator("#clear-blog-filters").click();
        assert.equal(await visible.first().locator("h2 a").getAttribute("href"), records[posts > size ? size : 0].url);
        await checkSummaries(page);
        await visible.first().locator("h2 a").click();
        await page.locator("#post-body").waitFor();
        await checkArticleLayout(page);
    }
    assert.deepEqual(errors, []);
    console.log("WebKit 分页摘要、页面宽度和返回顶部按钮检查通过");
} finally {
    await browser?.close();
    await server.stop();
}
