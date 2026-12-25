import assert from "node:assert/strict";
import { changeLanguage, checkSingleLineMatch } from "./helpers.mjs";

export async function checkSearch(page, pageSize) {
    // 索引请求失败应保留可用静态页面，重试时重新请求。
    const endpoint = "**/blog/search.json";
    await page.goto("/blog/");
    const input = page.locator("#blog-search");
    const first = page.locator("[data-blog-card] h2 a").first();
    const initial = await first.innerText();
    await page.route(endpoint, route => route.abort(), { times: 1 });
    await input.fill(initial);
    await page.locator("#blog-retry").waitFor();
    assert.equal(await first.innerText(), initial);
    await page.locator("#blog-retry").click();
    await first.locator("mark").waitFor();

    // 只替换测试请求中的索引，保留静态归档的真实内容。
    let fetches = 0;
    const gate = Promise.withResolvers();
    await page.route(endpoint, async route => {
        fetches++;
        const [post] = await (await route.fetch()).json();
        const title = "测试文章标题 OpenAI AI，中文ai与 AI2 C++";
        await gate.promise;
        await route.fulfill({ json: Array(pageSize + 1).fill({
            ...post, title, search: title.toLowerCase(), description: "仅在简介中出现的关键词 AI",
        }) });
    });
    await page.goto("/blog/");
    try {
        await input.fill("OpenAI");
        await input.fill("仅在简介中出现");
        gate.resolve();
        await page.locator("#blog-no-results").waitFor();
        assert.equal(fetches, 1, "快速连续输入只请求一次，使用最新条件");
        await input.fill("AI");
        assert.equal(await page.locator("[data-blog-card]").count(), pageSize);
        const description = page.locator("[data-blog-card] h2 + p").first();
        const summary = await description.innerText();
        const href = await first.getAttribute("href");
        await input.fill("仅在简介中出现");
        assert(await page.locator("#blog-no-results").isVisible(), "文章简介不参与搜索");
        await changeLanguage(page, "en");
        const title = page.locator("[data-blog-card] h2").first();
        await input.fill("opena");
        const fullTitle = await title.textContent();
        assert.equal(await title.locator("mark").innerText(), "OpenA");
        await input.fill("aI");
        assert.deepEqual(await title.locator("mark").allTextContents(), ["AI", "AI", "ai", "AI"]);
        assert.equal(await description.locator("mark").count(), 0);
        await input.fill("C++");
        assert.equal(await title.locator("mark").innerText(), "C++");
        await checkSingleLineMatch(page, title.locator("a"), [320, 375, 768]);
        assert.equal(await title.textContent(), fullTitle, "省略前后文时应保留完整标题");
        await input.fill("");
        assert.equal(await title.locator("a > *").count(), 0, "清空搜索后恢复原始标题");
        await changeLanguage(page, "zh-CN");
        const keyword = "文章标";
        await input.fill(keyword);
        assert.equal(await description.innerText(), summary);
        assert.equal(await page.locator("[data-blog-card] h2 a").first().getAttribute("href"), href);
        await page.locator("#blog-next").click();
        assert.equal(await page.locator("[data-blog-card]:visible h2 a mark").first().innerText(), keyword.trim());
        assert.equal(await page.locator("[data-blog-card][hidden] mark, #blog-articles mark mark").count(), 0);
        assert.equal(new URL(page.url()).searchParams.get("page"), "2");
        assert.equal(new URL(page.url()).searchParams.get("q"), keyword.trim());
        await changeLanguage(page, "en");
        assert.equal(await page.locator("#blog-search").inputValue(), keyword);
        assert.match(await page.locator("#blog-page-number").innerText(), /Page 2 /);
        await page.goBack();
        assert.equal(await page.locator("#blog-prev").getAttribute("href"), null);
        await page.locator("#blog-search").fill("no-matches-0716-audit");
        assert.equal(await page.locator("#blog-articles mark").count(), 0);
        assert(await page.locator("#blog-no-results").isVisible());
        assert(await page.locator("#blog-pages").isHidden());
        await page.locator("#clear-blog-filters").click();
        assert.equal(await first.innerText(), initial);
        assert.equal(fetches, 1);
    } finally {
        gate.resolve();
        await page.unroute(endpoint);
    }
}
