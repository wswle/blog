import { getCollection } from "astro:content";

export async function getPosts() {
    const posts = await getCollection("blog", ({ data }) => !data.draft);
    return posts.sort((a, b) =>
        b.data.pubDate.getTime() - a.data.pubDate.getTime() || a.slug.localeCompare(b.slug)
    );
}

const dateOptions = { dateStyle: "long", timeZone: "Asia/Shanghai" } as const;
const formats = {
    "zh-CN": new Intl.DateTimeFormat("zh-CN", dateOptions),
    en: new Intl.DateTimeFormat("en", dateOptions),
};
export const formatDate = (date: Date, lang: keyof typeof formats = "zh-CN") => formats[lang].format(date);
export const tagUrl = (tag: string) => `/blog/?tag=${encodeURIComponent(tag)}`;

export function readingMinutes(markdown: string) {
    const text = markdown.replace(/!?\[([^\]]*)\]\([^)]+\)/g, "$1").replace(/<[^>]*>/g, "");
    const han = text.match(/\p{Script=Han}/gu)?.length ?? 0;
    const words = text.match(/[a-zA-Z0-9]+/g)?.length ?? 0;
    return Math.max(1, Math.ceil(han / 350 + words / 220));
}
