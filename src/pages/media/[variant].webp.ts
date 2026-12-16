import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { backgroundSources } from "../../utils/backgrounds";

export const getStaticPaths = (() =>
    Object.values(backgroundSources).flat().map(({ id, width, height }) => ({
        params: { variant: id }, props: { width, height },
    }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props: { width, height } }) => {
    const image = await sharp("public/images/BG.jpg")
        .resize({ width, height, fit: "cover", withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer();
    return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
