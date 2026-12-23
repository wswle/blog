import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import tailwind from "@astrojs/tailwind";
import sitemap from "@astrojs/sitemap";
import siteAssets from "./scripts/site-assets.mjs";

// 让正式链接在本地构建、Cloudflare 和预览分支上保持一致。
const site = new URL(process.env.PUBLIC_SITE_URL || "https://www.iamwle.top").origin;

export default defineConfig({
    site,
    vite: {
        build: {
            // 文章页共用同一份样式，即使小于 4 KB 也避免逐篇内联。
            assetsInlineLimit(filename, content) {
                if (filename.endsWith(".css") && content.includes(".article-glass")) return false;
            },
        },
    },
    integrations: [
        siteAssets,
        mdx(),
        tailwind({ applyBaseStyles: false }),
        sitemap({ filter: page => !/^\/(?:404(?:\.html)?|homepage)\/?$/.test(new URL(page).pathname) }),
    ],
});
