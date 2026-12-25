import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { postFiles } from "./config/blog";

const blog = defineCollection({
  loader: glob(postFiles),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    shareTitle: z.string().trim().optional(),
    shareDescription: z.string().trim().optional(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    heroImage: z.string().optional(),
    tags: z.array(z.string().trim()).default([]).transform(tags => [...new Set(tags.filter(Boolean))]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
