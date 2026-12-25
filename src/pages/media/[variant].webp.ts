import type { APIRoute, GetStaticPaths } from "astro";
import { renderBackground, type BackgroundSize } from "../../build/background";
import { backgroundSources } from "../../utils/backgrounds";

export const getStaticPaths = (() =>
    Object.values(backgroundSources).flat().map(({ id, width, height }) => ({
        params: { variant: id }, props: { width, height },
    }))) satisfies GetStaticPaths;

export const GET: APIRoute<BackgroundSize> = async ({ props }) => {
    const image = await renderBackground(props);
    return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
