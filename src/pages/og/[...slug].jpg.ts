import type { APIRoute, GetStaticPaths } from "astro";
import { openSync, type Font } from "fontkit";
import sharp from "sharp";
import { getPosts, formatDate } from "../../utils/blog";
import { siteConfig } from "../../config/site";

export const getStaticPaths = (async () => [
    { params: { slug: "default" }, props: { title: siteConfig.description, date: siteConfig.greeting } },
    ...(await getPosts()).filter(post => !post.data.heroImage).map(({ slug, data }) => ({
        params: { slug }, props: { title: data.title, date: formatDate(data.pubDate) },
    })),
]) satisfies GetStaticPaths;

// 将文字转为路径，让没有安装中文字体的构建机也能输出同样的封面。
const chinese = openSync("node_modules/@fontsource/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff2") as Font;
const latin = openSync("node_modules/@fontsource/chewy/files/chewy-latin-400-normal.woff2") as Font;
const coverWidth = 1200;
const coverHeight = 630;

function svg(content: string) {
    return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${coverWidth}" height="${coverHeight}">${content}</svg>`);
}

// 同一次构建只解码一次底图。遮罩和署名一起缓存，后续封面只绘制标题和日期。
function prepareBackground() {
    const fixed = svg(`
        <rect width="100%" height="100%" fill="#09090b" fill-opacity="0.68"/>
        ${lettering(siteConfig.author, 123, 64, "#ff8dd8")}
    `);
    return sharp("public/images/BG.jpg").resize(coverWidth, coverHeight)
        .composite([{ input: fixed }])
        .raw().toBuffer({ resolveWithObject: true });
}
let background: ReturnType<typeof prepareBackground> | undefined;

function glyphMetrics(character: string, size: number) {
    const point = character.codePointAt(0)!;
    const font = latin.hasGlyphForCodePoint(point) ? latin : chinese;
    const glyph = font.glyphForCodePoint(point);
    const scale = size / font.unitsPerEm;
    return { glyph, scale, advance: glyph.advanceWidth * scale };
}

function measureText(text: string, size: number) {
    let width = 0;
    for (const character of text) width += glyphMetrics(character, size).advance;
    return width;
}

function wrapLines(text: string, size: number, maxWidth: number, maxLines: number) {
    const tokens = text.match(/[A-Za-z0-9._-]+|\s+|./gu) ?? [];
    const lines: string[] = [];
    let current = "";
    let currentWidth = 0;
    let truncated = false;

    const pushCharByChar = (token: string) => {
        for (const char of token) {
            const w = glyphMetrics(char, size).advance;
            if (current && currentWidth + w > maxWidth) {
                lines.push(current.trimEnd());
                if (lines.length >= maxLines) {
                    truncated = true;
                    return false;
                }
                current = "";
                currentWidth = 0;
            }
            if (!current && /^\s$/.test(char)) continue;
            current += char;
            currentWidth += w;
        }
        return true;
    };

    for (const token of tokens) {
        if (!current && /^\s+$/.test(token)) continue;
        const width = measureText(token, size);
        if (currentWidth + width <= maxWidth) {
            current += token;
            currentWidth += width;
            continue;
        }
        if (current) {
            lines.push(current.trimEnd());
            if (lines.length >= maxLines) {
                truncated = true;
                current = "";
                break;
            }
            current = "";
            currentWidth = 0;
            if (/^\s+$/.test(token)) continue;
        }
        if (width <= maxWidth) {
            current = token;
            currentWidth = width;
        } else if (!pushCharByChar(token)) {
            current = "";
            break;
        }
    }
    if (current && lines.length < maxLines) lines.push(current.trimEnd());

    if (truncated && lines.length) {
        const ellipsis = "…";
        const ellipsisWidth = measureText(ellipsis, size);
        let last = lines[lines.length - 1];
        while (last && measureText(last, size) + ellipsisWidth > maxWidth) {
            last = [...last].slice(0, -1).join("").trimEnd();
        }
        lines[lines.length - 1] = last + ellipsis;
    }
    return lines;
}

function lettering(text: string, baseline: number, size: number, color: string, maxLines = 1) {
    const startX = 84;
    const maxWidth = 1116 - startX;
    const lines = wrapLines(text, size, maxWidth, maxLines);
    let paths = "";
    lines.forEach((line, index) => {
        let x = startX;
        const y = baseline + index * size * 1.3;
        for (const character of line) {
            const { glyph, scale, advance } = glyphMetrics(character, size);
            const d = glyph.path.toSVG();
            if (d) {
                paths += `<path transform="translate(${x} ${y}) scale(${scale} ${-scale})" d="${d}" />`;
            }
            x += advance;
        }
    });
    return `<g fill="${color}">${paths}</g>`;
}

export const GET: APIRoute = async ({ props: { title, date } }) => {
    background ??= prepareBackground();
    const overlay = svg(`
        ${lettering(title, 266, 64, "#ffffff", 3)}
        ${lettering(date, 551, 32, "#e4e4e7")}
    `);
    const { data, info } = await background;
    const jpeg = await sharp(data, { raw: info })
        .composite([{ input: overlay }])
        .jpeg({ quality: 86 })
        .toBuffer();
    return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } });
};
