import { copyFile, mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { join, matchesGlob } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "astro/markdown";
import { postFiles } from "../src/config/blog.ts";
import subsetFont from "subset-font";

const chinese = "node_modules/@fontsource/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff2";
// 正文字体、页面描述和分享卡片不使用界面手写体。
const nonUiFontKeys = /^\s*"(?:bookmark\.|web\.hint"|share\.|(?:about|blog|site)\.description")/;
const stripJsComments = (source) => source.replace(/\/\*[\s\S]*?\*\/|(^|[^:\\])\/\/.*$/gm, "$1");

function extractTemplateText(astroSource) {
    const body = astroSource.replace(/^---\r?\n[\s\S]*?\r?\n---/, "");
    return body
        .replace(/<script\b[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[\s\S]*?<\/style>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "");
}

export function extractPublishedPostMeta(markdown) {
    const { frontmatter } = parseFrontmatter(markdown, { frontmatter: "preserve" });
    const { title, tags = [], draft } = frontmatter;
    if (draft || !title) return "";
    return [title, ...tags].join("\n");
}

async function interfaceFont(command) {
    const source = await readFile(chinese);
    // 开发时允许即时修改文案。生产环境只保留实际以手写体渲染的界面和已发布文章元数据字形。
    if (command !== "build") return source;
    const files = (await readdir("src", { recursive: true })).map(file => file.replaceAll("\\", "/"));
    const postPattern = join(postFiles.base, postFiles.pattern);
    const chunks = ["年月日"];
    await Promise.all(files.map(async file => {
        const path = join("src", file);
        if (file === "config/blog.ts") return; // 分页参数和旧标签不在界面展示。
        if (file === "i18n/zh-CN.ts") {
            const content = stripJsComments(await readFile(path, "utf8"));
            chunks.push(content.split(/\r?\n/).filter(line => !nonUiFontKeys.test(line)).join("\n"));
        } else if (/^config\/.+\.ts$/.test(file)) {
            chunks.push(stripJsComments(await readFile(path, "utf8")));
        } else if (matchesGlob(path, postPattern)) {
            try {
                chunks.push(extractPublishedPostMeta(await readFile(path, "utf8")));
            } catch (cause) {
                throw new Error(`无法解析 ${path} 的文章元数据`, { cause });
            }
        } else if (file.endsWith(".astro")) {
            chunks.push(extractTemplateText(await readFile(path, "utf8")));
        }
    }));
    const characters = [...new Set(chunks.join("").replace(/[\x00-\x7f]/g, ""))].sort().join("");
    return subsetFont(source, characters, { targetFormat: "woff2" });
}

export default {
    name: "site-assets",
    hooks: {
        "astro:config:setup": async ({ command }) => {
            if (command !== "build" && command !== "dev") return;
            const target = "src/assets/ui.woff2";
            const font = await interfaceFont(command);
            const existing = await readFile(target).catch(() => null);
            if (!existing?.equals(font)) await writeFile(target, font);
        },
        "astro:build:done": async ({ dir }) => {
            const output = fileURLToPath(dir);
            for (const file of await readdir(output, { recursive: true })) {
                if (file.split(/[/\\]/).pop() === ".DS_Store") await unlink(join(output, file));
            }
            const licenses = join(output, "licenses");
            await mkdir(licenses, { recursive: true });
            const packages = [
                "@fontsource/chewy",
                "@fontsource/zcool-kuaile",
                "@fortawesome/free-solid-svg-icons",
                "@fortawesome/free-brands-svg-icons",
            ];
            for (const pkg of packages) {
                const name = pkg.split("/")[1];
                await copyFile(join("node_modules", pkg, pkg.includes("fortawesome") ? "LICENSE.txt" : "LICENSE"), join(licenses, name + ".txt"));
            }
        },
    },
};
