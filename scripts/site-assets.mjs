import { copyFile, mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const chinese = "node_modules/@fontsource/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff2";

async function interfaceFont(command) {
    const source = await readFile(chinese);
    // 开发时允许即时修改文案。生产环境只保留界面和文章元数据中的字形。
    if (command !== "build") return source;
    const files = await readdir("src", { recursive: true });
    const text = await Promise.all(files.filter(file => /\.(astro|[tj]s|mdx?)$/.test(file)).map(async file => {
        const content = await readFile(join("src", file), "utf8");
        return /\.mdx?$/.test(file) ? content.split(/^---\s*$/m)[1] ?? "" : content;
    }));
    const characters = [...new Set(text.join("").replace(/[\x00-\x7f]/g, ""))].sort().join("");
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
            for (const pkg of ["@fontsource/chewy", "@fontsource/zcool-kuaile", "@fortawesome/free-solid-svg-icons"]) {
                const name = pkg.split("/")[1];
                await copyFile(join("node_modules", pkg, pkg.includes("fortawesome") ? "LICENSE.txt" : "LICENSE"), join(licenses, name + ".txt"));
            }
        },
    },
};
