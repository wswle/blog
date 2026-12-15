import { locale, storageKey, type Locale } from "./index";

const buttons = document.querySelectorAll<HTMLButtonElement>("#language-switch button");
// 只更新带标记的文本和属性，保留输入、焦点、滚动及页面组件状态。
const updates: ((english: boolean) => void)[] = [];
for (const attr of ["text", "aria-label", "title", "placeholder", "alt", "content"]) {
    const marker = "data-en-" + attr;
    for (const node of document.querySelectorAll<HTMLElement>(`[${marker}]`)) {
            const original = (attr === "text" ? node.dataset.zhText : node.getAttribute(attr)) ?? "";
        const translation = node.getAttribute(marker)!;
        updates.push(english => {
            const value = english ? translation : original;
            if (attr === "text") node.textContent = value;
            else node.setAttribute(attr, value);
        });
    }
}
function applyLanguage(lang: Locale) {
    document.documentElement.lang = lang;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.locale === lang));
    for (const update of updates) update(lang === "en");
    document.documentElement.dataset.languageReady = "";
    document.dispatchEvent(new Event("iamwle:languagechange"));
}

for (const button of buttons) {
    button.addEventListener("click", () => {
        const lang = button.dataset.locale === "en" ? "en" : "zh-CN";
        if (locale() === lang) return;
        applyLanguage(lang);
        try { localStorage.setItem(storageKey, lang); } catch { /* 禁用存储时仍能在本页切换。 */ }
    });
}
window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    try { applyLanguage(localStorage.getItem(storageKey) === "en" ? "en" : "zh-CN"); } catch {}
});
window.addEventListener("storage", event => {
    if (event.key === storageKey) applyLanguage(event.newValue === "en" ? "en" : "zh-CN");
});
applyLanguage(locale());
