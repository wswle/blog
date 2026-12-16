export type Locale = "zh-CN" | "en";
export type Values = Record<string, string | number>;
export const storageKey = "iamwle:language";

export function locale(): Locale {
    return typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "zh-CN";
}

export function formatMessage(template: string, values: Values = {}) {
    return template.replace(/\{(\w+)\}/g, (token, name) =>
        Object.hasOwn(values, name) ? String(values[name]) : token);
}

export function createClientTranslator<K extends string>(element: HTMLElement | null) {
    const messages = JSON.parse(element?.dataset.messages ?? '{"zh-CN":{},"en":{}}') as Record<Locale, Partial<Record<K, string>>>;
    return (key: K, values: Values = {}, lang = locale()) =>
        formatMessage(messages[lang]?.[key] ?? "", values);
}
