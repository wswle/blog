// @ts-check
/**
 * 用文本节点标记命中项，不解析查询词或原文中的 HTML。
 * @param {Element} element
 * @param {string} text
 * @param {string} query 已转为小写的关键词
 * @param {string} [lower] 可复用的搜索索引
 */
export function highlightMatches(element, text, query, lower = text.toLowerCase()) {
    if (!query) return false;
    let index = lower.indexOf(query);
    if (index < 0) return false;
    const result = document.createDocumentFragment();
    /** @type {DocumentFragment | HTMLSpanElement} */
    let target = result;
    let start = 0;
    while (index !== -1) {
        const mark = document.createElement("mark");
        mark.className = "rounded-sm bg-pink-200 text-zinc-950";
        mark.textContent = text.slice(index, index + query.length);
        if (start === 0 && element.hasAttribute("data-search-field")) {
            // 名称或标题的前后文分别省略，优先给首次命中留出空间。保留完整文本供复制和朗读。
            const before = document.createElement("span");
            const prefix = document.createElement("bdi");
            prefix.dir = "ltr";
            prefix.textContent = text.slice(0, index);
            before.append(prefix);
            target = document.createElement("span");
            result.append(before, mark, target);
        } else {
            target.append(text.slice(start, index), mark);
        }
        start = index + query.length;
        index = lower.indexOf(query, start);
    }
    target.append(text.slice(start));
    element.replaceChildren(result);
    return true;
}
