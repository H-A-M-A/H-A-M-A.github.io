import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
    date: z.coerce.date(),
    featured: z.boolean().default(false),
    client: z.string().optional(),
    role: z.string().optional(),
    video: z.url().optional(),
    image: z.string().optional(),
    banner: z.string().optional()
  })
})

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    heroHeading: z.string(),
    heroTagline: z.string(),
    heroCtaLabel: z.string().default('View work'),
    heroCtaHref: z.string().default('#work'),
    workHeading: z.string().default('Selected work'),
    aboutHeading: z.string().default('About'),
    contactHeading: z.string().default('Contact'),
    contactBlurb: z.string(),
    contactEmail: z.email()
  })
})

export const collections = {
  projects,
  pages
}
