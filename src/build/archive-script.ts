import { build } from "esbuild";

// 归档页在卡片解析后同步恢复筛选和页码，避免先显示第一页。
let productionScript: Promise<string> | undefined;
export function buildArchiveScript() {
    if (import.meta.env.PROD) return productionScript ??= bundle();
    return bundle();
}

async function bundle() {
    const { outputFiles } = await build({
        entryPoints: ["src/scripts/blog-archive.ts"],
        bundle: true,
        write: false,
        minify: import.meta.env.PROD,
        target: "es2020",
    });
    return outputFiles[0].text.trim();
}
