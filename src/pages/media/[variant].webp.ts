import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { backgroundSources } from "../../utils/backgrounds";

export const getStaticPaths = (() =>
    (["SH", "BG"] as const).flatMap(name =>
        Object.values(backgroundSources(name)).flat().map(({ id, width, height }) => ({
            params: { variant: id }, props: { name, width, height },
        }))
    )) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props: { name, width, height } }) => {
    const image = await sharp(`public/images/${name}.jpg`)
        .resize({ width, height, fit: "cover", position: name === "SH" ? "right" : "centre", withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer();
    return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
