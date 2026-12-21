import type { APIRoute, GetStaticPaths } from "astro";
import { openSync, type Font } from "fontkit";
import sharp from "sharp";
import { getPosts, formatDate } from "../../utils/blog";
import { siteConfig } from "../../config/site";
import { articleCard, coverSize, pageCards } from "../../utils/share";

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

// 使用字体路径，构建机无需安装系统字体。
const chinese = openSync("node_modules/@fontsource/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff2") as Font;
const latin = openSync("node_modules/@fontsource/chewy/files/chewy-latin-400-normal.woff2") as Font;
const { width, height } = coverSize;
const left = 72;
const textWidth = 672;

function svg(content: string) {
    return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${content}</svg>`);
}

// 保留右侧人物原图，在左侧给标题留出深色区域。整批封面复用同一张底图。
function prepareBackground() {
    const fixed = svg(`
        <defs>
            <linearGradient id="ink">
                <stop stop-color="#111121" />
                <stop offset=".35" stop-color="#121325" stop-opacity=".99" />
                <stop offset=".55" stop-color="#15152a" stop-opacity=".93" />
                <stop offset=".65" stop-color="#19172a" stop-opacity=".42" />
                <stop offset=".79" stop-color="#19172a" stop-opacity="0" />
            </linearGradient>
            <radialGradient id="violet" cx=".13" cy="0" r=".59">
                <stop stop-color="#9255dd" stop-opacity=".28" />
                <stop offset="1" stop-color="#9255dd" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="rose" cx=".34" cy="1.2" r=".48">
                <stop stop-color="#f852a6" stop-opacity=".24" />
                <stop offset="1" stop-color="#f852a6" stop-opacity="0" />
            </radialGradient>
            <linearGradient id="accent">
                <stop stop-color="#bd81ff" /><stop offset="1" stop-color="#ff82c5" />
            </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#ink)" />
        <rect width="100%" height="100%" fill="url(#violet)" />
        <rect width="100%" height="100%" fill="url(#rose)" />
        <path fill="url(#accent)" d="M90 63 Q92 81 108 83 Q92 85 90 103 Q88 85 72 83 Q88 81 90 63Z"/>
        <path fill="#ffc9ec" d="M109 57 Q110 65 117 66 Q110 67 109 75 Q108 67 101 66 Q108 65 109 57Z"/>
        <rect x="${left}" y="529" width="58" height="6" rx="3" fill="url(#accent)" />
    `);
    return sharp("public/images/BG.jpg")
        .resize(2160, 1134)
        .extract({ left: 180, top: 25, width, height })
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

// 优先在标点处分行，兼顾两行长度。英文单词、引号和尾部标点跟随相邻文字。
function titleLayout(title: string) {
    const text = title.trim().replace(/\s+/gu, " ");
    const maxSize = 78;
    if (measureText(text, maxSize) <= textWidth) return { lines: [text], size: maxSize };
    const tokens = text.match(/[「『“（《]*(?:[A-Za-z0-9._-]+|.)[。，、：？！；」』”）》,.!?]*/gu) ?? [];
    let bestScore = Infinity;
    let size = 0;
    let before = 0;
    const total = measureText(text, 1);
    const space = measureText(" ", 1);
    let split = 0;
    for (let i = 1; i < tokens.length; i++) {
        const previous = tokens[i - 1];
        before += measureText(previous, 1);
        if (previous === " ") continue;
        const after = total - before - (tokens[i] === " " ? space : 0);
        const fit = Math.min(maxSize, Math.floor(textWidth / Math.max(before, after)));
        if (fit < 52) continue;
        const score = Math.abs(before - after) - (/[，：。？！]$/.test(previous) ? 4 : 0);
        if (score < bestScore) {
            bestScore = score;
            size = fit;
            split = i;
        }
    }
    if (split) return { lines: [tokens.slice(0, split).join(""), tokens.slice(split).join("").trimStart()], size };

    // 极长标题最多占三行，超长的连续字符也不能进入插画区域。
    size = 52;
    const lines: string[] = [];
    let line = "";
    for (const token of tokens) {
        const parts = measureText(token, size) > textWidth ? [...token] : [token];
        for (const part of parts) {
            if (measureText(line + part, size) > textWidth) {
                if (lines.length === 2) {
                    const chars = [...line.trimEnd()];
                    while (measureText(chars.join("") + "…", size) > textWidth) chars.pop();
                    return { lines: [...lines, chars.join("") + "…"], size };
                }
                lines.push(line.trimEnd());
                line = "";
            }
            line += line ? part : part.trimStart();
        }
    }
    return { lines: [...lines, line], size };
}

function lettering(text: string, x: number, y: number, size: number, color: string) {
    let paths = "";
    for (const character of text) {
        const { glyph, scale, advance } = glyphMetrics(character, size);
        const d = glyph.path.toSVG();
        if (d) paths += `<path transform="translate(${x} ${y}) scale(${scale} ${-scale})" d="${d}"/>`;
        x += advance;
    }
    return `<g fill="${color}">${paths}</g>`;
}

export const GET: APIRoute = async ({ props: { title, caption }, site }) => {
    background ??= prepareBackground();
    const { lines, size } = titleLayout(title);
    const baseline = height / 2 + size * .34 - (lines.length - 1) * size * .66;
    const signature = caption ? siteConfig.author : site?.hostname.replace(/^www\./, "") || siteConfig.author;
    const overlay = svg(`
        ${lettering(signature, 126, 104, 54, "#ff9bdb")}
        ${lines.map((line, index) => lettering(line, left, baseline + index * size * 1.32, size,
            index === 0 ? "#ffffff" : "#ffbde4")).join("")}
        ${lettering(caption || siteConfig.greeting, 153, 544, 34, "#e4dfef")}
    `);
    const { data, info } = await background;
    const jpeg = await sharp(data, { raw: info })
        .composite([{ input: overlay }])
        .jpeg({ quality: 88, chromaSubsampling: "4:4:4" })
        .toBuffer();
    return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } });
};
