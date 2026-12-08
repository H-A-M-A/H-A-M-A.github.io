import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import {
  DEFAULT_HERO_ALT,
  DEFAULT_HERO_PUBLIC_ID,
  DEFAULT_HERO_VERSION
} from './lib/cloudinary'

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
    videoLayout: z.enum(['landscape', 'portrait']).optional(),
    image: z.string().optional(),
    banner: z.string().optional(),
    gradedImage: z.string().optional(),
    ungradedImage: z.string().optional(),
    cardLayout: z.enum(['vertical', 'horizontal']).optional()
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
    heroImagePublicId: z.string().default(DEFAULT_HERO_PUBLIC_ID),
    heroImageVersion: z.string().default(DEFAULT_HERO_VERSION),
    heroImageAlt: z.string().default(DEFAULT_HERO_ALT),
    workHeading: z.string().default('Selected work'),
    aboutHeading: z.string().default('About'),
    contactHeading: z.string().default('Contact'),
    contactBlurb: z.string(),
    contactEmail: z.email(),
    resumeHref: z.string().default('/hany-mansour-resume.pdf'),
    resumeLabel: z.string().default('View resume')
  })
})

export const collections = {
  projects,
  pages
}
