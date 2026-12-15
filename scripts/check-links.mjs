import { readdirSync, readFileSync } from "node:fs";
import { parse } from "parse5";

const origin = new URL(process.env.PUBLIC_SITE_URL || "https://www.iamwle.top").origin;
const files = new Set(readdirSync("dist", { recursive: true }).map(file => "/" + file.replaceAll("\\", "/")));
const pages = new Map();
const links = [];

function scan(node, file, ids) {
    const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
    if (attrs.id) ids.add(attrs.id);
    const urls = [attrs.href, attrs.src, attrs.poster];
    if (attrs.srcset && !attrs.srcset.startsWith("data:")) {
        for (const entry of attrs.srcset.split(",")) urls.push(entry.trim().split(/\s+/)[0]);
    }
    if (attrs.property === "og:image") urls.push(attrs.content);
    for (const url of urls) if (url) links.push({ file, url });
    for (const child of node.childNodes ?? []) scan(child, file, ids);
}

for (const file of files) {
    if (!file.endsWith(".html")) continue;
    const ids = new Set();
    scan(parse(readFileSync("dist" + file, "utf8")), file, ids);
    pages.set(file, ids);
}

const errors = new Set();
for (const { file, url } of links) {
    const target = new URL(url, origin + file);
    if (target.origin !== origin) continue;
    const path = decodeURIComponent(target.pathname);
    const index = path.replace(/\/?$/, "/index.html");
    const destination = pages.has(index) ? index : path;
    if (!files.has(destination) || (target.hash && pages.has(destination)
        && !pages.get(destination).has(decodeURIComponent(target.hash.slice(1))))) {
        errors.add(file + " → " + url);
    }
}
if (!pages.size) throw new Error("没有构建产物，请先执行 npm run build");
if (errors.size) throw new Error([...errors].join("\n"));
console.log(`已检查 ${pages.size} 个页面的站内链接、锚点和资源路径`);
