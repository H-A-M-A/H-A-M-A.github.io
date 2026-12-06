/**
 * Cloudinary delivery URLs for the hero image.
 *
 * Signed URLs (CLOUDINARY_API_SECRET) are required under Strict transformations.
 * Use explicit f_webp / f_jpg — f_auto resolves to f_avif in modern browsers and
 * strict mode rejects that as an unsigned transform (401).
 */

import { createHash } from 'node:crypto'

export const CLOUDINARY_CLOUD_NAME = 'r66ff'
export const DEFAULT_HERO_PUBLIC_ID = 'hama/hama-header-image_tm3pwz'
export const DEFAULT_HERO_VERSION = '1796538323'
export const DEFAULT_HERO_ALT =
  'Post-production workspace with editing timeline and color grading tools'

type ImageFormat = 'jpg' | 'webp'

export interface HeroImageSources {
  webpSrcSet: string
  jpgSrcSet: string
  fallbackUrl: string
}

/** Widths cover mobile pan (~2× viewport) and desktop full-bleed. */
const HERO_WIDTHS = [960, 1280, 1600, 1920, 2400, 2880] as const
const FALLBACK_WIDTH = 1920

let hasWarnedMissingSecret = false

function getApiSecret (): string | undefined {
  const fromImportMeta = import.meta.env.CLOUDINARY_API_SECRET
  const fromProcess = process.env.CLOUDINARY_API_SECRET
  const secret = (typeof fromImportMeta === 'string' && fromImportMeta) || fromProcess
  return secret && secret.trim() !== '' ? secret.trim() : undefined
}

function signPath (pathToSign: string, apiSecret: string): string {
  const digest = createHash('sha1')
    .update(pathToSign + apiSecret)
    .digest('base64')
  return digest.replace(/\+/g, '-').replace(/\//g, '_').slice(0, 8)
}

function buildUrl (
  publicId: string,
  version: string,
  width: number,
  format: ImageFormat
): string {
  const versionSegment = `v${version.replace(/^v/, '')}`
  const pathToSign = `f_${format},q_auto,c_scale,w_${Math.round(width)}/${versionSegment}/${publicId}`

  const apiSecret = getApiSecret()
  if (!apiSecret && !hasWarnedMissingSecret) {
    hasWarnedMissingSecret = true
    console.warn(
      '[cloudinary] CLOUDINARY_API_SECRET is not set. ' +
      'Strict transforms will 401. Set CLOUDINARY_API_SECRET for signed URLs.'
    )
  }

  const signature = apiSecret ? `s--${signPath(pathToSign, apiSecret)}--/` : ''
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${signature}${pathToSign}`
}

function buildSrcSet (
  publicId: string,
  version: string,
  format: ImageFormat
): string {
  return HERO_WIDTHS
    .map((width) => `${buildUrl(publicId, version, width, format)} ${width}w`)
    .join(', ')
}

/** Responsive hero sources (webp + jpg), full frame scaled by width. */
export function buildHeroSources (
  publicId: string = DEFAULT_HERO_PUBLIC_ID,
  version: string = DEFAULT_HERO_VERSION
): HeroImageSources {
  return {
    webpSrcSet: buildSrcSet(publicId, version, 'webp'),
    jpgSrcSet: buildSrcSet(publicId, version, 'jpg'),
    fallbackUrl: buildUrl(publicId, version, FALLBACK_WIDTH, 'jpg')
  }
}
