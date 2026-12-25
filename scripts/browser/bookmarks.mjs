import assert from "node:assert/strict";
import { changeLanguage, checkFilterRows, checkSingleLineMatch } from "./helpers.mjs";

export async function checkBookmarks(page) {
    await page.goto("/");
    await changeLanguage(page, "en");
    const filters = page.locator("[data-site-filter]");
    const siteTotal = await page.locator("[data-site-card]").count();
    const category = page.locator('[data-site-filter="category.network"]');
    const checkFilterGrid = async () => {
        const aligned = await filters.evaluateAll(buttons => buttons.every((button, i) => {
            const rect = button.getBoundingClientRect();
            const column = buttons[i % 3].getBoundingClientRect();
            const row = buttons[i - i % 3].getBoundingClientRect();
            return rect.x === column.x && rect.y === row.y && rect.height === 44
                && Math.abs(rect.width - buttons[0].getBoundingClientRect().width) < 1
                && button.scrollWidth <= button.clientWidth;
        }));
        assert(aligned, "手机分类应每行三列等宽，文字不溢出");
    };
    for (const width of [320, 383, 640, 1536]) {
        await page.setViewportSize({ width, height: 800 });
        if (width < 640) await checkFilterGrid();
        assert.equal(await category.innerText(), width < 640 ? "Network" : "Network tools");
        assert.equal(await category.getAttribute("title"), "Network tools");
        const names = page.locator("[data-site-name]:visible");
        assert(await names.count() > 0);
        const singleLine = await names.evaluateAll(nodes => nodes.every(node => {
            const style = getComputedStyle(node);
            return style.whiteSpace === "nowrap" && style.textOverflow === "ellipsis" && style.overflow === "hidden";
        }));
        assert(singleLine, `${width}px 英文网站名应单行显示，超长时使用省略号`);
    }
    await checkFilterRows(page, filters, 649, [5, 4]);
    await checkFilterRows(page, filters, 825, [5, 4]);
    await checkFilterRows(page, filters, 1152, [9]);
    await checkFilterRows(page, filters, 1280, [5, 4]);
    await page.setViewportSize({ width: 320, height: 680 });
    const search = page.locator("#site-search");
    const originalSites = await page.locator("#site-list").textContent();
    const video = page.locator('[data-site-filter="category.video"]');
    const mediaCards = page.locator('[data-site-card][data-category="category.video"]');
    const videoCount = await mediaCards.count();
    assert.equal(await video.innerText(), "Media");
    await search.fill("mEdIa");
    assert.equal(await mediaCards.filter({ has: page.locator("mark:visible") }).count(), videoCount);
    await video.click();
    assert.equal(await page.locator("[data-site-card]:visible").count(), videoCount);
    await search.fill("Entertainment");
    assert.equal(await mediaCards.locator("[data-site-badge] mark:visible").count(), videoCount);
    await page.locator('[data-site-filter="filter.all"]').click();

    await search.fill("Intelligence");
    const longName = page.locator("[data-site-name]:visible").filter({ hasText: "SpaceX Super Intelligence" });
    await checkSingleLineMatch(page, longName, [320, 390, 640, 1280]);
    await page.setViewportSize({ width: 320, height: 680 });
    for (const query of ["a", "ai", "a", ""]) await search.fill(query);
    assert.equal(await page.locator("#site-list mark").count(), 0);
    assert.equal(await page.locator("#site-list").textContent(), originalSites, "反复搜索后应完整还原网站文字");
    const domain = new URL(await page.locator("[data-site-card]").first().getAttribute("href")).hostname;
    await search.fill(domain);
    assert(await page.locator("[data-site-card]:visible mark:visible").count() > 0);
    await changeLanguage(page, "zh-CN");
    await checkFilterGrid();
    assert.equal(await category.innerText(), "网络工具");
    await checkFilterRows(page, filters, 649, [5, 4]);
    await checkFilterRows(page, filters, 825, [9]);
    await checkFilterRows(page, filters, 1280, [9]);
    await page.setViewportSize({ width: 320, height: 680 });
    assert.equal(await search.inputValue(), domain);
    await page.locator("#clear-site-query").click();
    assert.equal(await search.inputValue(), "");
    await search.fill(domain);
    await search.press("Escape");
    assert.equal(await page.locator("#site-list mark").count(), 0);
    const badges = page.locator("[data-site-badge]:visible");
    const badgeColor = () => badges.first().evaluate(badge => getComputedStyle(badge).backgroundColor);
    const defaultColor = await badgeColor();
    await category.click();
    const siteCount = await page.locator("[data-site-card]:visible").count();
    assert(siteCount > 0);
    assert.equal(await badges.count(), siteCount);
    const activeColor = await badgeColor();
    assert.notEqual(activeColor, defaultColor, "选中分类后卡片标签应高亮");
    assert((await badges.allInnerTexts()).every(label => label === "网络工具"));
    await search.fill(await category.innerText());
    assert.equal(await page.locator("[data-site-badge] mark:visible").count(), siteCount);
    await changeLanguage(page, "en");
    assert.equal(await category.getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("[data-match-detail] mark:visible").count(), siteCount);
    await search.press("Escape");
    assert.equal(await badges.count(), siteCount);
    assert.equal(await badgeColor(), activeColor);
    assert((await badges.allInnerTexts()).every(label => label === "Network tools"));
    await page.locator('[data-site-filter="filter.all"]').click();
    assert.equal(await badges.count(), siteTotal);
    assert.equal(await badgeColor(), defaultColor, "切回全部后应恢复默认标签颜色");
    await changeLanguage(page, "zh-CN");
    return siteTotal;
}
