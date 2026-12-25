import assert from "node:assert/strict";
import { changeLanguage, checkFilterRows } from "./helpers.mjs";
import { checkSummaries } from "./reading.mjs";

export async function checkCards(page) {
    const tagFilters = page.locator("[data-tag-filter]");
    const tagToggle = page.locator("#blog-tag-toggle");
    const clear = page.locator("#clear-blog-filters");
    const cardHeights = new Map();
    for (const lang of ["en", "zh-CN"]) {
        await changeLanguage(page, lang);
        await page.evaluate(() => document.fonts.ready);
        for (const width of [320, 390, 535, 768, 1236, 1440]) {
            await page.setViewportSize({ width, height: 800 });
            const tier = width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";
            if (!cardHeights.has(tier)) cardHeights.set(tier, new Set());
            const heights = await page.locator("[data-blog-card]:visible").evaluateAll(cards => cards.map(card => {
                const title = getComputedStyle(card.querySelector("h2 a"));
                const summary = getComputedStyle(card.querySelector("h2 + p"));
                if (title.whiteSpace !== "nowrap" || title.textOverflow !== "ellipsis" || title.overflow !== "hidden") {
                    throw new Error("博客卡片标题应单行省略");
                }
                if (summary.webkitLineClamp !== "2" || parseFloat(summary.height) !== 2 * parseFloat(summary.lineHeight)) {
                    throw new Error("博客卡片摘要应保留两行高度，超出部分省略");
                }
                if (title.width !== summary.width) {
                    throw new Error("摘要第一行应与标题同宽");
                }
                return card.getBoundingClientRect().height;
            }));
            for (const height of heights) cardHeights.get(tier).add(height);
            await checkSummaries(page);
            if (width === 535) {
                const lines = await page.locator("[data-blog-card]:visible .blog-summary").first().evaluate(summary => {
                    // 用等宽汉字测量实际断行，避免标点避头尾规则干扰判断。
                    const probe = summary.cloneNode(true);
                    const text = probe.querySelector("span");
                    text.textContent = "字".repeat(100);
                    summary.after(probe);
                    const range = document.createRange();
                    range.selectNodeContents(text);
                    const rows = new Map();
                    for (const rect of range.getClientRects()) {
                        rows.set(rect.top, Math.max(rows.get(rect.top) ?? 0, rect.width));
                    }
                    const [first, second] = rows.values();
                    const width = probe.clientWidth;
                    probe.remove();
                    return { width, first, second };
                });
                assert(lines.first > lines.width - 16, "第一行不应额外缩进");
                assert(lines.second <= lines.first - 16, "第二行末尾应额外留白");
            }
        }
    }
    for (const [tier, heights] of cardHeights) {
        assert.equal(heights.size, 1, `博客卡片在 ${tier} 档位、不同语言和有无标签时应保持等高`);
    }
    await page.setViewportSize({ width: 320, height: 568 });
    for (const lang of ["en", "zh-CN"]) {
        await changeLanguage(page, lang);
        await page.evaluate(() => document.fonts.ready);
        assert(await clear.isHidden(), "没有筛选条件时不占用清除按钮的位置");
        const title = await page.locator("[data-blog-card]:visible h2").first().boundingBox();
        assert(title.y + title.height <= 568, "手机首屏应能看到第一篇文章的标题");
        if (await tagToggle.count()) {
            assert.equal(await tagToggle.innerText(), lang === "en" ? "All tags" : "全部标签");
            assert(await page.locator("#blog-tags").isHidden());
            await tagToggle.click();
            assert(await page.locator("#blog-tags").isVisible());
            await tagFilters.first().press("Escape");
            assert(await page.locator("#blog-tags").isHidden());
            assert(await tagToggle.evaluate(button => button === document.activeElement));
        }
    }
    const tagCount = await tagFilters.count();
    if (tagCount) {
        const layouts = {
            5: [[3, 2], [5], [5], [5]],
            9: [[3, 3, 3], [4, 5], [5, 4], [9]],
            13: [[3, 3, 3, 4], [4, 4, 5], [7, 6], [7, 6]],
        };
        const [phone, small, medium, wide] = layouts[tagCount] ?? [];
        for (const lang of ["en", "zh-CN"]) {
            await page.setViewportSize({ width: 320, height: 800 });
            await changeLanguage(page, lang);
            await tagToggle.click();
            await checkFilterRows(page, tagFilters, 320, phone);
            await tagToggle.click();
            await checkFilterRows(page, tagFilters, 649, small);
            assert(await tagToggle.isHidden());
            await checkFilterRows(page, tagFilters, 751, medium);
            await checkFilterRows(page, tagFilters, 1440, wide);
        }
    }
}
