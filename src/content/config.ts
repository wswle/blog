// 导入 Astro Content Collections 的核心函数和 Zod 验证库
import { defineCollection, z } from 'astro:content';

/**
 * 定义博客文章集合 (blog collection)
 * 使用 Astro Content Collections 来管理文章内容，并对 Frontmatter 进行类型验证
 */
const blog = defineCollection({
  type: 'content', // 声明这是一个“内容集合”，通常用于博客、文章等，可生成页面列表
  schema: z.object({ // 使用 Zod 定义 Frontmatter 的类型和验证规则
    title: z.string(), // 文章标题，必填字符串
    description: z.string(), // 文章描述，必填字符串
    shareTitle: z.string().trim().optional(),
    shareDescription: z.string().trim().optional(),
    pubDate: z.coerce.date(), // 发布日期，将字符串自动转换为 Date 对象，必填
    updatedDate: z.coerce.date().optional(), // 更新日期，可选字段，如果有则自动转换为 Date
    heroImage: z.string().optional(), // 封面图片，可选字段
    tags: z.array(z.string().trim()).default([]).transform(tags => [...new Set(tags.filter(Boolean))]),
    draft: z.boolean().default(false), // 草稿状态，可选，默认 false。用于在页面或 RSS 中过滤未发布文章
  }),
});

// 导出集合，使其他文件可以使用，例如获取文章、生成 RSS 或渲染页面
export const collections = { blog };
