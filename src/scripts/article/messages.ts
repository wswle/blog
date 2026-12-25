import { createClientTranslator, locale } from "../../i18n/runtime";

export const articleMessageKeys = [
    "article.copy",
    "article.copied",
    "article.manual",
    "article.linkCopied",
    "article.copyAddress",
] as const;
type ArticleMessageKey = typeof articleMessageKeys[number];

export function createArticleMessages(article: HTMLElement) {
    const t = createClientTranslator<ArticleMessageKey>(article);

    function message(node: HTMLElement, key?: ArticleMessageKey) {
        node.dataset.message = key ?? "";
        node.textContent = key ? t(key) : "";
        node.lang = locale();
    }

    document.addEventListener("iamwle:languagechange", () => {
        for (const node of article.querySelectorAll<HTMLElement>("[data-message]")) {
            const key = node.dataset.message as ArticleMessageKey | "";
            message(node, key || undefined);
        }
    });
    return message;
}

export type SetMessage = ReturnType<typeof createArticleMessages>;
