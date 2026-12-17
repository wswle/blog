// @ts-check
// 由归档页内联执行，首次显示和后续操作共用同一套筛选、分页逻辑。
(() => {
    // 恢复可见性与筛选在同一次脚本执行中完成，空归档也保留默认内容。
    const articles = document.getElementById("blog-articles");
    articles?.removeAttribute("hidden");
    const root = document.querySelector("[data-blog-filter]");
    const search = document.getElementById("blog-search");
    const count = document.getElementById("blog-result-count");
    const empty = document.getElementById("blog-no-results");
    const pager = document.getElementById("blog-pages");
    const prev = document.getElementById("blog-prev");
    const next = document.getElementById("blog-next");
    const number = document.getElementById("blog-page-number");
    if (!articles || !(root instanceof HTMLElement) || !(search instanceof HTMLInputElement) || !count || !empty ||
        !pager || !(prev instanceof HTMLButtonElement) || !(next instanceof HTMLButtonElement) || !number) return;

    /** @type {Record<string, Record<"blog.count" | "blog.single" | "blog.total" | "blog.page", string>>} */
    const messages = JSON.parse(root.dataset.messages || "{}");
    const pageSize = Number(root.dataset.pageSize);
    const filters = Array.from(root.querySelectorAll("button[data-tag-filter]"));
    const tagLinks = articles.querySelectorAll("[data-post-tag]");
    const cards = Array.from(articles.querySelectorAll("article[data-blog-card]"), card => {
        const links = Array.from(card.querySelectorAll("[data-post-tag]"));
        const tags = links.map(link => link.getAttribute("data-post-tag"));
        // 搜索和标记使用同一份原文。双语标签只处理各自的文字层，保留外层链接。
        const elements = Array.from(card.querySelectorAll("[data-search-field]"));
        for (const link of links) {
            const labels = link.querySelectorAll("[data-ui]");
            elements.push(...(labels.length ? labels : [link]));
        }
        const fields = elements.map(element => {
            const text = element.textContent ?? "";
            return { element, text, lower: text.toLowerCase() };
        });
        return { card, tags, fields };
    });

    /** @param {string} text */
    const normalize = text => text.trim().toLowerCase();
    let selected = "all";
    let page = 1;

    /** @type {Map<Element, string>} */
    const marked = new Map();

    /**
     * @param {Set<typeof cards[number]>} visible
     * @param {string} query
     */
    function highlightResults(visible, query) {
        for (const [element, text] of marked) element.textContent = text;
        marked.clear();
        if (!query) return;

        for (const { fields } of visible) {
            for (const { element, text, lower } of fields) {
                let index = lower.indexOf(query);
                if (index < 0) continue;
                const result = document.createDocumentFragment();
                let start = 0;
                while (index !== -1) {
                    const mark = document.createElement("mark");
                    mark.className = "rounded-sm bg-pink-200 text-zinc-950";
                    mark.textContent = text.slice(index, index + query.length);
                    result.append(text.slice(start, index), mark);
                    start = index + query.length;
                    index = lower.indexOf(query, start);
                }
                result.append(text.slice(start));
                element.replaceChildren(result);
                marked.set(element, text);
            }
        }
    }

    /** @param {string} tag */
    function selectTag(tag) {
        selected = tag;
        for (const filter of filters) {
            filter.setAttribute("aria-pressed", String(filter.getAttribute("data-tag-filter") === tag));
        }
        for (const link of tagLinks) {
            if (tag !== "all" && link.getAttribute("data-post-tag") === tag) {
                link.setAttribute("aria-current", "true");
            } else {
                link.removeAttribute("aria-current");
            }
        }
    }

    /** @typedef {"filter" | "tag" | "page" | "restore"} ArchiveAction */

    /** @param {ArchiveAction} mode */
    const syncAddress = (mode) => {
        const url = new URL(location.href);
        const params = url.searchParams;
        for (const [name, value] of [
            ["q", search.value.trim()],
            ["tag", selected === "all" ? "" : selected],
            ["page", page > 1 ? String(page) : ""],
        ]) {
            if (value && params.get(name) !== value) params.set(name, value);
            if (!value && params.has(name)) params.delete(name);
        }
        if (mode === "page" || mode === "tag") {
            if (url.href !== location.href) history.pushState(history.state, "", url);
            if (mode === "tag") root.scrollIntoView({ block: "nearest" });
            else count.scrollIntoView({ block: "start" });
            count.focus({ preventScroll: true });
        } else if (url.href !== location.href) {
            history.replaceState(history.state, "", url);
        }
    };

    /** @param {ArchiveAction | "language"} mode */
    const render = mode => {
        if (mode === "filter" || mode === "tag") page = 1;
        const query = normalize(search.value);
        const results = cards.filter(({ fields, tags }) =>
            (selected === "all" || tags.includes(selected)) && (!query || fields.some(field => field.lower.includes(query)))
        );
        const total = results.length;
        const pages = Math.max(1, Math.ceil(total / pageSize));
        page = Math.max(1, Math.min(page, pages));
        const offset = (page - 1) * pageSize;
        const visible = new Set(results.slice(offset, offset + pageSize));
        for (const item of cards) item.card.toggleAttribute("hidden", !visible.has(item));
        highlightResults(visible, query);
        empty.classList.toggle("hidden", total > 0);
        pager.hidden = pages === 1;
        prev.disabled = page === 1;
        next.disabled = page === pages;

        const start = offset + 1;
        const end = offset + visible.size;
        const range = start === end ? String(start) : `${start}–${end}`;
        const labels = messages[document.documentElement.lang] ?? messages["zh-CN"];
        const key = pages > 1 ? "blog.count" : total === 1 ? "blog.single" : "blog.total";
        count.textContent = labels[key].replace("{range}", range).replace("{total}", String(total));
        number.textContent = labels["blog.page"].replace("{page}", String(page)).replace("{pages}", String(pages));

        if (mode !== "language") syncAddress(mode);
    };

    const restore = () => {
        const params = new URLSearchParams(location.search);
        const tag = normalize(params.get("tag") ?? "") || "all";
        const filter = filters.find(button =>
            normalize(button.getAttribute("data-tag-filter") || "") === tag ||
            normalize(button.querySelector('[data-ui="en"]')?.textContent || "") === tag
        );
        selectTag(filter?.getAttribute("data-tag-filter") ?? "all");
        search.value = (params.get("q") ?? "").trim();
        const value = params.get("page") ?? "";
        page = /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : 1;
        render("restore");
    };

    window.addEventListener("popstate", restore);
    prev.addEventListener("click", () => { page--; render("page"); });
    next.addEventListener("click", () => { page++; render("page"); });
    document.addEventListener("iamwle:languagechange", () => render("language"));
    search.addEventListener("input", () => render("filter"));
    // 卡片标签保留真实链接，普通点击在当前页筛选，后退可还原原来的搜索和页码。
    articles.addEventListener("click", event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target instanceof Element ? event.target.closest("a[data-post-tag]") : null;
        if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
        const tag = link.dataset.postTag;
        if (!tag) return;
        event.preventDefault();
        selectTag(tag);
        render("tag");
    });
    for (const filter of filters) {
        filter.addEventListener("click", () => {
            selectTag(filter.getAttribute("data-tag-filter") ?? "all");
            render("filter");
        });
    }
    document.getElementById("clear-blog-filters")?.addEventListener("click", () => {
        search.value = "";
        selectTag("all");
        render("filter");
        search.focus();
    });
    restore();
})();
