import assert from "node:assert/strict";

export async function checkFallback(browser, baseURL, siteTotal, total) {
    const fallback = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    await fallback.goto("/");
    assert(await fallback.locator("#sidebar-content").isVisible());
    assert(await fallback.locator("#sidebar-toggle").isHidden());
    assert.equal(await fallback.locator("#site-search:visible, [data-site-filter]:visible, [data-copy-account]:visible").count(), 0);
    assert.equal(await fallback.locator("[data-site-card]:visible").count(), siteTotal, "禁用脚本时仍可访问全部网站");
    await fallback.setViewportSize({ width: 1280, height: 800 });
    await fallback.locator("#tab-blog").click();
    assert(await fallback.locator("#content-blog").isVisible());
    await fallback.locator("#content-blog a[href='/blog/']").click();
    assert.equal(new URL(fallback.url()).pathname, "/blog/");
    const seen = new Set();
    for (;;) {
        const links = await fallback.locator("[data-blog-card]:visible h2 a").evaluateAll(nodes => nodes.map(a => a.href));
        for (const href of links) {
            assert(!seen.has(href), "无脚本分页不应重复文章");
            seen.add(href);
        }
        const next = fallback.locator("#blog-next[href]");
        if (!await next.count()) break;
        await next.click();
        assert(await fallback.locator("#blog-prev[href]").isVisible());
    }
    assert.equal(seen.size, total, "禁用脚本时应能通过静态分页访问全部文章");
    await fallback.goto("/blog/");
    assert(await fallback.locator("[data-blog-filter]").isHidden());
    const post = fallback.locator("[data-blog-card] h2 a").first();
    if (await post.count()) {
        const checkBlogWidth = async selector => {
            for (const [width, expected] of [[320, 288], [1280, 1232], [1440, 1280]]) {
                await fallback.setViewportSize({ width, height: 800 });
                const content = await fallback.locator(selector).boundingBox();
                const nav = await fallback.locator("header nav").boundingBox();
                assert.equal(content.width, expected, `${width}px 下的博客内容宽度`);
                assert.equal(content.x, (width - expected) / 2, "博客内容应居中");
                assert.equal(content.x + content.width, nav.x + nav.width, "博客与导航右侧应对齐");
                assert(await fallback.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
            }
        };
        await checkBlogWidth("section[aria-labelledby=blog-title]");
        await post.click();
        assert(await fallback.locator("#article-theme-toggle").isHidden());
        assert(await fallback.locator("#share-article").isHidden());
        await checkBlogWidth("article");
    }
}
