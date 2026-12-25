import type { sites } from "../config/websites";
import { searchTerms, tagKey } from "../i18n";
import { compactFilters } from "../i18n/en";
import { postUrl, readingMinutes, type Post } from "../utils/blog";

// 字段之间保留换行，避免相邻字段拼成单行搜索词。
function indexFields(fields: string[]) {
    return [...new Set(fields.map(field => field.toLowerCase()))].join("\n");
}

export function postSearchRecord({ id, data, body }: Post) {
    const { title, tags, description, pubDate } = data;
    return {
        url: postUrl(id), title, tags, description,
        published: pubDate.toISOString(),
        minutes: readingMinutes(body ?? ""),
        search: indexFields([title, ...tags.flatMap(tag => searchTerms(tagKey(tag)))]),
    };
}

export type SearchRecord = ReturnType<typeof postSearchRecord>;

export function bookmarkSearchIndex(site: typeof sites[number]) {
    const fields = [site.name, site.description, site.category].flatMap(searchTerms);
    const alias = compactFilters[site.category];
    if (alias) fields.push(alias);
    fields.push(new URL(site.url).hostname);
    return indexFields(fields);
}
