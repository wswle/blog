import type { APIRoute, GetStaticPaths } from "astro";
import { openSync, type Font } from "fontkit";
import sharp from "sharp";
import { getPosts, formatDate } from "../../utils/blog";
import { siteConfig } from "../../config/site";

export const getStaticPaths = (async () =>
    (await getPosts()).filter(post => !post.data.heroImage).map(({ slug, data }) => ({
        params: { slug }, props: { title: data.title, date: formatDate(data.pubDate) },
    }))) satisfies GetStaticPaths;

// 将文字转为路径，让没有安装中文字体的构建机也能输出同样的封面。
const chinese = openSync("node_modules/@fontsource/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff") as Font;
const latin = openSync("node_modules/@fontsource/chewy/files/chewy-latin-400-normal.woff") as Font;

function lettering(text: string, baseline: number, size: number, color: string, lines = 1) {
    let x = 84;
    let y = baseline;
    let row = 1;
    let paths = "";
    for (const character of text) {
        const point = character.codePointAt(0)!;
        const font = latin.hasGlyphForCodePoint(point) ? latin : chinese;
        const glyph = font.glyphForCodePoint(point);
        const scale = size / font.unitsPerEm;
        const advance = glyph.advanceWidth * scale;
        if (x + advance > 1116) {
            if (++row > lines) break;
            x = 84;
            y += size * 1.3;
        }
        paths += `<path transform="translate(${x} ${y}) scale(${scale} ${-scale})" d="${glyph.path.toSVG()}" />`;
        x += advance;
    }
    return `<g fill="${color}">${paths}</g>`;
}

export const GET: APIRoute = async ({ props: { title, date } }) => {
    const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
        <rect width="1200" height="630" fill="#09090b" fill-opacity="0.68"/>
        ${lettering(siteConfig.author, 123, 64, "#ff8dd8")}
        ${lettering(title, 266, 64, "#ffffff", 3)}
        ${lettering(date, 551, 32, "#e4e4e7")}
    </svg>`);
    const jpeg = await sharp("public/images/BG.jpg")
        .resize(1200, 630).composite([{ input: overlay }]).jpeg({ quality: 86 }).toBuffer();
    return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } });
};
