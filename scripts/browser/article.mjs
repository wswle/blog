import assert from "node:assert/strict";
import { checkFirstPaint, checkNav, changeLanguage, shareMeta } from "./helpers.mjs";
import { checkArticleLayout } from "./reading.mjs";

export async function checkArticle(page, url) {
    // 暂停外部模块，确保主题和分享按钮出现时文章标题保持原位。
    for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await checkFirstPaint(page, url, () => page.locator("#post-article h1").evaluate(title => title.offsetTop));
    }
    await checkNav(page, "/blog/");
    const headings = await page.locator("#post-body :is(h2, h3)[id]").evaluateAll(nodes => nodes.map(n => n.id));
    const anchors = await page.locator(".article-toc a").evaluateAll(links =>
        links.map(link => decodeURIComponent(link.hash.slice(1))));
    assert.deepEqual(anchors, headings, "文章目录应按顺序指向正文的二三级标题");
    const theme = page.locator("#article-theme-toggle");
    assert.equal(await page.locator("#post-article").getAttribute("data-theme"), "glass");
    await theme.click();
    await page.reload();
    assert.equal(await page.locator("#post-article").getAttribute("data-theme"), "dark");
    assert.equal(await theme.getAttribute("aria-pressed"), "true");
    await theme.click();
    assert.equal(await page.locator("#post-article").getAttribute("data-theme"), "glass");
    assert.equal(await theme.getAttribute("aria-pressed"), "false");
    await checkArticleLayout(page);
    // 从带来源参数和章节定位的地址分享，保留当前页面的位置。
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    assert.equal(canonical, await shareMeta(page, "url"));
    await page.evaluate(() => {
        history.replaceState(history.state, "", "?utm_source=example#from-toc");
        Object.defineProperty(navigator, "share", {
            configurable: true,
            value: async data => { window.sharedArticle = data; },
        });
    });
    await page.locator("#share-article").click();
    assert.deepEqual(await page.evaluate(() => window.sharedArticle), {
        title: await shareMeta(page, "title"), text: await shareMeta(page, "description"), url: canonical,
    });
    // 模拟复制成功和被拒绝两条路径，不触发系统分享或覆盖真实剪贴板。
    for (const [width, lang, allowed] of [[1280, "zh-CN", true], [768, "en", true], [640, "zh-CN", false], [320, "en", false]]) {
        await page.setViewportSize({ width, height: 800 });
        await changeLanguage(page, lang);
        await page.evaluate(async allowed => {
            window.copiedText = null;
            Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
            Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
                async writeText(value) {
                    if (!allowed) throw new Error("denied");
                    window.copiedText = value;
                },
            } });
            await document.fonts.ready;
        }, allowed);
        const titleOffset = () => page.locator("article h1").evaluate(title => title.offsetTop);
        const beforeShare = await titleOffset();
        await page.locator("#share-article").click();
        const key = allowed ? "article.linkCopied" : "article.copyAddress";
        await page.locator(`#share-status[data-message="${key}"]`).waitFor();
        assert.equal(await page.evaluate(() => window.copiedText), allowed ? canonical : null);
        assert(page.url().endsWith("?utm_source=example#from-toc"));
        assert.equal(await titleOffset(), beforeShare, "分享提示不能推移文章标题");
        const status = await page.locator("#share-status").boundingBox();
        const heading = await page.locator("article h1").boundingBox();
        assert(status.y + status.height <= heading.y, `${width}px 分享提示与标题重叠`);
        assert(status.x >= 0 && status.x + status.width <= width, "分享提示不能超出屏幕");
        const code = page.locator("#post-body pre > code").first();
        if (await code.count()) {
            const copyButton = page.locator("#post-body .code-block button").first();
            await copyButton.click();
            assert.equal(await copyButton.getAttribute("data-message"), allowed ? "article.copied" : "article.manual");
            const copied = await page.evaluate(() => window.copiedText ?? getSelection().toString());
            assert.equal(copied, await code.textContent(), "剪贴板不可用时应选中整段代码");
        }
    }
    await changeLanguage(page, "zh-CN");
}
