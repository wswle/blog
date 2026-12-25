import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";

// 分享图和不同尺寸的背景都从原图生成，不重复压缩。
let source: Promise<Buffer> | undefined;
export function getBackgroundSource() {
    if (import.meta.env.DEV) return readFile("public/images/BG.jpg");
    return source ??= readFile("public/images/BG.jpg");
}

let version: string | undefined;
export async function backgroundVersion() {
    if (import.meta.env.PROD && version) return version;
    const image = await getBackgroundSource();
    return version = createHash("sha256").update(image).digest("hex").slice(0, 12);
}

export interface BackgroundSize { width: number; height?: number }

export async function renderBackground({ width, height }: BackgroundSize) {
    return sharp(await getBackgroundSource())
        .resize({ width, height, fit: "cover", withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer();
}
