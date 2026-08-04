import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    categories: z.array(z.enum(['创作存档', '开发日志', '卡鱼的碎碎念'])),
    tags: z.array(z.string()).default([]),
    cover: z.string(),
    coverAlt: z.string(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    description: z.string(),
    year: z.number(),
    status: z.string(),
    poster: z.string(),
    posterAlt: z.string(),
  }),
});

const archives = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/archives' }),
  schema: z.object({
    title: z.string(),
    project: z.string(),
    kind: z.string(),
    image: z.string(),
    imageAlt: z.string(),
    summary: z.string(),
    order: z.number(),
  }),
});

export const collections = { blog, projects, archives };
