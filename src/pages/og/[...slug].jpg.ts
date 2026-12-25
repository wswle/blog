import type { APIRoute, GetStaticPaths } from "astro";
import { renderShareCover, type CoverProps } from "../../build/share-cover";
import { getPosts, formatDate } from "../../utils/blog";
import { articleCard, pageCards } from "../../utils/share";

export const getStaticPaths = (async () => [
    ...Object.values(pageCards).map(card => ({
        params: { slug: card.cover }, props: { title: card.title },
    })),
    ...(await getPosts()).filter(post => !post.data.heroImage).map(post => {
        const card = articleCard(post);
        const { tags, pubDate } = post.data;
        const caption = [tags[0], formatDate(pubDate)].filter(Boolean).join("   ·   ");
        return { params: { slug: card.cover }, props: { title: card.title, caption } };
    }),
]) satisfies GetStaticPaths;

export const GET: APIRoute<CoverProps> = async ({ props, site }) => {
    const jpeg = await renderShareCover(props, site?.hostname);
    return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } });
};
