import assert from "node:assert/strict";
import sax from "sax";
import { blogConfig, archiveUrl } from "../src/config/blog.ts";

function readFeed(xml) {
    const parser = sax.parser(true);
    const items = [];
    const path = [];
    let channelUrl;
    let text = "";
    parser.onerror = error => { throw error; };
    parser.onopentag = ({ name }) => {
        path.push(name);
        if (path.join("/") === "rss/channel/item") items.push({ category: [] });
        text = "";
    };
    parser.ontext = parser.oncdata = value => { text += value; };
    parser.onclosetag = name => {
        path.pop();
        const parent = path.join("/");
        if (parent === "rss/channel" && name === "link") channelUrl = text.trim();
        if (parent !== "rss/channel/item") return;
        const item = items.at(-1);
        if (name === "category") item.category.push(text.trim());
        else if (["link", "guid", "title", "description", "pubDate"].includes(name)) {
            assert(!Object.hasOwn(item, name), "RSS 字段重复 " + name);
            item[name] = text.trim();
        }
    };
    parser.write(xml).close();
    return { channelUrl, items };
}

// 用页面上实际发布的标题和规范网址校验订阅，允许分享卡片单独设置文案。
export function checkFeed(xml, origin, posts) {
    const { channelUrl, items } = readFeed(xml);
    assert.equal(channelUrl, origin + "/", "RSS 站点网址错误");
    const expected = posts.slice(0, blogConfig.rssPosts);
    assert.equal(items.length, expected.length, "RSS 文章数量不一致");
    for (const [index, post] of expected.entries()) {
        const item = items[index];
        const url = new URL(post.url, origin).href;
        const where = `RSS 第 ${index + 1} 篇 ${url}`;
        assert.equal(item.link, url, where + " 链接或顺序错误");
        assert.equal(item.guid, url, where + " GUID 与规范网址不一致");
        assert.equal(item.title, post.title, where + " 标题不一致");
        assert.equal(item.description, post.description, where + " 摘要不一致");
        assert.equal(item.pubDate, new Date(post.published).toUTCString(), where + " 日期不一致");
        assert.deepEqual(item.category ?? [], post.tags, where + " 标签不一致");
    }
    return items.length;
}

export function checkPublication(origin, pages, records, xml) {
    const articles = new Set();
    const archives = new Map();
    for (const [url, meta] of pages) {
        const data = meta.structured;
        assert.equal(data?.["@context"], "https://schema.org", url + " 缺少结构化数据");
        const find = type => data["@graph"].find(node => node["@type"] === type);
        const author = find("Person");
        assert.equal(author?.name, meta.author, url + " 作者不一致");
        assert.equal(author.url, origin + "/about/");
        assert.equal(author["@id"], origin + "/about/#author");
        if (url !== origin + "/") {
            const trail = find("BreadcrumbList")?.itemListElement;
            assert.equal(trail?.[0]?.item, origin + "/", url + " 面包屑缺少首页");
            assert.equal(trail.at(-1)?.item, url, url + " 面包屑地址错误");
            assert(trail.every((entry, i) => entry.position === i + 1 && entry.name && pages.has(entry.item)),
                url + " 面包屑顺序或地址错误");
        }
        const article = find("Article");
        if (meta["og:type"] === "article") {
            articles.add(url);
            assert.equal(article?.url, url, url + " Article 地址不一致");
            assert.equal(article.author["@id"], author["@id"]);
            assert.equal(article.headline, meta.heading);
            assert.equal(article.description, meta.description);
            assert.deepEqual(article.keywords ?? [], meta.tags);
            assert.equal(article.datePublished, meta["article:published_time"]);
            assert.equal(article.dateModified, meta["article:modified_time"] ?? article.datePublished);
            assert.equal(article.image, meta["og:image"]);
        } else {
            assert(!article, url + " 非文章页含有 Article");
        }
        if (meta.archive) archives.set(url, meta.cards);
    }
    assert.equal(records.length, articles.size, "搜索索引和文章页数量不一致");
    let previous = Infinity;
    for (const record of records) {
        const url = new URL(record.url, origin).href;
        assert(articles.delete(url), url + " 文章链接失效或索引重复");
        const meta = pages.get(url);
        assert.equal(meta.heading, record.title, url + " 索引标题不一致");
        assert.equal(meta.description, record.description, url + " 索引摘要不一致");
        assert.equal(meta["article:published_time"], record.published, url + " 索引日期不一致");
        assert.deepEqual(meta.tags, record.tags, url + " 索引标签不一致");
        assert(Date.parse(record.published) <= previous, url + " 未按日期倒序");
        previous = Date.parse(record.published);
    }
    const { pageSize } = blogConfig;
    assert.equal(archives.size, Math.max(1, Math.ceil(records.length / pageSize)), "静态分页总数错误");
    for (let i = 0; i < archives.size; i++) {
        const url = origin + archiveUrl(i + 1);
        const expected = records.slice(i * pageSize, (i + 1) * pageSize).map(post => post.url);
        assert.deepEqual(archives.get(url), expected, url + " 分页和搜索索引不一致");
    }
    return checkFeed(xml, origin, records);
}
