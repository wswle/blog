import { blogConfig } from "../config/blog";
import { getPosts, type Post } from "../utils/blog";

export interface ArchivePage {
    posts: Post[];
    tags: string[];
    total: number;
    page: number;
    pages: number;
}

// 当前页只接收本页文章，所有页面共用完整标签列表和总数。
export async function archivePages(): Promise<ArchivePage[]> {
    const posts = await getPosts();
    const tags = [...new Set(posts.flatMap(post => post.data.tags))].sort((a, b) => a.localeCompare(b, "zh-CN"));
    const { pageSize } = blogConfig;
    const pages = Math.max(1, Math.ceil(posts.length / pageSize));
    return Array.from({ length: pages }, (_, index) => ({
        posts: posts.slice(index * pageSize, (index + 1) * pageSize),
        tags,
        total: posts.length,
        page: index + 1,
        pages,
    }));
}
