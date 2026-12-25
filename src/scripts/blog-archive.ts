import { archiveUrl, mergedTags } from "../config/blog";
import { createClientTranslator, locale } from "../i18n/runtime";
import { createResultCard, loadSearchIndex } from "./archive-results";

const root = document.querySelector<HTMLElement>("[data-blog-filter]")!;
const articles = document.getElementById("blog-articles")!;
const originals = [...articles.querySelectorAll<HTMLElement>("[data-blog-card]")];
const search = document.querySelector<HTMLInputElement>("#blog-search")!;
const clear = document.getElementById("clear-blog-filters")!;
const tagToggle = document.getElementById("blog-tag-toggle");
const currentTag = document.getElementById("blog-current-tag");
const count = document.getElementById("blog-result-count")!;
const empty = document.getElementById("blog-no-results")!;
const retry = document.getElementById("blog-retry")!;
const pager = document.getElementById("blog-pages")!;
const prev = document.querySelector<HTMLAnchorElement>("#blog-prev")!;
const next = document.querySelector<HTMLAnchorElement>("#blog-next")!;
const number = document.getElementById("blog-page-number")!;
const t = createClientTranslator(root);
const pageSize = Number(root.dataset.pageSize);
const staticPage = Number(root.dataset.page);
const staticTotal = Number(root.dataset.total);
const filters = [...root.querySelectorAll<HTMLButtonElement>("[data-tag-filter]")];
const normalize = (text: string) => text.trim().toLowerCase();
let selected = "all";
let page = staticPage;
let resultTotal = staticTotal;
let revision = 0;
let makeCard: ReturnType<typeof createResultCard> | undefined;

function selectTag(tag: string) {
    selected = tag;
    for (const button of filters) button.setAttribute("aria-pressed", String(button.dataset.tagFilter === tag));
    tagToggle?.toggleAttribute("data-filtered", tag !== "all");
    if (currentTag) {
        const label = root.querySelector(`[data-tag-filter][aria-pressed="true"] [data-ui="${locale()}"]`);
        currentTag.textContent = tag === "all" ? t("blog.allTags") : label?.textContent ?? tag;
    }
}

function address(target: number, filtered: boolean) {
    const url = new URL(location.href);
    const params = url.searchParams;
    url.pathname = archiveUrl(staticPage);
    for (const key of ["page", "tag", "q"]) params.delete(key);
    if (filtered) {
        if (selected !== "all") params.set("tag", selected);
        if (search.value.trim()) params.set("q", search.value.trim());
        if (target > 1) params.set("page", String(target));
    } else {
        url.pathname = archiveUrl(target);
    }
    return url;
}

// 普通翻页使用静态链接。搜索结果仍用查询参数，复制链接和前进后退均可恢复。
function updatePager(total: number, filtered: boolean) {
    resultTotal = total;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize + 1;
    const end = Math.min(page * pageSize, total);
    const range = start === end ? String(start) : `${start}–${end}`;
    const key = pages > 1 ? "blog.count" : total === 1 ? "blog.single" : "blog.total";
    count.textContent = t(key, { range, total });
    number.textContent = t("blog.page", { page, pages });
    pager.hidden = pages === 1;
    pager.toggleAttribute("data-filtered", filtered);
    for (const [link, target] of [[prev, page - 1], [next, page + 1]] as const) {
        if (target > 0 && target <= pages) {
            link.href = address(target, filtered).href;
            link.removeAttribute("aria-disabled");
        } else {
            link.removeAttribute("href");
            link.setAttribute("aria-disabled", "true");
        }
    }
}

type Action = "filter" | "tag" | "page" | "restore" | "retry";
async function render(mode: Action) {
    const current = ++revision;
    const query = normalize(search.value);
    const filtered = !!query || selected !== "all";
    clear.hidden = !filtered;
    retry.hidden = true;
    empty.hidden = true;
    if (mode === "filter" || mode === "tag") page = 1;
    if (filtered) {
        root.setAttribute("aria-busy", "true");
        count.textContent = t("blog.loading");
        pager.hidden = true;
        try {
            const records = await loadSearchIndex();
            if (revision !== current) return;
            const results = records.filter(record => (selected === "all" || record.tags.includes(selected)) && record.search.includes(query));
            page = Math.min(page, Math.max(1, Math.ceil(results.length / pageSize)));
            const offset = (page - 1) * pageSize;
            const card = makeCard ??= createResultCard(root, originals[0]);
            articles.replaceChildren(...results.slice(offset, offset + pageSize).map(post => card(post, query, selected)));
            empty.hidden = results.length > 0;
            updatePager(results.length, true);
        } catch {
            if (revision !== current) return;
            articles.replaceChildren(...originals);
            page = staticPage;
            updatePager(staticTotal, false);
            count.textContent = t("blog.failed");
            retry.hidden = false;
        }
    } else {
        page = staticPage;
        if (!originals[0].isConnected) articles.replaceChildren(...originals);
        updatePager(staticTotal, false);
    }
    articles.hidden = false;
    root.removeAttribute("aria-busy");
    if (!retry.hidden) return;
    const url = address(page, filtered);
    const navigate = mode === "page" || mode === "tag";
    if (url.href !== location.href) {
        if (navigate) history.pushState(history.state, "", url);
        else history.replaceState(history.state, "", url);
    }
    if (navigate) {
        if (mode === "tag") root.scrollIntoView({ block: "nearest" });
        else count.scrollIntoView({ block: "start" });
        count.focus({ preventScroll: true });
    }
}

function restore() {
    const params = new URLSearchParams(location.search);
    const tag = normalize(params.get("tag") ?? "") || "all";
    const filter = filters.find(button => normalize(button.dataset.tagFilter ?? "") === tag ||
        normalize(button.querySelector('[data-ui="en"]')?.textContent ?? "") === tag)
        ?? filters.find(button => button.dataset.tagFilter === mergedTags.get(tag));
    selectTag(filter?.dataset.tagFilter ?? "all");
    search.value = (params.get("q") ?? "").trim();
    const value = params.get("page") ?? "";
    page = /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Math.max(1, Number(value)) : 1;
    // 已收藏的 ?page=2 跳转到静态分页地址，保留来源参数和锚点。
    if (!search.value && selected === "all" && params.has("page")) {
        const target = Math.min(page, Math.ceil(staticTotal / pageSize));
        if (target !== staticPage) return location.replace(address(target, false));
    }
    void render("restore");
}

window.addEventListener("popstate", restore);
document.addEventListener("iamwle:languagechange", () => {
    selectTag(selected);
    if (!retry.hidden) count.textContent = t("blog.failed");
    else if (root.hasAttribute("aria-busy")) count.textContent = t("blog.loading");
    else updatePager(resultTotal, pager.hasAttribute("data-filtered"));
});
search.addEventListener("input", () => render("filter"));
retry.addEventListener("click", () => render("retry"));
function closeTags() {
    if (tagToggle?.getAttribute("aria-expanded") !== "true") return;
    tagToggle.setAttribute("aria-expanded", "false");
    tagToggle.focus({ preventScroll: true });
}
tagToggle?.addEventListener("click", () => {
    tagToggle.setAttribute("aria-expanded", String(tagToggle.getAttribute("aria-expanded") !== "true"));
});
root.addEventListener("keydown", event => {
    if (event.key === "Escape" && event.target !== search) closeTags();
});

// 保留真实链接、组合键和新标签页，只拦截当前页的普通筛选操作。
function localClick(event: MouseEvent) {
    return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
pager.addEventListener("click", event => {
    if (!pager.hasAttribute("data-filtered") || !localClick(event)) return;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (link !== prev && link !== next) return;
    event.preventDefault();
    page += link === next ? 1 : -1;
    void render("page");
});
articles.addEventListener("click", event => {
    if (!localClick(event)) return;
    const link = event.target instanceof Element ? event.target.closest("a[data-post-tag]") : null;
    if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    const tag = link.dataset.postTag;
    if (!tag) return;
    event.preventDefault();
    selectTag(tag);
    void render("tag");
});
for (const filter of filters) {
    filter.addEventListener("click", () => {
        selectTag(filter.dataset.tagFilter ?? "all");
        closeTags();
        void render("filter");
    });
}
clear.addEventListener("click", () => {
    search.value = "";
    selectTag("all");
    tagToggle?.setAttribute("aria-expanded", "false");
    void render("filter");
    search.focus();
});
restore();
root.hidden = false;
