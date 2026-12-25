import type { SetMessage } from "./messages";

export function setupSharing(article: HTMLElement, message: SetMessage) {
    const share = article.querySelector<HTMLButtonElement>("#share-article")!;
    const status = article.querySelector<HTMLElement>("#share-status")!;
    let shareTimer: number | undefined;
    share.addEventListener("click", async () => {
        clearTimeout(shareTimer);
        message(status);
        // 分享整篇文章，保留读者当前的章节位置和地址栏。
        const url = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href
            || location.origin + location.pathname;
        if (navigator.share) {
            try {
                await navigator.share({
                    title: document.querySelector<HTMLMetaElement>('meta[property="og:title"]')!.content,
                    text: document.querySelector<HTMLMetaElement>('meta[property="og:description"]')!.content,
                    url,
                });
                return;
            } catch (error) {
                if (error instanceof DOMException && error.name === "AbortError") return;
            }
        }
        try {
            await navigator.clipboard.writeText(url);
            message(status, "article.linkCopied");
        } catch {
            message(status, "article.copyAddress");
        }
        shareTimer = window.setTimeout(() => { message(status); }, 2500);
    });
}
