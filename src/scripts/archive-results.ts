import type { SearchRecord } from "../build/search-index";
import { createClientTranslator } from "../i18n/runtime";
import { formatDate } from "../utils/date";
import { highlightMatches } from "./highlight.js";

let request: Promise<SearchRecord[]> | undefined;

// 静态翻页无需索引。只在第一次筛选时加载，同页输入复用一次请求，失败后允许重试。
export function loadSearchIndex() {
    return request ??= fetch("/blog/search.json", { cache: "no-cache", signal: AbortSignal.timeout?.(12000) })
        .then(async response => {
            if (!response.ok) throw new Error(String(response.status));
            const records: SearchRecord[] = await response.json();
            if (!Array.isArray(records) || !records.every(record =>
                typeof record.search === "string" && Array.isArray(record.tags) &&
                typeof record.url === "string" && record.url.startsWith("/blog/"))) {
                throw new Error("Invalid archive index");
            }
            return records;
        }).catch(error => {
            request = undefined;
            throw error;
        });
}

// 用静态卡片作为模板，只创建当前结果页的节点，始终用纯文本填入文章内容。
export function createResultCard(root: HTMLElement, original: HTMLElement) {
    const t = createClientTranslator<"article.reading">(root);
    const template = document.querySelector<HTMLTemplateElement>("#archive-tags")!.content;
    const links = new Map([...template.querySelectorAll<HTMLAnchorElement>("[data-post-tag]")]
        .map(link => [link.dataset.postTag, link]));
    const base = original.cloneNode(true) as HTMLElement;
    base.querySelector("[data-post-tags]")?.remove();

    return (post: SearchRecord, query: string, selected: string) => {
        const card = base.cloneNode(true) as HTMLElement;
        const title = card.querySelector<HTMLAnchorElement>("[data-search-field]")!;
        title.href = post.url;
        title.title = title.textContent = post.title;
        highlightMatches(title, post.title, query);
        const summary = card.querySelector<HTMLElement>(".blog-summary")!;
        summary.title = summary.querySelector("span")!.textContent = post.description;
        const date = card.querySelector("time")!;
        date.dateTime = post.published;
        for (const lang of ["zh-CN", "en"] as const) {
            date.querySelector(`[data-ui="${lang}"]`)!.textContent = formatDate(new Date(post.published), lang);
            card.querySelector(`time + span [data-ui="${lang}"]`)!.textContent = t("article.reading", { minutes: post.minutes }, lang);
        }
        if (post.tags.length && template.firstElementChild) {
            const tags = template.firstElementChild.cloneNode(false);
            for (const tag of post.tags) {
                const link = links.get(tag)?.cloneNode(true) as HTMLAnchorElement | undefined;
                if (!link) continue;
                if (tag === selected) link.setAttribute("aria-current", "true");
                const labels = link.querySelectorAll("[data-ui]");
                for (const element of labels.length ? labels : [link]) {
                    highlightMatches(element, element.textContent ?? "", query);
                }
                tags.appendChild(link);
            }
            card.append(tags);
        }
        return card;
    };
}
