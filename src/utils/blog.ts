import { getCollection, type CollectionEntry } from "astro:content";
import { blogConfig } from "../config/blog";

export type Post = CollectionEntry<"blog">;

for (const [key, value] of Object.entries(blogConfig)) {
    if (!Number.isSafeInteger(value) || value < 1) {
        throw new Error(`blogConfig.${key} 必须是正整数`);
    }
}

export async function getPosts() {
    const posts = await getCollection("blog", ({ data }) => !data.draft);
    return posts.sort((a, b) =>
        b.data.pubDate.getTime() - a.data.pubDate.getTime() || a.id.localeCompare(b.id)
    );
}

export const postUrl = (id: string) => `/blog/${id}/`;

export { formatDate } from "./date";
export const tagUrl = (tag: string) => `/blog/?tag=${encodeURIComponent(tag)}`;

export function readingMinutes(markdown: string) {
    const text = markdown.replace(/!?\[([^\]]*)\]\([^)]+\)/g, "$1").replace(/<[^>]*>/g, "");
    const han = text.match(/\p{Script=Han}/gu)?.length ?? 0;
    const words = text.match(/[a-zA-Z0-9]+/g)?.length ?? 0;
    return Math.max(1, Math.ceil(han / blogConfig.hanPerMinute + words / blogConfig.wordsPerMinute));
}
