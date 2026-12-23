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
    const shareMeta = key => loc(`meta[property="og:${key}"]`).getAttribute("content");
    const homeTitle = await shareMeta("title");
    assert.equal(await loc("header nav a:visible").count(), await loc("footer nav a").count());
    for (const lang of ["en", "zh-CN"]) {
        await changeLanguage(lang);
        assert.equal((await shareMeta("title")) === homeTitle, lang === "zh-CN");
        assert.equal(await shareMeta("description"), await loc('meta[name="twitter:description"]').getAttribute("content"));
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
    const siteTotal = await loc("[data-site-card]").count();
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
        if (expected) assert.deepEqual(rows, expected, `${width}px 筛选按钮布局`);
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
    const video = loc('[data-site-filter="category.video"]');
    const mediaCards = loc('[data-site-card][data-category="category.video"]');
    const videoCount = await mediaCards.count();
    assert.equal(await video.innerText(), "Media");
    await search.fill("mEdIa");
    assert.equal(await mediaCards.filter({ has: loc("mark:visible") }).count(), videoCount);
    await video.click();
    assert.equal(await loc("[data-site-card]:visible").count(), videoCount);
    await search.fill("Entertainment");
    assert.equal(await mediaCards.locator("[data-site-badge] mark:visible").count(), videoCount);
    await loc('[data-site-filter="filter.all"]').click();

    const checkSingleLineMatch = async (field, widths) => {
        for (const width of widths) {
            await page.setViewportSize({ width, height: 800 });
            const inView = await field.evaluate(async element => {
                await document.fonts.ready;
                const box = element.getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(element.querySelector("mark"));
                const hit = range.getBoundingClientRect();
                return hit.width > 0 && hit.left >= box.left - 0.5 && hit.right <= box.right + 0.5
                    && box.height === parseFloat(getComputedStyle(element).lineHeight);
            });
            assert(inView, `${width}px 末尾的高亮应完整可见并保持单行`);
        }
    };
    await search.fill("Intelligence");
    const longName = loc("[data-site-name]:visible").filter({ hasText: "SpaceX Super Intelligence" });
    await checkSingleLineMatch(longName, [320, 390, 640, 1280]);
    await page.setViewportSize({ width: 320, height: 680 });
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
    assert.equal(await badges.count(), siteTotal);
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

    await page.setViewportSize({ width: 393, height: 852 });
    const archive = await checkFirstPaint(page, "/blog/?page=2", async () => ({
        cards: await loc("[data-blog-card]:visible h2 a").evaluateAll(links => links.map(a => a.href)),
        count: await loc("#blog-result-count").allInnerTexts(),
    }));
    const checkSummaries = async () => {
        // 容器有高度时文字仍可能被裁掉，直接测量首行文字的位置。
        await loc("[data-blog-card]:visible .blog-summary").evaluateAll(summaries => {
            for (const summary of summaries) {
                const box = summary.getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(summary.querySelector("span"));
                const first = range.getClientRects()[0];
                if (!first || !first.width || first.top < box.top || first.bottom > box.top + box.height / 2 + 1) {
                    throw new Error(`博客摘要首行被裁切：${summary.title}`);
                }
            }
        });
    };
    await checkSummaries();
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
        const tagToggle = loc("#blog-tag-toggle");
        const clear = loc("#clear-blog-filters");
        await page.goto("/blog/");
        const cardHeights = new Map();
        for (const lang of ["en", "zh-CN"]) {
            await changeLanguage(lang);
            await page.evaluate(() => document.fonts.ready);
            for (const width of [320, 390, 535, 768, 1236, 1440]) {
                await page.setViewportSize({ width, height: 800 });
                const tier = width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";
                if (!cardHeights.has(tier)) cardHeights.set(tier, new Set());
                const heights = await loc("[data-blog-card]:visible").evaluateAll(cards => cards.map(card => {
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
                await checkSummaries();
                if (width === 535) {
                    const lines = await loc("[data-blog-card]:visible .blog-summary").first().evaluate(summary => {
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
            await changeLanguage(lang);
            await page.evaluate(() => document.fonts.ready);
            assert(await clear.isHidden(), "没有筛选条件时不占用清除按钮的位置");
            const title = await loc("[data-blog-card]:visible h2").first().boundingBox();
            assert(title.y + title.height <= 568, "手机首屏应能看到第一篇文章的标题");
            if (await tagToggle.count()) {
                assert.equal(await tagToggle.innerText(), lang === "en" ? "All tags" : "全部标签");
                assert(await loc("#blog-tags").isHidden());
                await tagToggle.click();
                assert(await loc("#blog-tags").isVisible());
                await tagFilters.first().press("Escape");
                assert(await loc("#blog-tags").isHidden());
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
                await changeLanguage(lang);
                await tagToggle.click();
                await checkFilterRows(320, phone, tagFilters);
                await tagToggle.click();
                await checkFilterRows(649, small, tagFilters);
                assert(await tagToggle.isHidden());
                await checkFilterRows(751, medium, tagFilters);
                await checkFilterRows(1440, wide, tagFilters);
            }
        }
        await page.setViewportSize({ width: 390, height: 844 });
        for (const [previous, current] of [
            ["写作", "思考"], ["小说", "思考"], ["Writing", "思考"], ["Fiction", "思考"],
            ["响应式", "前端"], ["Responsive design", "前端"], ["Astro", "前端"], ["CSS", "前端"],
        ]) {
            await page.goto("/blog/?tag=" + encodeURIComponent(previous));
            assert.equal(params().get("tag"), current);
            assert.equal(await tagToggle.innerText(), current);
            const visible = loc("[data-blog-card]:visible");
            assert(await visible.count() > 0);
            assert.equal(await visible.locator(`[data-post-tag="${current}"][aria-current=true]`).count(), await visible.count());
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
        assert(await clear.isVisible());
        const tagButton = loc('[data-tag-filter]:not([data-tag-filter="all"]):has([data-ui="en"])').first();
        if (await tagButton.count()) {
            const originalTag = await tagButton.getAttribute("data-tag-filter");
            const englishTag = await tagButton.locator('[data-ui="en"]').textContent();
            await page.goto("/blog/?page=999&tag=" + encodeURIComponent(englishTag));
            assert.equal(params().get("tag"), originalTag);
            assert.equal(await tagToggle.innerText(), originalTag);
            assert(await loc("#blog-tags").isHidden());
            assert(await clear.isVisible());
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
            await tagToggle.click();
            await loc('[data-tag-filter="all"]').click();
            assert.equal(await highlighted.count(), 0);
            assert(await clear.isHidden());
            await tagToggle.click();
            await tagButton.click();
            assert(await loc("#blog-tags").isHidden());
            await changeLanguage("en");
            assert.equal(await tagToggle.innerText(), englishTag);
            await checkSelectedTag();
            await clear.click();
            assert(await clear.isHidden());
            assert.equal(await highlighted.count(), 0);
            await blogSearch.fill(englishTag);
            await page.waitForURL(url => url.searchParams.get("q") === englishTag && !url.searchParams.has("tag"));
            const beforeTag = page.url();
            const documentStart = await page.evaluate(() => performance.timeOrigin);
            await loc("[data-blog-card]:visible [data-post-tag]").getByText(englishTag, { exact: true }).first().click();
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
            await changeLanguage("zh-CN");
        }
        // 暂停外部模块，确保主题和分享按钮出现时文章标题保持原位。
        for (const width of [320, 768, 1280]) {
            await page.setViewportSize({ width, height: 800 });
            await checkFirstPaint(page, articles[0], () => loc("#post-article h1").evaluate(title => title.offsetTop));
        }
        await checkNav("/blog/");
        const theme = loc("#article-theme-toggle");
        assert.equal(await loc("#post-article").getAttribute("data-theme"), "glass");
        await theme.click();
        await page.reload();
        assert.equal(await loc("#post-article").getAttribute("data-theme"), "dark");
        assert.equal(await theme.getAttribute("aria-pressed"), "true");
        await theme.click();
        assert.equal(await loc("#post-article").getAttribute("data-theme"), "glass");
        assert.equal(await theme.getAttribute("aria-pressed"), "false");
        // 即使最新的文章只有一两行，也提供足够的滚动距离来检查按钮位置。
        const readingSpace = await page.addStyleTag({ content: "#post-body { min-height: 200vh }" });
        const backToTop = loc("#back-to-top");
        for (const width of [1920, 1536, 1440, 1400, 1399, 1366, 1328, 1280, 1160, 768, 767, 390, 320, 1399, 1400]) {
            await page.setViewportSize({ width, height: 568 });
            await page.evaluate(() => scrollTo(0, innerHeight));
            await backToTop.waitFor({ state: "visible" });
            const button = await backToTop.boundingBox();
            const body = await loc("#post-body").boundingBox();
            const article = await loc("#post-article").boundingBox();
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
        const button = await backToTop.boundingBox();
        assert(button.y + button.height < (await loc("footer").boundingBox()).y);
        await backToTop.click();
        await page.waitForFunction(() => scrollY === 0);
        await readingSpace.evaluate(style => style.remove());
        // 从带来源参数和章节定位的地址分享，保留当前页面的位置。
        const canonical = await loc('link[rel="canonical"]').getAttribute("href");
        assert.equal(canonical, await shareMeta("url"));
        await page.evaluate(() => {
            history.replaceState(history.state, "", "?utm_source=example#from-toc");
            Object.defineProperty(navigator, "share", {
                configurable: true,
                value: async data => { window.sharedArticle = data; },
            });
        });
        await loc("#share-article").click();
        assert.deepEqual(await page.evaluate(() => window.sharedArticle), {
            title: await shareMeta("title"), text: await shareMeta("description"), url: canonical,
        });
        // 模拟复制成功和被拒绝两条路径，不触发系统分享或覆盖真实剪贴板。
        for (const [width, lang, allowed] of [[1280, "zh-CN", true], [768, "en", true], [640, "zh-CN", false], [320, "en", false]]) {
            await page.setViewportSize({ width, height: 800 });
            await changeLanguage(lang);
            await page.evaluate(async allowed => {
                window.copiedURL = null;
                Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
                Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
                    async writeText(value) {
                        if (!allowed) throw new Error("denied");
                        window.copiedURL = value;
                    },
                } });
                await document.fonts.ready;
            }, allowed);
            const titleOffset = () => loc("article h1").evaluate(title => title.offsetTop);
            const beforeShare = await titleOffset();
            await loc("#share-article").click();
            const key = allowed ? "article.linkCopied" : "article.copyAddress";
            await loc(`#share-status[data-message="${key}"]`).waitFor();
            assert.equal(await page.evaluate(() => window.copiedURL), allowed ? canonical : null);
            assert(page.url().endsWith("?utm_source=example#from-toc"));
            assert.equal(await titleOffset(), beforeShare, "分享提示不能推移文章标题");
            const status = await loc("#share-status").boundingBox();
            const heading = await loc("article h1").boundingBox();
            assert(status.y + status.height <= heading.y, `${width}px 分享提示与标题重叠`);
            assert(status.x >= 0 && status.x + status.width <= width, "分享提示不能超出屏幕");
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
        const fullTitle = await title.textContent();
        await input.fill("opena");
        assert.equal(await title.locator("mark").innerText(), "OpenA");
        await input.fill("aI");
        assert.deepEqual(await title.locator("mark").allTextContents(), ["AI", "AI", "ai", "AI"]);
        assert.equal(await description.locator("mark").count(), 0);
        await input.fill("C++");
        assert.equal(await title.locator("mark").innerText(), "C++");
        await checkSingleLineMatch(title.locator("a"), [320, 375, 768]);
        assert.equal(await title.textContent(), fullTitle, "省略前后文时应保留完整标题");
        await input.fill("");
        assert.equal(await title.locator("a > *").count(), 0, "清空搜索后恢复原始标题");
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
    assert.equal(await fallback.locator("#site-search:visible, [data-site-filter]:visible, [data-copy-account]:visible").count(), 0);
    assert.equal(await fallback.locator("[data-site-card]:visible").count(), siteTotal, "禁用脚本时仍可访问全部网站");
    await fallback.setViewportSize({ width: 1280, height: 800 });
    await fallback.locator("#tab-blog").click();
    assert(await fallback.locator("#content-blog").isVisible());
    await fallback.locator("#content-blog a[href='/blog/']").click();
    assert.equal(new URL(fallback.url()).pathname, "/blog/");
    assert.equal(await fallback.locator("[data-blog-card]:visible").count(), total);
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
    assert.deepEqual(errors, []);
    console.log("首屏稳定性、导航、侧栏、双语排版、搜索高亮、标签筛选、分页、分享提示、书签和无脚本访问检查通过");
} finally {
    await browser?.close();
    await server.stop();
}
