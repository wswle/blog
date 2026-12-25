// 各入口独立控制篇数，调整归档分页不会改变首页和订阅。
export const blogConfig = {
    homePosts: 6,
    pageSize: 6,
    rssPosts: 10,
    hanPerMinute: 350,
    wordsPerMinute: 220,
};

// 文章集合和界面字体使用同一组源文件。
export const postFiles = { base: "./src/content/blog", pattern: "**/[^_]*.{md,mdx}" };

export const archiveUrl = (page: number) => page === 1 ? "/blog/" : `/blog/page/${page}/`;

// 仅用于兼容旧标签链接，英文键写成小写。
export const mergedTags = new Map<string, string>([
    ["写作", "思考"], ["小说", "思考"], ["writing", "思考"], ["fiction", "思考"],
    ["响应式", "前端"], ["responsive design", "前端"], ["astro", "前端"], ["css", "前端"],
]);
