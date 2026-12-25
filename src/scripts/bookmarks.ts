import { createClientTranslator } from "../i18n/runtime";
import { createBookmarkSearch } from "./bookmark-search";

const section = document.getElementById("web-collection")!;
const t = createClientTranslator<"web.single" | "web.count">(section);
const filters = [...section.querySelectorAll<HTMLButtonElement>("[data-site-filter]")];
const list = document.getElementById("site-list")!;
const search = section.querySelector<HTMLInputElement>("#site-search")!;
const clearQuery = section.querySelector<HTMLButtonElement>("#clear-site-query")!;
const count = document.getElementById("site-result-count")!;
const empty = document.getElementById("site-empty-state")!;
const storageKey = "iamwle:website-category";
const all = filters[0].dataset.siteFilter!;
let selected = all;
const filterCards = createBookmarkSearch(list, filters);
try {
    const saved = localStorage.getItem(storageKey);
    const match = filters.find(button => button.dataset.siteFilter === saved || button.dataset.originalCategory === saved);
    selected = match?.dataset.siteFilter ?? all;
} catch {
    // 隐私模式下只保留当前页的选择。
}

function renderSites() {
    const query = search.value.trim().toLowerCase();
    clearQuery.hidden = !search.value;
    const visible = filterCards(query, selected === all ? undefined : selected);
    list.toggleAttribute("data-filtered", selected !== all);
    for (const button of filters) {
        button.setAttribute("aria-pressed", String(button.dataset.siteFilter === selected));
    }
    count.textContent = t(visible === 1 ? "web.single" : "web.count", { count: visible });
    empty.classList.toggle("hidden", visible !== 0);
}

function choose(category: string) {
    selected = category;
    renderSites();
    try {
        localStorage.setItem(storageKey, selected);
    } catch {
        // 存储不可用时筛选仍然生效。
    }
}

filters.forEach(button => button.addEventListener("click", () => choose(button.dataset.siteFilter!)));
function clearSearch() {
    search.value = "";
    renderSites();
    search.focus();
}
clearQuery.addEventListener("click", clearSearch);
search.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.isComposing || !search.value) return;
    event.preventDefault();
    clearSearch();
});
document.getElementById("clear-sites")?.addEventListener("click", () => {
    search.value = "";
    choose(all);
    search.focus();
});
document.addEventListener("iamwle:languagechange", renderSites);
search.addEventListener("input", renderSites);
renderSites();
section.querySelectorAll(".js-pending").forEach(node => node.classList.remove("js-pending"));
