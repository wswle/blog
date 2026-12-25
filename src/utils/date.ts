const dateOptions = { dateStyle: "long", timeZone: "Asia/Shanghai" } as const;
const formats = {
    "zh-CN": new Intl.DateTimeFormat("zh-CN", dateOptions),
    en: new Intl.DateTimeFormat("en", dateOptions),
};
export const formatDate = (date: Date, lang: keyof typeof formats = "zh-CN") => formats[lang].format(date);
