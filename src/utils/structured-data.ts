import { siteConfig } from "../config/site";
import { t } from "../i18n";
import type { Post } from "./blog";

export function structuredData(canonical: URL, image: URL, article?: Post["data"]) {
    const { origin, href, pathname } = canonical;
    const person = {
        "@type": "Person", "@id": origin + "/about/#author",
        name: siteConfig.author, url: origin + "/about/",
    };
    const graph: object[] = [person];
    const crumbs = [[t("nav.home"), origin + "/"]];
    if (pathname.startsWith("/blog/")) crumbs.push([t("nav.blog"), origin + "/blog/"]);
    if (pathname === "/about/") crumbs.push([t("nav.about"), href]);
    const page = pathname.match(/^\/blog\/page\/(\d+)\/$/);
    if (page) crumbs.push([`第 ${page[1]} 页`, href]);
    if (article) {
        crumbs.push([article.title, href]);
        graph.push({
            "@type": "Article", "@id": href + "#article", url: href, mainEntityOfPage: href,
            headline: article.title, description: article.description, image: image.href,
            author: { "@id": person["@id"] }, inLanguage: siteConfig.lang,
            datePublished: article.pubDate.toISOString(),
            dateModified: (article.updatedDate ?? article.pubDate).toISOString(),
            keywords: article.tags.length ? article.tags : undefined,
        });
    }
    if (crumbs.length > 1) {
        graph.push({
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map(([name, item], index) => ({
                "@type": "ListItem", position: index + 1, name, item,
            })),
        });
    }
    // 防止文章标题或摘要里的 HTML 提前结束 script 元素。
    return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c");
}
