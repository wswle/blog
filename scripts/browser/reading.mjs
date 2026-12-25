import assert from "node:assert/strict";

export async function checkSummaries(page) {
    // 容器有高度时文字仍可能被裁掉，直接测量首行文字的位置。
    await page.locator("[data-blog-card]:visible").evaluateAll(cards => {
        for (const card of cards) {
            const summary = card.querySelector(".blog-summary");
            if (!summary) throw new Error("文章卡片缺少摘要");
            const box = summary.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(summary.querySelector("span"));
            const first = range.getClientRects()[0];
            if (!first || !first.width || first.top < box.top || first.bottom > box.top + box.height / 2 + 1) {
                throw new Error(`博客摘要首行被裁切：${summary.title}`);
            }
        }
    });
}

export async function checkArticleLayout(page) {
    // 即使最新的文章只有一两行，也提供足够的滚动距离来检查按钮位置。
    const readingSpace = await page.addStyleTag({ content: "#post-body { min-height: 200vh }" });
    const backToTop = page.locator("#back-to-top");
    for (const width of [1920, 1536, 1440, 1400, 1399, 1366, 1328, 1280, 1160, 768, 767, 390, 320, 1399, 1400]) {
        await page.setViewportSize({ width, height: 568 });
        // 独立加载正文样式时，基础样式重置不能覆盖标题字号和段落间距。
        if ([390, 768, 1366].includes(width)) {
            await page.locator("#post-body").evaluate(body => {
                const heading = body.querySelector("h2");
                if (!heading) return;
                const style = getComputedStyle(heading);
                if (parseFloat(style.fontSize) <= parseFloat(getComputedStyle(body).fontSize)
                    || parseFloat(style.marginBottom) <= 0) {
                    throw new Error("正文二级标题排版丢失");
                }
            });
        }
        await page.evaluate(() => scrollTo(0, innerHeight));
        await backToTop.waitFor({ state: "visible" });
        const button = await backToTop.boundingBox();
        const body = await page.locator("#post-body").boundingBox();
        const article = await page.locator("#post-article").boundingBox();
        const articleRight = article.x + article.width;
        const screenGap = width >= 1536 ? 24 : 16;
        if (width < 768) {
            assert(button.y >= article.y + article.height, "窄屏返回顶部按钮应在正文下方");
        } else {
            if (width - articleRight >= 44 + screenGap) {
                assert.equal(button.x + button.width, width - screenGap, `${width}px 下按钮应靠屏幕右侧`);
            } else {
                assert.equal(button.x + button.width, articleRight, `${width}px 下按钮应与文章右边框对齐`);
            }
            assert(button.x >= body.x + body.width, "返回顶部按钮不能覆盖行尾");
            assert(button.y + button.height <= 568, "宽屏滚动时应能看到返回顶部按钮");
        }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await backToTop.waitFor({ state: "visible" });
    const waitForProgress = ratio => page.waitForFunction(expected => {
        const bar = document.getElementById("reading-progress");
        return new DOMMatrix(getComputedStyle(bar).transform).a === expected;
    }, ratio);
    await waitForProgress(1);
    const button = await backToTop.boundingBox();
    assert(button.y + button.height < (await page.locator("footer").boundingBox()).y);
    await backToTop.click();
    await page.waitForFunction(() => scrollY === 0);
    await waitForProgress(0);
    await readingSpace.evaluate(style => style.remove());
}
