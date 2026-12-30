import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    pubDate: z.coerce.date(),
    categories: z.array(z.enum(['创作存档', '开发日志', '卡鱼的碎碎念'])),
    tags: z.array(z.string()).default([]),
    cover: z.string().optional(),
    coverAlt: z.string().optional(),
    portraitCover: z.string().optional(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    description: z.string(),
    category: z.string().optional(),
    year: z.number(),
    status: z.string(),
    poster: z.string(),
    posterAlt: z.string(),
  }),
});

const archiveSlot = z.object({ project: z.string(), order: z.number() });
const archives = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/archives' }),
  schema: z.discriminatedUnion('placeholder', [
    archiveSlot.extend({ placeholder: z.literal(true) }),
    archiveSlot.extend({
      placeholder: z.literal(false).optional(),
      title: z.string(),
      kind: z.string(),
      image: z.string(),
      imageAlt: z.string(),
      summary: z.string(),
    }),
  ]),
});

export const collections = { blog, projects, archives };
