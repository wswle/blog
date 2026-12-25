import { packs, tagKey, keyFor } from "./index";
import { sites } from "../config/websites";
import { sidebar } from "../config/sidebar";
import { socialLinks } from "../config/social";
import { navLinks } from "../config/site";
import { shortcuts } from "../config/shortcuts";

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(" ");

// 仅在构建时检查已发布内容。草稿和不需要翻译的品牌缩写可直接使用原文。
export function validateTranslations(tags: string[]) {
    const zh: Record<string, string> = packs["zh-CN"];
    const en: Record<string, string> = packs.en;
    const errors = new Set<string>();
    for (const key of new Set([...Object.keys(zh), ...Object.keys(en)])) {
        if (!zh[key]?.trim() || !en[key]?.trim()) errors.add(`缺少中英文文案 ${key}`);
        else if (placeholders(zh[key]) !== placeholders(en[key])) errors.add(`占位符不一致 ${key}`);
    }
    function checkKey(value: string) {
        if (!keyFor(value)) errors.add(`未定义的语言包条目 ${value}`);
    }
    for (const site of sites) {
        checkKey(site.category);
        checkKey(site.description);
        for (const value of [site.name, site.mark]) {
            if (/^(brand|mark)\.|\p{Script=Han}/u.test(value)) checkKey(value);
        }
    }
    for (const key of sidebar.interests) checkKey(key);
    for (const link of socialLinks) {
        if (/^contact\.|\p{Script=Han}/u.test(link.name)) checkKey(link.name);
    }
    for (const link of navLinks) {
        if (/^nav\.|\p{Script=Han}/u.test(link.text)) checkKey(link.text);
    }
    for (const link of shortcuts) checkKey(link.title);
    for (const tag of tags) {
        if (/\p{Script=Han}/u.test(tag) && tagKey(tag) === tag) errors.add(`请补充 tag.* 翻译「${tag}」`);
    }
    if (errors.size) throw new Error([...errors].join("\n"));
}
