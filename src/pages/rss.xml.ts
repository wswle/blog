import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { siteConfig } from "../config/site";
import { getPosts } from "../utils/blog";

export const GET: APIRoute = async ({ site, url }) => {
    const posts = await getPosts();
    return rss({
        title: siteConfig.title,
        description: siteConfig.description,
        site: site ?? url.origin,
        customData: `<language>${siteConfig.lang}</language>`,
        items: posts.slice(0, 10).map(({ slug, data }) => ({
            title: data.title,
            pubDate: data.pubDate,
            link: `/blog/${slug}/`,
            description: data.description,
            categories: data.tags,
        })),
    });
};
