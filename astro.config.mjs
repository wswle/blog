import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import tailwind from "@astrojs/tailwind";
import sitemap from "@astrojs/sitemap";
import siteAssets from "./scripts/site-assets.mjs";

const url = process.env.PUBLIC_SITE_URL || process.env.CF_PAGES_URL;
const site = url ? new URL(url).origin : undefined;

export default defineConfig({
    site,
    integrations: [
        siteAssets,
        mdx(),
        tailwind(),
        ...(site ? [sitemap({ filter: page => !/\/404(?:\.html|\/)?$/.test(page) })] : []),
    ],
});
