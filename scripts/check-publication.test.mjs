import assert from "node:assert/strict";
import test from "node:test";
import { checkFeed } from "./check-publication.mjs";

const origin = "https://example.org";
const post = {
    url: "/blog/one/", title: "A & B", description: "测试文章",
    published: "2026-01-01T00:00:00.000Z", tags: ["前端", "思考"],
};
const xml = `<rss version="2.0"><channel><link>${origin}/</link>
<item><title>A &amp; B</title><description>测试文章</description>
<link>${origin}/blog/one/</link><guid isPermaLink="true">${origin}/blog/one/</guid>
<pubDate>Thu, 01 Jan 2026 00:00:00 GMT</pubDate><category>前端</category><category>思考</category>
</item></channel></rss>`;

test("RSS 解析转义内容、多个分类和空订阅", () => {
    assert.equal(checkFeed(xml, origin, [post]), 1);
    assert.equal(checkFeed(xml.replace(/<item>.*<\/item>/s, ""), origin, []), 0);
});

test("RSS 链接、GUID、内容、时间或标签偏离已发布文章时阻止发布", () => {
    for (const [before, after, reason] of [
        ["/one/</link>", "/other/</link>", /链接/],
        ["/one/</guid>", "/other/</guid>", /GUID/],
        ["A &amp; B", "C", /标题/],
        ["测试文章", "旧摘要", /摘要/],
        ["01 Jan", "02 Jan", /日期/],
        ["思考", "AI", /标签/],
    ]) assert.throws(() => checkFeed(xml.replace(before, after), origin, [post]), reason);
    assert.throws(() => checkFeed(xml, origin, []), /数量/);
    assert.throws(() => checkFeed(xml.slice(0, -6), origin, [post]));
});
