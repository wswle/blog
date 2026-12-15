import zh from "./zh-CN";
import en from "./en";

export const packs = { "zh-CN": zh, en };
export type Locale = keyof typeof packs;
export type Key = keyof typeof zh;
export type Values = Record<string, string | number>;
export const storageKey = "iamwle:language";

export function locale(): Locale {
    return typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "zh-CN";
}

export function t(key: Key, values: Values = {}, lang = locale()) {
    return packs[lang][key].replace(/\{(\w+)\}/g, (token, name) =>
        Object.hasOwn(values, name) ? String(values[name]) : token);
}

// 站点名称、文章标签等内容没有语言包条目时保留原文。
export function keyFor(value: string): Key | undefined {
    return Object.hasOwn(zh, value) ? value as Key : undefined;
}

export function searchTerms(value: string) {
    const key = keyFor(value);
    return key ? [zh[key], en[key]] : [value];
}

const tagKeys = new Map(
    (Object.keys(zh) as Key[]).filter(key => key.startsWith("tag.")).map(key => [zh[key], key])
);
export const tagKey = (tag: string) => tagKeys.get(tag) ?? tag;

export function translatedAttribute(attr: "aria-label" | "placeholder" | "title" | "alt" | "content", key: Key, values?: Values) {
    return {
        [attr]: t(key, values, "zh-CN"),
        ["data-en-" + attr]: t(key, values, "en"),
    };
}
