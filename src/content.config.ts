// src/content.config.ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
    loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
    schema: z.object({
        title: z.string(),
        description: z.string().optional(),
        date: z.coerce.date(), // <-- La clé magique pour le tri
        heroImage: z.string().optional(),
        author: z.string().optional(),
        categories: z.array(z.string()).optional(),
        category: z.string().optional(),
        isCampaign: z.boolean().optional(),
    }),
});

export const collections = { blog };