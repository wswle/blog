import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { siteConfig } from "../config/site";
import { blogConfig } from "../config/blog";
import { getPosts, postUrl } from "../utils/blog";

export const GET: APIRoute = async ({ site, url }) => {
    const posts = await getPosts();
    return rss({
        title: siteConfig.title,
        description: siteConfig.description,
        site: site ?? url.origin,
        customData: `<language>${siteConfig.lang}</language>`,
        items: posts.slice(0, blogConfig.rssPosts).map(({ id, data }) => ({
            title: data.title,
            pubDate: data.pubDate,
            link: postUrl(id),
            description: data.description,
            categories: data.tags,
        })),
    });
};
