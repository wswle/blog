import zh from "./zh-CN";
import en from "./en";
import { formatMessage, locale, storageKey, type Locale, type Values } from "./runtime";

export { formatMessage, locale, storageKey, type Locale, type Values };
export const packs = { "zh-CN": zh, en };
export type Key = keyof typeof zh;

export function t(key: Key, values: Values = {}, lang = locale()) {
    return formatMessage(packs[lang][key], values);
}

export function clientMessages<K extends Key>(keys: readonly K[]) {
    const pick = (lang: Locale) => Object.fromEntries(keys.map(key => [key, packs[lang][key]])) as Record<K, string>;
    return JSON.stringify({ "zh-CN": pick("zh-CN"), en: pick("en") });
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
