// @ts-check
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'

// https://astro.build/config
export default defineConfig({
  site: 'https://h-a-m-a.github.io',
  output: 'static',
  redirects: {
    '/projects/project-1': '/projects/longboard-surfboard-inlay-digital-balinese-art-painting',
    '/projects/project-2': '/projects/why-taksu',
    '/projects/project-3': '/projects/physics-of-noseriding-episode-4-the-coanda-effect'
  },
  vite: {
    plugins: [tailwindcss()]
  }
})
