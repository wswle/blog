import type { CollectionEntry } from "astro:content";
import { siteConfig } from "../config/site";
import { t, type Key } from "../i18n";

export const coverSize = { width: 1200, height: 630 };

export interface ShareCard {
    title: string;
    description: string;
    cover: string;
    image?: string;
    english?: { title?: string; description?: string };
}

function pageCard(cover: string, title: Key, description: Key): ShareCard {
    const values = { author: siteConfig.author };
    return {
        cover,
        title: t(title, values),
        description: t(description, values),
        english: { title: t(title, values, "en"), description: t(description, values, "en") },
    };
}

export const pageCards = {
    home: pageCard("default", "share.home", "share.homeDescription"),
    blog: pageCard("pages/blog", "share.blog", "share.blogDescription"),
    about: pageCard("pages/about", "share.about", "share.aboutDescription"),
};

export function articleCard({ slug, data }: CollectionEntry<"blog">): ShareCard {
    return {
        title: data.shareTitle || data.title,
        description: data.shareDescription || data.description,
        cover: `posts/${slug}`,
        image: data.heroImage,
    };
}
