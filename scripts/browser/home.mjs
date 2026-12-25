import assert from "node:assert/strict";
import { checkFirstPaint, checkNav, changeLanguage, shareMeta } from "./helpers.mjs";
import { blogConfig } from "../../src/config/blog.ts";

export async function checkHome(page) {
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await checkNav(page, "/");
    assert.equal(new URL(page.url()).pathname, "/");
    assert(await page.locator("#contribution-chart").isVisible());
    assert.equal(await page.locator("header nav a[aria-current=page]").getAttribute("href"), "/");
    assert.equal(await page.locator("footer nav a").first().getAttribute("href"), "/");
    const homeTitle = await shareMeta(page, "title");
    assert.equal(await page.locator("header nav a:visible").count(), await page.locator("footer nav a").count());
    for (const lang of ["en", "zh-CN"]) {
        await changeLanguage(page, lang);
        assert.equal((await shareMeta(page, "title")) === homeTitle, lang === "zh-CN");
        assert.equal(await shareMeta(page, "description"), await page.locator('meta[name="twitter:description"]').getAttribute("content"));
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        const sidebar = await page.locator("#sidebar").boundingBox();
        const footer = await page.locator("footer").boundingBox();
        assert(sidebar.y + sidebar.height <= footer.y, "侧栏与页脚重叠");
        await page.evaluate(() => window.scrollTo(0, 0));
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await checkFirstPaint(page, "/", async () => {
        assert(await page.locator("#sidebar-toggle").isVisible());
        assert(await page.locator("#sidebar-content").isHidden());
        return Math.round((await page.locator("#website-title").boundingBox()).y);
    });
    await page.setViewportSize({ width: 320, height: 680 });
    await page.locator("#sidebar-toggle").click();
    await changeLanguage(page, "en");
    assert(await page.locator("#sidebar-content").isVisible());
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await changeLanguage(page, "zh-CN");
    await page.locator("#tab-web").press("ArrowRight");
    assert(await page.locator("#content-blog").isVisible());
    assert(await page.locator("#content-blog article").count() <= blogConfig.homePosts);
    await page.locator('a[href="#main-content-wrapper"]').press("Enter");
    await page.waitForURL("**/#main-content-wrapper");
    assert.equal(await page.locator("#tab-blog").getAttribute("aria-selected"), "true");
    assert(await page.locator("#content-web").isHidden());
    await page.locator('a[href="#content-web"]').first().click();
    await page.locator("#content-web").waitFor();
    assert(await page.locator("#content-blog").isHidden());
    await changeLanguage(page, "en");
    // 暂停外部脚本，检查首屏语言和备用入口能否独立工作。
    await page.route("**/*.js", route => route.abort());
    await page.goto("/?fallback=1#content-blog");
    assert.equal(await page.locator("header nav a").first().innerText(), "Home");
    assert(await page.locator("#content-blog").isVisible());
    await page.unroute("**/*.js");
    await page.goto("/homepage/?from=bookmark#content-blog", { waitUntil: "commit" });
    await page.waitForURL("/?from=bookmark#content-blog");
    assert(await page.locator("#content-blog").isVisible());
    assert(await page.locator("#content-web").isHidden());
    await page.goto("/about/");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.equal(await page.title(), "About | " + await page.locator("meta[name=author]").getAttribute("content"));
    const intro = await page.locator(".prose").innerText();
    await changeLanguage(page, "zh-CN");
    assert.equal(await page.locator(".prose").innerText(), intro);
    assert.match(await page.title(), /^关于/);
    await checkNav(page, "/about/");
}
