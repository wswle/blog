import type { SetMessage } from "./messages";

export function setupCodeCopy(article: HTMLElement, message: SetMessage) {
    for (const code of article.querySelectorAll<HTMLElement>("pre > code")) {
        const pre = code.parentElement!;
        const wrapper = document.createElement("div");
        wrapper.className = "code-block glass-edge";
        pre.before(wrapper);
        wrapper.append(pre);

        const button = document.createElement("button");
        button.type = "button";
        message(button, "article.copy");
        button.className = "absolute right-2.5 top-2.5 z-10 inline-flex min-h-8 items-center rounded-md border border-white/25 bg-zinc-950/75 px-2.5 text-xs text-white [text-shadow:none] transition hover:border-pink-300/80 hover:text-pink-200";
        button.setAttribute("aria-live", "polite");
        wrapper.append(button);
        let timer: number | undefined;
        button.addEventListener("click", async () => {
            clearTimeout(timer);
            try {
                await navigator.clipboard.writeText(code.textContent ?? "");
                message(button, "article.copied");
            } catch {
                const range = document.createRange();
                range.selectNodeContents(code);
                const selection = getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
                message(button, "article.manual");
            }
            timer = window.setTimeout(() => { message(button, "article.copy"); }, 2200);
        });
    }
}
