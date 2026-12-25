import assert from "node:assert/strict";
import { checkFirstPaint, checkNav, changeLanguage } from "./helpers.mjs";
import { checkSummaries } from "./reading.mjs";
import { checkCards } from "./cards.mjs";

export async function checkArchive(page, baseURL) {
    await page.setViewportSize({ width: 393, height: 852 });
    const records = await (await page.request.get("/blog/search.json")).json();
    const articles = records.map(post => new URL(post.url, baseURL).href);
    const total = articles.length;
    let requests = 0;
    const trackIndex = request => { if (request.url().endsWith("/blog/search.json")) requests++; };
    page.on("request", trackIndex);
    await page.goto("/blog/");
    const pageSize = total ? Number(await page.locator("[data-blog-filter]").getAttribute("data-page-size")) : 1;
    assert(Number.isSafeInteger(pageSize) && pageSize > 0);
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const paths = Array.from({ length: pages }, (_, i) => i ? `/blog/page/${i + 1}/` : "/blog/");
    const collect = () => page.locator("[data-blog-card]").evaluateAll(cards => cards.map(card => {
        const title = card.querySelector("h2 a");
        const fields = [title.textContent];
        for (const tag of card.querySelectorAll("[data-post-tag]")) {
            const labels = tag.querySelectorAll("[data-ui]");
            for (const label of labels.length ? labels : [tag]) fields.push(label.textContent);
        }
        return {
            url: title.pathname, title: title.textContent,
            search: [...new Set(fields.map(text => text.toLowerCase()))].join("\n"),
        };
    }));
    for (const [i, path] of paths.entries()) {
        if (i) await page.locator("#blog-next").click();
        assert.equal(new URL(page.url()).pathname, path);
        const expected = records.slice(i * pageSize, (i + 1) * pageSize);
        assert.deepEqual(await collect(), expected.map(({ url, title, search }) => ({ url, title, search })),
            "静态页只包含本页文章，索引包含标题和中英文标签");
        await checkSummaries(page);
    }
    const archive = await checkFirstPaint(page, paths[1] ?? paths[0], async () => ({
        cards: await page.locator("[data-blog-card]:visible h2 a").evaluateAll(links => links.map(a => a.href)),
        count: await page.locator("#blog-result-count").allInnerTexts(),
    }));
    await checkNav(page, "/blog/");
    assert.equal(requests, 0, "普通浏览和静态翻页不加载搜索索引");
    page.off("request", trackIndex);
    const params = () => new URL(page.url()).searchParams;
    const openFilter = async path => {
        await page.goto(path);
        await page.locator("[data-blog-filter]:not([aria-busy])").waitFor();
    };
    if (total > pageSize) {
        const end = Math.min(total, pageSize * 2);
        const range = end === pageSize + 1 ? String(end) : `${pageSize + 1}–${end}`;
        assert.deepEqual(archive.cards, articles.slice(pageSize, end));
        assert.deepEqual(archive.count, [`第 ${range} 篇，共 ${total} 篇`]);
        await changeLanguage(page, "en");
        assert.equal(await page.locator("#blog-result-count").innerText(), `Showing ${range} of ${total} posts`);
        await changeLanguage(page, "zh-CN");
        await page.goto("/blog/?page=999&from=bookmark#blog-title");
        await page.waitForURL(url => url.pathname === paths.at(-1) && !url.searchParams.has("page"));
        assert.equal(params().get("from"), "bookmark");
        assert.equal(new URL(page.url()).hash, "#blog-title");
    }
    if (total) {
        const tagToggle = page.locator("#blog-tag-toggle");
        const clear = page.locator("#clear-blog-filters");
        await page.goto("/blog/");
        await checkCards(page);
        await page.setViewportSize({ width: 390, height: 844 });
        for (const [previous, current] of [
            ["写作", "思考"], ["小说", "思考"], ["Writing", "思考"], ["Fiction", "思考"],
            ["响应式", "前端"], ["Responsive design", "前端"], ["Astro", "前端"], ["CSS", "前端"],
        ]) {
            await openFilter("/blog/?tag=" + encodeURIComponent(previous));
            assert.equal(params().get("tag"), current);
            assert.equal(await tagToggle.innerText(), current);
            const visible = page.locator("[data-blog-card]:visible");
            assert(await visible.count() > 0);
            assert.equal(await visible.locator(`[data-post-tag="${current}"][aria-current=true]`).count(), await visible.count());
        }
        for (const value of ["-1", "0", "1", "1.5", "invalid"]) {
            await page.goto(`/blog/?page=${value}`);
            assert(!params().has("page"));
            assert.equal(await page.locator("#blog-prev").getAttribute("href"), null);
        }
        for (const value of ["", "%20%20"]) {
            await page.goto(`/blog/?q=${value}&from=bookmark#blog-title`);
            assert.equal(page.url(), baseURL + "/blog/?from=bookmark#blog-title");
            assert.equal(await page.locator("#blog-search").inputValue(), "");
        }
        await openFilter("/blog/?page=999&q=no-matches-0716-audit");
        assert(!params().has("page"));
        assert.equal(params().get("q"), "no-matches-0716-audit");
        assert.equal(await page.locator("#blog-result-count").innerText(), "共 0 篇文章");
        assert(await clear.isVisible());
        const tagButton = page.locator('[data-tag-filter]:not([data-tag-filter="all"]):has([data-ui="en"])').first();
        if (await tagButton.count()) {
            const originalTag = await tagButton.getAttribute("data-tag-filter");
            const englishTag = await tagButton.locator('[data-ui="en"]').textContent();
            await openFilter("/blog/?page=999&tag=" + encodeURIComponent(englishTag));
            assert.equal(params().get("tag"), originalTag);
            assert.equal(await tagToggle.innerText(), originalTag);
            assert(await page.locator("#blog-tags").isHidden());
            assert(await clear.isVisible());
            assert.equal(await page.locator("[data-tag-filter][aria-pressed=true]").getAttribute("data-tag-filter"), originalTag);
            assert.equal(await tagButton.evaluate(button => getComputedStyle(button).backgroundColor), "rgba(255, 255, 255, 0.2)");
            const highlighted = page.locator('[data-blog-card]:visible [data-post-tag][aria-current="true"]');
            const checkSelectedTag = async () => {
                const visible = await page.locator("[data-blog-card]:visible").count();
                assert(visible > 0);
                assert.equal(await highlighted.count(), visible);
                assert(await highlighted.evaluateAll((links, selected) => links.every(link =>
                    link.dataset.postTag === selected && getComputedStyle(link).boxShadow !== "none"
                ), originalTag));
            };
            await checkSelectedTag();
            const blogSearch = page.locator("#blog-search");
            await blogSearch.fill(englishTag.toUpperCase());
            const tagMarks = highlighted.locator("mark:visible");
            assert.equal(await tagMarks.count(), await highlighted.count());
            assert.equal(await tagMarks.first().innerText(), englishTag);
            await changeLanguage(page, "en");
            assert.equal(await tagMarks.count(), await highlighted.count());
            const fragment = englishTag.slice(1, -1);
            await blogSearch.fill(fragment.toUpperCase());
            await checkSelectedTag();
            assert.equal(await tagMarks.first().innerText(), fragment);
            await blogSearch.fill("");
            assert.equal(await page.locator("#blog-articles mark").count(), 0);
            await checkSelectedTag();
            await changeLanguage(page, "zh-CN");
            await tagToggle.click();
            await page.locator('[data-tag-filter="all"]').click();
            assert.equal(await highlighted.count(), 0);
            assert(await clear.isHidden());
            await tagToggle.click();
            await tagButton.click();
            assert(await page.locator("#blog-tags").isHidden());
            await changeLanguage(page, "en");
            assert.equal(await tagToggle.innerText(), englishTag);
            await checkSelectedTag();
            await clear.click();
            assert(await clear.isHidden());
            assert.equal(await highlighted.count(), 0);
            await blogSearch.fill(englishTag);
            await page.waitForURL(url => url.searchParams.get("q") === englishTag && !url.searchParams.has("tag"));
            const beforeTag = page.url();
            const documentStart = await page.evaluate(() => performance.timeOrigin);
            await page.locator("[data-blog-card]:visible [data-post-tag]").getByText(englishTag, { exact: true }).first().click();
            assert.equal(await page.evaluate(() => performance.timeOrigin), documentStart, "点击卡片标签不应重新加载页面");
            assert.equal(params().get("tag"), originalTag);
            assert.equal(params().get("q"), englishTag);
            assert.equal(await tagToggle.innerText(), englishTag);
            await checkSelectedTag();
            await page.goBack();
            assert.equal(page.url(), beforeTag);
            assert.equal(await tagToggle.innerText(), "All tags");
            assert.equal(await highlighted.count(), 0);
            assert.equal(await blogSearch.inputValue(), englishTag);
            await changeLanguage(page, "zh-CN");
        }
    }
    return { articles, pageSize };
}
