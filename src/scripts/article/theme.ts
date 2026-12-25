export const themeStorageKey = "iamwle:article-theme";

export function setupTheme(article: HTMLElement) {
    const themeToggle = article.querySelector<HTMLButtonElement>("#article-theme-toggle");
    if (!themeToggle) return;
    const applyTheme = (theme: "glass" | "dark") => {
        article.dataset.theme = theme;
        themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
    };
    applyTheme(article.dataset.theme === "dark" ? "dark" : "glass");
    themeToggle.addEventListener("click", () => {
        const next = article.dataset.theme === "dark" ? "glass" : "dark";
        applyTheme(next);
        try { localStorage.setItem(themeStorageKey, next); } catch {}
    });
    window.addEventListener("storage", event => {
        if (event.key === themeStorageKey) applyTheme(event.newValue === "dark" ? "dark" : "glass");
    });
    window.addEventListener("pageshow", event => {
        if (!event.persisted) return;
        try { applyTheme(localStorage.getItem(themeStorageKey) === "dark" ? "dark" : "glass"); } catch {}
    });
}
