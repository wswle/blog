import { locale } from "../i18n/runtime";
import { highlightMatches } from "./highlight.js";

// 读取构建时生成的索引。切换分类或界面语言时，先恢复原始文字，再标记当前结果。
export function createBookmarkSearch(list: HTMLElement, filters: HTMLButtonElement[]) {
    const aliases = new Map(filters.map(button => [button.dataset.siteFilter, button.dataset.categoryAlias]));
    const cards = [...list.querySelectorAll<HTMLAnchorElement>("[data-site-card]")].map(card => {
        const content = card.querySelector<HTMLElement>("[data-site-text]")!;
        const category = card.dataset.category ?? "";
        const alias = aliases.get(category) ?? "";
        return {
            card,
            content,
            detail: content.querySelector<HTMLElement>("[data-match-detail]")!,
            category,
            alias,
            searchText: card.dataset.search ?? "",
            hostname: card.hostname,
        };
    });

    const highlights = new Map<HTMLSpanElement, Text>();
    type SiteCard = typeof cards[number];

    function clearHighlights() {
        for (const [wrapper, original] of highlights) wrapper.replaceWith(original);
        highlights.clear();
        for (const item of cards) {
            if (!item.detail.hidden) {
                item.detail.hidden = true;
                item.detail.replaceChildren();
            }
        }
    }

    function highlight(item: SiteCard, query: string, currentLocale: string) {
        // 只替换匹配的文本节点，保留链接、图标和双语标签的结构。
        const walker = document.createTreeWalker(item.content, NodeFilter.SHOW_TEXT);
        const matches: Text[] = [];
        let alternate = "";
        while (walker.nextNode()) {
            const node = walker.currentNode as Text;
            if (!node.data.toLowerCase().includes(query)) continue;
            const lang = node.parentElement?.dataset.ui;
            if (lang && lang !== currentLocale) {
                alternate ||= node.data;
                continue;
            }
            matches.push(node);
        }
        // 简称、其他语言和域名可能不在卡片正文中，沿用已有的匹配说明。
        if (!matches.length) {
            const detail = alternate || (item.hostname.includes(query) ? item.hostname : item.alias);
            if (!detail) return;
            const text = document.createTextNode(detail);
            item.detail.append(text);
            item.detail.hidden = false;
            matches.push(text);
        }
        for (const node of matches) {
            const result = document.createElement("span");
            if (node.parentElement?.closest("[data-site-name]")) result.setAttribute("data-search-field", "");
            if (!highlightMatches(result, node.data, query)) continue;
            node.replaceWith(result);
            highlights.set(result, node);
        }
    }

    return (query: string, category?: string) => {
        if (highlights.size) clearHighlights();
        const currentLocale = locale();
        let visible = 0;
        for (const item of cards) {
            const matches = (!category || item.category === category) && item.searchText.includes(query);
            item.card.classList.toggle("hidden", !matches);
            if (!matches) continue;
            if (query) highlight(item, query, currentLocale);
            visible++;
        }
        return visible;
    };
}
