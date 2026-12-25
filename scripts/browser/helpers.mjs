import assert from "node:assert/strict";

// 等到静态 HTML 已经显示再放行外部模块，比较同一页面加载前后的布局。
export async function checkFirstPaint(page, path, measure) {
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

export async function checkNav(page, href) {
    const links = page.locator("body > div > header nav a");
    const colors = await links.evaluateAll(nodes =>
        nodes.map(node => [node.getAttribute("href"), getComputedStyle(node).color]));
    assert.equal(colors.filter(([, color]) => color === "rgb(251, 207, 232)").length, 1);
    assert.equal(colors.find(([url]) => url === href)?.[1], "rgb(251, 207, 232)");
}

export async function changeLanguage(page, lang) {
    await page.locator(`[data-locale="${lang}"]`).click();
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
}

export const shareMeta = (page, key) => page.locator(`meta[property="og:${key}"]`).getAttribute("content");

export async function checkFilterRows(page, controls, width, expected) {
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
}

export async function checkSingleLineMatch(page, field, widths) {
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
}
