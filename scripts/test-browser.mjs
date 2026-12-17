import assert from "node:assert/strict";
import { preview } from "astro";
import { chromium } from "playwright-core";

// 只访问本地构建，使用独立浏览器上下文，不读取用户的浏览记录。
const host = "127.0.0.1";
const server = await preview({ server: { host, port: 49321 }, logLevel: "error" });
const baseURL = `http://${host}:${server.port}`;

// 等到静态 HTML 已经显示再放行外部模块，比较同一页面加载前后的布局。
async function checkFirstPaint(page, path, measure) {
    const gate = Promise.withResolvers();
    const hold = async route => { await gate.promise; await route.continue(); };
    await page.route("**/*.js", hold);
    let before;
    try {
        await page.goto(path, { waitUntil: "commit" });
        await page.locator("footer").waitFor({ state: "attached" });
        await page.evaluate(() => document.fonts.ready);
        before = await measure();
    } finally {
        gate.resolve();
    }
    await page.waitForLoadState("load");
    await page.unroute("**/*.js", hold);
    assert.deepEqual(await measure(), before, `${path} 加载外部脚本前后内容发生变化`);
    return before;
}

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
    const checkNav = async href => {
        const links = loc("body > div > header nav a");
        const colors = await links.evaluateAll(nodes =>
            nodes.map(node => [node.getAttribute("href"), getComputedStyle(node).color]));
        assert.equal(colors.filter(([, color]) => color === "rgb(251, 207, 232)").length, 1);
        assert.equal(colors.find(([url]) => url === href)?.[1], "rgb(251, 207, 232)");
    };
    await checkNav("/");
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

    await page.setViewportSize({ width: 390, height: 844 });
    await checkFirstPaint(page, "/", async () => {
        assert(await loc("#sidebar-toggle").isVisible());
        assert(await loc("#sidebar-content").isHidden());
        return Math.round((await loc("#website-title").boundingBox()).y);
    });
    await page.setViewportSize({ width: 320, height: 680 });
    await loc("#sidebar-toggle").click();
    await changeLanguage("en");
    assert(await loc("#sidebar-content").isVisible());
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const filters = loc("[data-site-filter]");
    const category = loc('[data-site-filter="category.network"]');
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
    const checkFilterRows = async (width, expected, controls = filters) => {
        await page.setViewportSize({ width, height: 800 });
        const rows = await controls.evaluateAll(buttons => {
            const group = buttons[0].parentElement.getBoundingClientRect();
            const lines = new Map();
            for (const button of buttons) {
                const rect = button.getBoundingClientRect();
                if (button.scrollWidth > button.clientWidth || rect.height > (innerWidth < 640 ? 44 : 40)) {
                    throw new Error(`筛选文字溢出或换行：${button.innerText}`);
                }
                if (!lines.has(rect.y)) lines.set(rect.y, []);
                lines.get(rect.y).push(rect);
            }
            return [...lines.values()].map(line => {
                if (Math.abs(line[0].left - group.left) > 1 || Math.abs(line.at(-1).right - group.right) > 1) {
                    throw new Error("筛选按钮未对齐容器两侧");
                }
                return line.length;
            });
        });
        assert.deepEqual(rows, expected, `${width}px 筛选按钮布局`);
    };
    for (const width of [320, 383, 640, 1536]) {
        await page.setViewportSize({ width, height: 800 });
        if (width < 640) await checkFilterGrid();
        assert.equal(await category.innerText(), width < 640 ? "Network" : "Network tools");
        assert.equal(await category.getAttribute("title"), "Network tools");
        const names = loc("[data-site-name]:visible");
        assert(await names.count() > 0);
        const singleLine = await names.evaluateAll(nodes => nodes.every(node => {
            const style = getComputedStyle(node);
            return style.whiteSpace === "nowrap" && style.textOverflow === "ellipsis" && style.overflow === "hidden";
        }));
        assert(singleLine, `${width}px 英文网站名应单行显示，超长时使用省略号`);
    }
    await checkFilterRows(649, [5, 4]);
    await checkFilterRows(825, [5, 4]);
    await checkFilterRows(1152, [9]);
    await checkFilterRows(1280, [5, 4]);
    await page.setViewportSize({ width: 320, height: 680 });
    const search = loc("#site-search");
    const originalSites = await loc("#site-list").textContent();
    for (const query of ["a", "ai", "a", ""]) await search.fill(query);
    assert.equal(await loc("#site-list mark").count(), 0);
    assert.equal(await loc("#site-list").textContent(), originalSites, "反复搜索后应完整还原网站文字");
    const domain = new URL(await loc("[data-site-card]").first().getAttribute("href")).hostname;
    await search.fill(domain);
    assert(await loc("[data-site-card]:visible mark:visible").count() > 0);
    await changeLanguage("zh-CN");
    await checkFilterGrid();
    assert.equal(await category.innerText(), "网络工具");
    await checkFilterRows(649, [5, 4]);
    await checkFilterRows(825, [9]);
    await checkFilterRows(1280, [9]);
    await page.setViewportSize({ width: 320, height: 680 });
    assert.equal(await search.inputValue(), domain);
    await loc("#clear-site-query").click();
    assert.equal(await search.inputValue(), "");
    await search.fill(domain);
    await search.press("Escape");
    assert.equal(await loc("#site-list mark").count(), 0);
    const badges = loc("[data-site-badge]:visible");
    const badgeColor = () => badges.first().evaluate(badge => getComputedStyle(badge).backgroundColor);
    const defaultColor = await badgeColor();
    await category.click();
    const siteCount = await loc("[data-site-card]:visible").count();
    assert(siteCount > 0);
    assert.equal(await badges.count(), siteCount);
    const activeColor = await badgeColor();
    assert.notEqual(activeColor, defaultColor, "选中分类后卡片标签应高亮");
    assert((await badges.allInnerTexts()).every(label => label === "网络工具"));
    await search.fill(await category.innerText());
    assert.equal(await loc("[data-site-badge] mark:visible").count(), siteCount);
    await changeLanguage("en");
    assert.equal(await category.getAttribute("aria-pressed"), "true");
    assert.equal(await loc("[data-match-detail] mark:visible").count(), siteCount);
    await search.press("Escape");
    assert.equal(await badges.count(), siteCount);
    assert.equal(await badgeColor(), activeColor);
    assert((await badges.allInnerTexts()).every(label => label === "Network tools"));
    await loc('[data-site-filter="filter.all"]').click();
    assert.equal(await badges.count(), await loc("[data-site-card]").count());
    assert.equal(await badgeColor(), defaultColor, "切回全部后应恢复默认标签颜色");
    await changeLanguage("zh-CN");
    await loc("#tab-web").press("ArrowRight");
    assert(await loc("#content-blog").isVisible());
    assert(await loc("#content-blog article").count() <= 6);
    await loc('a[href="#main-content-wrapper"]').press("Enter");
    await page.waitForURL("**/#main-content-wrapper");
    assert.equal(await loc("#tab-blog").getAttribute("aria-selected"), "true");
    assert(await loc("#content-web").isHidden());
    await loc('a[href="#content-web"]').first().click();
    await loc("#content-web").waitFor();
    assert(await loc("#content-blog").isHidden());
    await changeLanguage("en");
    // 暂停外部脚本，检查首屏语言和备用入口能否独立工作。
    await page.route("**/*.js", route => route.abort());
    await page.goto("/?fallback=1#content-blog");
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
    await checkNav("/about/");

    await page.setViewportSize({ width: 390, height: 844 });
    const archive = await checkFirstPaint(page, "/blog/?page=2", async () => ({
        cards: await loc("[data-blog-card]:visible h2 a").evaluateAll(links => links.map(a => a.href)),
        count: await loc("#blog-result-count").allInnerTexts(),
    }));
    await checkNav("/blog/");
    const articles = await loc("[data-blog-card] h2 a").evaluateAll(links => links.map(a => a.href));
    const total = articles.length;
    const pageSize = total ? Number(await loc("[data-blog-filter]").getAttribute("data-page-size")) : 0;
    if (total) assert(Number.isSafeInteger(pageSize) && pageSize > 0);
    const params = () => new URL(page.url()).searchParams;
    if (total > pageSize) {
        const end = Math.min(total, pageSize * 2);
        const range = end === pageSize + 1 ? String(end) : `${pageSize + 1}–${end}`;
        assert.deepEqual(archive.cards, articles.slice(pageSize, end));
        assert.deepEqual(archive.count, [`第 ${range} 篇，共 ${total} 篇`]);
        await changeLanguage("en");
        assert.equal(await loc("#blog-result-count").innerText(), `Showing ${range} of ${total} posts`);
        await changeLanguage("zh-CN");
        await page.goto("/blog/?page=999&from=bookmark#blog-title");
        assert.equal(params().get("page"), String(Math.ceil(total / pageSize)));
        assert.equal(params().get("from"), "bookmark");
        assert.equal(new URL(page.url()).hash, "#blog-title");
    }
    if (total) {
        const tagFilters = loc("[data-tag-filter]");
        if (await tagFilters.count() === 13) {
            for (const lang of ["en", "zh-CN"]) {
                await changeLanguage(lang);
                await checkFilterRows(320, [3, 3, 3, 4], tagFilters);
                await checkFilterRows(649, [4, 4, 5], tagFilters);
                await checkFilterRows(751, [7, 6], tagFilters);
            }
            await page.setViewportSize({ width: 390, height: 844 });
        }
        for (const value of ["-1", "0", "1", "1.5", "invalid"]) {
            await page.goto(`/blog/?page=${value}`);
            assert(!params().has("page"));
            assert(await loc("#blog-prev").isDisabled());
        }
        for (const value of ["", "%20%20"]) {
            await page.goto(`/blog/?q=${value}&from=bookmark#blog-title`);
            assert.equal(page.url(), baseURL + "/blog/?from=bookmark#blog-title");
            assert.equal(await loc("#blog-search").inputValue(), "");
        }
        await page.goto("/blog/?page=999&q=no-matches-0716-audit");
        assert(!params().has("page"));
        assert.equal(params().get("q"), "no-matches-0716-audit");
        assert.equal(await loc("#blog-result-count").innerText(), "共 0 篇文章");
        const tagButton = loc('[data-tag-filter]:not([data-tag-filter="all"]):has([data-ui="en"])').first();
        if (await tagButton.count()) {
            const originalTag = await tagButton.getAttribute("data-tag-filter");
            const englishTag = await tagButton.locator('[data-ui="en"]').textContent();
            await page.goto("/blog/?page=999&tag=" + encodeURIComponent(englishTag));
            assert.equal(params().get("tag"), originalTag);
            assert.equal(await loc("[data-tag-filter][aria-pressed=true]").getAttribute("data-tag-filter"), originalTag);
            assert.equal(await tagButton.evaluate(button => getComputedStyle(button).backgroundColor), "rgba(255, 255, 255, 0.2)");
            const highlighted = loc('[data-blog-card]:visible [data-post-tag][aria-current="true"]');
            const checkSelectedTag = async () => {
                const visible = await loc("[data-blog-card]:visible").count();
                assert(visible > 0);
                assert.equal(await highlighted.count(), visible);
                assert(await highlighted.evaluateAll((links, selected) => links.every(link =>
                    link.dataset.postTag === selected && getComputedStyle(link).boxShadow !== "none"
                ), originalTag));
            };
            await checkSelectedTag();
            const blogSearch = loc("#blog-search");
            await blogSearch.fill(englishTag.toUpperCase());
            const tagMarks = highlighted.locator("mark:visible");
            assert.equal(await tagMarks.count(), await highlighted.count());
            assert.equal(await tagMarks.first().innerText(), englishTag);
            await changeLanguage("en");
            assert.equal(await tagMarks.count(), await highlighted.count());
            const fragment = englishTag.slice(1, -1);
            await blogSearch.fill(fragment.toUpperCase());
            await checkSelectedTag();
            assert.equal(await tagMarks.first().innerText(), fragment);
            await blogSearch.fill("");
            assert.equal(await loc("#blog-articles mark").count(), 0);
            await checkSelectedTag();
            await changeLanguage("zh-CN");
            await loc('[data-tag-filter="all"]').click();
            assert.equal(await highlighted.count(), 0);
            await tagButton.click();
            await changeLanguage("en");
            await checkSelectedTag();
            await loc("#clear-blog-filters").click();
            assert.equal(await highlighted.count(), 0);
            await blogSearch.fill(englishTag);
            await page.waitForURL(url => url.searchParams.get("q") === englishTag && !url.searchParams.has("tag"));
            const beforeTag = page.url();
            const documentStart = await page.evaluate(() => performance.timeOrigin);
            await loc("[data-blog-card]:visible [data-post-tag]").getByText(englishTag, { exact: true }).first().click();
            assert.equal(await page.evaluate(() => performance.timeOrigin), documentStart, "点击卡片标签不应重新加载页面");
            assert.equal(params().get("tag"), originalTag);
            assert.equal(params().get("q"), englishTag);
            await checkSelectedTag();
            await page.goBack();
            assert.equal(page.url(), beforeTag);
            assert.equal(await highlighted.count(), 0);
            assert.equal(await blogSearch.inputValue(), englishTag);
            await changeLanguage("zh-CN");
        }
        await page.goto(articles[0]);
        await checkNav("/blog/");
        // 模拟复制成功和被拒绝两条路径，不触发系统分享或覆盖真实剪贴板。
        for (const [width, lang, allowed] of [[1280, "zh-CN", true], [320, "en", false]]) {
            await page.setViewportSize({ width, height: 800 });
            await changeLanguage(lang);
            await page.evaluate(async allowed => {
                Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
                Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
                    async writeText() { if (!allowed) throw new Error("denied"); },
                } });
                await document.fonts.ready;
            }, allowed);
            const titleOffset = () => loc("article h1").evaluate(title => title.offsetTop);
            const beforeShare = await titleOffset();
            await loc("#share-article").click();
            const key = allowed ? "article.linkCopied" : "article.copyAddress";
            await loc(`#share-status[data-message="${key}"]`).waitFor();
            assert.equal(await titleOffset(), beforeShare, "分享提示不能推移文章标题");
        }
        await changeLanguage("zh-CN");
    }

    // 仅在测试响应中生成带混合语言标题的卡片，验证部分匹配和分页。
    await page.route("**/blog/?*", async route => {
        const response = await route.fetch();
        const html = await response.text();
        const body = html.replace(/<article data-blog-card[\s\S]*?<\/article>/, card => card
            .replace(/(<h2\b[^>]*>\s*<a\b[^>]*>)[^<]*/, "$1测试文章标题 OpenAI AI，中文ai与 AI2 C++")
            .replace(/(<\/h2>\s*<p\b[^>]*>)[^<]*/, "$1仅在简介中出现的关键词 AI")
            .repeat(pageSize + 1));
        await route.fulfill({ response, body });
    });
    await page.goto("/blog/?page=1");
    if (await loc("[data-blog-card]").count()) {
        assert.equal(await loc("[data-blog-card]:visible").count(), pageSize);
        const description = loc("[data-blog-card] h2 + p").first();
        const summary = await description.innerText();
        const href = await loc("[data-blog-card] h2 a").first().getAttribute("href");
        const input = loc("#blog-search");
        await input.fill("仅在简介中出现");
        assert(await loc("#blog-no-results").isVisible(), "文章简介不参与搜索");
        await changeLanguage("en");
        const title = loc("[data-blog-card] h2").first();
        await input.fill("opena");
        assert.equal(await title.locator("mark").innerText(), "OpenA");
        await input.fill("aI");
        assert.deepEqual(await title.locator("mark").allTextContents(), ["AI", "AI", "ai", "AI"]);
        assert.equal(await description.locator("mark").count(), 0);
        await input.fill("C++");
        assert.equal(await title.locator("mark").innerText(), "C++");
        await changeLanguage("zh-CN");
        const keyword = "文章标";
        await input.fill(keyword);
        assert.equal(await description.innerText(), summary);
        assert.equal(await loc("[data-blog-card] h2 a").first().getAttribute("href"), href);
        await loc("#blog-next").click();
        assert.equal(await loc("[data-blog-card]:visible h2 a mark").first().innerText(), keyword.trim());
        assert.equal(await loc("[data-blog-card][hidden] mark, #blog-articles mark mark").count(), 0);
        assert.equal(new URL(page.url()).searchParams.get("page"), "2");
        assert.equal(new URL(page.url()).searchParams.get("q"), keyword.trim());
        await changeLanguage("en");
        assert.equal(await loc("#blog-search").inputValue(), keyword);
        assert.match(await loc("#blog-page-number").innerText(), /Page 2 /);
        await page.goBack();
        assert(await loc("#blog-prev").isDisabled());
        await loc("#blog-search").fill("no-matches-0716-audit");
        assert.equal(await loc("#blog-articles mark").count(), 0);
        assert(await loc("#blog-no-results").isVisible());
        assert(await loc("#blog-pages").isHidden());
        await loc("#clear-blog-filters").click();
        assert(await loc("#blog-pages").isVisible());
    }

    const fallback = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    await fallback.goto("/");
    assert(await fallback.locator("#sidebar-content").isVisible());
    assert(await fallback.locator("#sidebar-toggle").isHidden());
    await fallback.setViewportSize({ width: 1280, height: 800 });
    await fallback.locator("#tab-blog").click();
    assert(await fallback.locator("#content-blog").isVisible());
    await fallback.locator("#content-blog a[href='/blog/']").click();
    assert.equal(new URL(fallback.url()).pathname, "/blog/");
    assert.equal(await fallback.locator("[data-blog-card]:visible").count(), total);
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
    console.log("首屏稳定性、导航、侧栏、双语排版、搜索高亮、标签筛选、分页、分享提示、书签和无脚本访问检查通过");
} finally {
    await browser?.close();
    await server.stop();
}
