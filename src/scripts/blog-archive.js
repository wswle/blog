// @ts-check
// 由归档页内联执行，首次显示和后续操作共用同一套筛选、分页逻辑。
(() => {
    // 恢复可见性与筛选在同一次脚本执行中完成，空归档也保留默认内容。
    const articles = document.getElementById("blog-articles");
    articles?.removeAttribute("hidden");
    const root = document.querySelector("[data-blog-filter]");
    const search = document.getElementById("blog-search");
    const clear = document.getElementById("clear-blog-filters");
    const tagToggle = document.getElementById("blog-tag-toggle");
    const currentTag = document.getElementById("blog-current-tag");
    const count = document.getElementById("blog-result-count");
    const empty = document.getElementById("blog-no-results");
    const pager = document.getElementById("blog-pages");
    const prev = document.getElementById("blog-prev");
    const next = document.getElementById("blog-next");
    const number = document.getElementById("blog-page-number");
    if (!articles || !(root instanceof HTMLElement) || !(search instanceof HTMLInputElement) || !clear || !count || !empty ||
        !pager || !(prev instanceof HTMLButtonElement) || !(next instanceof HTMLButtonElement) || !number) return;

    /** @type {Record<string, Record<"blog.count" | "blog.single" | "blog.total" | "blog.page" | "blog.allTags", string>>} */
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
                /** @type {DocumentFragment | HTMLSpanElement} */
                let target = result;
                let start = 0;
                while (index !== -1) {
                    const mark = document.createElement("mark");
                    mark.className = "rounded-sm bg-pink-200 text-zinc-950";
                    mark.textContent = text.slice(index, index + query.length);
                    if (start === 0 && element.hasAttribute("data-search-field")) {
                        // 标题前后文分别省略，优先给首次命中留出空间。保留完整文本供复制和朗读。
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
        const lang = document.documentElement.lang;
        const labels = messages[lang] ?? messages["zh-CN"];
        clear.hidden = !query && selected === "all";
        if (tagToggle && currentTag) {
            tagToggle.toggleAttribute("data-filtered", selected !== "all");
            currentTag.textContent = selected === "all" ? labels["blog.allTags"] :
                root.querySelector(`[data-tag-filter][aria-pressed="true"] [data-ui="${lang}"]`)?.textContent ?? selected;
        }
        const key = pages > 1 ? "blog.count" : total === 1 ? "blog.single" : "blog.total";
        count.textContent = labels[key].replace("{range}", range).replace("{total}", String(total));
        number.textContent = labels["blog.page"].replace("{page}", String(page)).replace("{pages}", String(pages));

        if (mode !== "language") syncAddress(mode);
    };

    // 仅兼容旧书签中的标签名称，搜索仍按当前标题和标签匹配。
    const mergedTags = new Map([
        ["写作", "思考"], ["小说", "思考"], ["writing", "思考"], ["fiction", "思考"],
        ["响应式", "前端"], ["responsive design", "前端"], ["astro", "前端"], ["css", "前端"],
    ]);
    const restore = () => {
        const params = new URLSearchParams(location.search);
        const tag = normalize(params.get("tag") ?? "") || "all";
        const filter = filters.find(button =>
            normalize(button.getAttribute("data-tag-filter") || "") === tag ||
            normalize(button.querySelector('[data-ui="en"]')?.textContent || "") === tag
        ) ?? filters.find(button => button.getAttribute("data-tag-filter") === mergedTags.get(tag));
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
    const closeTags = () => {
        if (tagToggle?.getAttribute("aria-expanded") !== "true") return;
        tagToggle.setAttribute("aria-expanded", "false");
        tagToggle.focus({ preventScroll: true });
    };
    tagToggle?.addEventListener("click", () => {
        tagToggle.setAttribute("aria-expanded", String(tagToggle.getAttribute("aria-expanded") !== "true"));
    });
    root.addEventListener("keydown", event => {
        if (event.key === "Escape" && event.target !== search) closeTags();
    });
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
            closeTags();
            render("filter");
        });
    }
    clear.addEventListener("click", () => {
        search.value = "";
        selectTag("all");
        tagToggle?.setAttribute("aria-expanded", "false");
        render("filter");
        search.focus();
    });
    restore();
    root.hidden = false;
})();
