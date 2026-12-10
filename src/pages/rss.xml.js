// 导入 Astro 的 RSS 插件，用于生成 RSS feed
import rss from "@astrojs/rss";

// 导入 Content Collections API，用于获取博客文章集合
import { getCollection } from "astro:content";

/**
 * 生成 RSS feed
 * Astro 会在访问 /rss.xml 时调用这个函数
 */
export const GET = async ({ site }) => {
    // 1️⃣ 获取 blog 集合中的所有文章
    //    过滤掉草稿文章 (draft: true)
    const posts = await getCollection("blog", (post) => !post.data.draft);

    // 2️⃣ 按发布日期降序排列（最新文章在前）
    //    slice(0, 10) 只取最新 10 篇文章
    const sortedPosts = posts
        .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime())
        .slice(0, 10);

    // 3️⃣ 返回生成的 RSS feed
    //    必填字段：title, description, site, items
    return rss({
        title: "我的博客", // RSS 标题
        description: "我的个人博客 RSS Feed", // RSS 描述
        site: site ?? new URL("http://localhost:4321"),
        items: sortedPosts.map((post) => ({
            title: post.data.title, // 文章标题
            pubDate: post.data.pubDate, // 文章发布日期 (Date 对象)
            link: `/blog/${post.slug}/`, // 文章链接 (slug 用于生成 URL)
            description: post.data.description, // 文章描述，可用于 RSS 内容摘要
        })),
    });
};
