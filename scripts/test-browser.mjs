import assert from "node:assert/strict";
import { preview } from "astro";
import { chromium } from "playwright-core";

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
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const loc = selector => page.locator(selector);
    assert.equal(new URL(page.url()).pathname, "/");
    assert(await loc("#contribution-chart").isVisible());
    assert.equal(await loc("header nav a[aria-current=page]").getAttribute("href"), "/");
    assert.equal(await loc("footer nav a").first().getAttribute("href"), "/");
    const changeLanguage = async lang => {
        await loc(`[data-locale="${lang}"]`).click();
        assert.equal(await loc("html").getAttribute("lang"), lang);
    };
    assert.equal(await loc("header nav a:visible").count(), await loc("footer nav a").count());
    for (const lang of ["en", "zh-CN"]) {
        await changeLanguage(lang);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        const sidebar = await loc("#sidebar").boundingBox();
        const footer = await loc("footer").boundingBox();
        assert(sidebar.y + sidebar.height <= footer.y, "侧栏与页脚重叠");
        await page.evaluate(() => window.scrollTo(0, 0));
    }

    await page.setViewportSize({ width: 320, height: 680 });
    await loc("#sidebar-toggle").click();
    await changeLanguage("en");
    assert(await loc("#sidebar-content").isVisible());
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const search = loc("#site-search");
    const domain = new URL(await loc("[data-site-card]").first().getAttribute("href")).hostname;
    await search.fill(domain);
    assert(await loc("[data-site-card]:visible mark:visible").count() > 0);
    await changeLanguage("zh-CN");
    assert.equal(await search.inputValue(), domain);
    await loc("#clear-site-query").click();
    assert.equal(await search.inputValue(), "");
    await search.fill(domain);
    await search.press("Escape");
    assert.equal(await loc("#site-list mark").count(), 0);
    await loc("#tab-web").press("ArrowRight");
    assert(await loc("#content-blog").isVisible());
    assert(await loc("#content-blog article").count() <= 6);
    await changeLanguage("en");
    // 暂停外部脚本，检查首屏语言和备用入口能否独立工作。
    await page.route("**/*.js", route => route.abort());
    await page.goto("/#content-blog");
    assert.equal(await loc("header nav a").first().innerText(), "Home");
    assert(await loc("#content-blog").isVisible());
    await page.unroute("**/*.js");
    await page.goto("/homepage/?from=bookmark#content-blog", { waitUntil: "commit" });
    await page.waitForURL("/?from=bookmark#content-blog");
    assert(await loc("#content-blog").isVisible());
    assert(await loc("#content-web").isHidden());
    await page.goto("/about/");
    assert.equal(await loc("html").getAttribute("lang"), "en");
    assert.equal(await page.title(), "About | " + await loc("meta[name=author]").getAttribute("content"));
    const intro = await loc(".prose").innerText();
    await changeLanguage("zh-CN");
    assert.equal(await loc(".prose").innerText(), intro);
    assert.match(await page.title(), /^关于/);

    // 在测试响应中复制卡片，少量文章时也能验证分页，不写入博客或构建目录。
    await page.route("**/blog/?*", async route => {
        const response = await route.fetch();
        const html = await response.text();
        const body = html.replace(/<article data-blog-card[\s\S]*?<\/article>/, card => card.repeat(7));
        await route.fulfill({ response, body });
    });
    await page.goto("/blog/?page=1");
    if (await loc("[data-blog-card]").count()) {
        assert.equal(await loc("[data-blog-card]:visible").count(), 6);
        const keyword = (await loc("[data-blog-card] h2").first().innerText()).slice(0, 4);
        await loc("#blog-search").fill(keyword);
        await loc("#blog-next").click();
        assert.equal(new URL(page.url()).searchParams.get("page"), "2");
        assert.equal(new URL(page.url()).searchParams.get("q"), keyword.trim());
        await changeLanguage("en");
        assert.equal(await loc("#blog-search").inputValue(), keyword);
        assert.match(await loc("#blog-page-number").innerText(), /Page 2 /);
        await page.goBack();
        assert(await loc("#blog-prev").isDisabled());
        await loc("#blog-search").fill("no-matches-0716-audit");
        assert(await loc("#blog-no-results").isVisible());
        assert(await loc("#blog-pages").isHidden());
        await loc("#clear-blog-filters").click();
        assert(await loc("#blog-pages").isVisible());
    }

    const fallback = await browser.newPage({ baseURL, javaScriptEnabled: false });
    await fallback.goto("/");
    await fallback.locator("#tab-blog").click();
    assert(await fallback.locator("#content-blog").isVisible());
    await fallback.locator("#content-blog a[href='/blog/']").click();
    assert.equal(new URL(fallback.url()).pathname, "/blog/");
    const post = fallback.locator("[data-blog-card] h2 a").first();
    if (await post.count()) {
        const list = await fallback.locator("section[aria-labelledby=blog-title]").boundingBox();
        await post.click();
        const article = await fallback.locator("article").boundingBox();
        assert.equal(article.width, list.width);
        assert.equal(article.x, list.x);
        await fallback.setViewportSize({ width: 320, height: 680 });
        assert(await fallback.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    assert.deepEqual(errors, []);
    console.log("导航、侧栏、语言、搜索、分页及无脚本访问检查通过");
} finally {
    await browser?.close();
    await server.stop();
}
