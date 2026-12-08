/**
 * Cloudinary delivery URLs for hero and project imagery.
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

/** Homepage showcase (hero + work cards). */
export const CLOUDINARY_QUALITY_HOMEPAGE = 'q_auto:best'
/** Project detail and other secondary surfaces. */
export const CLOUDINARY_QUALITY_DEFAULT = 'q_auto'

export type CloudinaryQuality =
  | typeof CLOUDINARY_QUALITY_HOMEPAGE
  | typeof CLOUDINARY_QUALITY_DEFAULT

type ImageFormat = 'jpg' | 'webp'

export interface CloudinaryAssetRef {
  cloudName: string
  version: string
  publicId: string
}

export interface ScaledImageSources {
  webpSrcSet: string
  jpgSrcSet: string
  fallbackUrl: string
}

export type HeroImageSources = ScaledImageSources

/** Hero: mobile pan (~2× viewport) through desktop full-bleed. */
export const HERO_WIDTHS = [960, 1280, 1600, 1920, 2400, 2880] as const
/** Vertical cards: up to source width 1252 (c_limit never upscales). */
export const CARD_VERTICAL_WIDTHS = [400, 560, 800, 1120, 1252] as const
/** Horizontal cards: jump 1600→3584 so DPR=2 with sizes≈1152px takes the master. */
export const CARD_HORIZONTAL_WIDTHS = [640, 896, 1152, 1600, 3584] as const
export const BANNER_WIDTHS = [480, 768, 896, 1280, 1792] as const

export const CARD_VERTICAL_SIZES = '(max-width: 768px) 100vw, 50vw'
export const CARD_HORIZONTAL_SIZES = '(max-width: 768px) 100vw, 1152px'
export const BANNER_SIZES = '(max-width: 896px) 100vw, 896px'

const HERO_FALLBACK_WIDTH = 1920
export const CARD_VERTICAL_FALLBACK_WIDTH = 1252
export const CARD_HORIZONTAL_FALLBACK_WIDTH = 3584
export const BANNER_FALLBACK_WIDTH = 1280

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

/**
 * Parse a Cloudinary delivery URL into cloud, version, and public ID.
 * Strips signatures and existing transform segments.
 */
export function parseCloudinaryUrl (url: string): CloudinaryAssetRef | null {
  try {
    const parsed = new URL(url)
    if (parsed.hostname !== 'res.cloudinary.com') return null

    const parts = parsed.pathname.split('/').filter(Boolean)
    // Expected: /{cloud}/image/upload/[s--sig--/][transforms/]v{version}/{publicId...}
    if (parts.length < 4) return null
    if (parts[1] !== 'image' || parts[2] !== 'upload') return null

    const cloudName = parts[0]
    let index = 3

    if (parts[index]?.startsWith('s--') && parts[index]?.endsWith('--')) {
      index += 1
    }

    // Skip transform segments until we hit v{digits}
    while (index < parts.length && !/^v\d+$/.test(parts[index])) {
      index += 1
    }

    if (index >= parts.length || !/^v\d+$/.test(parts[index])) return null

    const version = parts[index].slice(1)
    const publicIdParts = parts.slice(index + 1)
    if (publicIdParts.length === 0) return null

    // Drop file extension from last segment (delivery URLs often end in .jpg)
    const last = publicIdParts[publicIdParts.length - 1]
    const lastWithoutExt = last.replace(/\.(jpe?g|png|webp|avif|gif)$/i, '')
    publicIdParts[publicIdParts.length - 1] = lastWithoutExt

    return {
      cloudName,
      version,
      publicId: publicIdParts.join('/')
    }
  } catch {
    return null
  }
}

function buildUrl (
  publicId: string,
  version: string,
  width: number,
  format: ImageFormat,
  quality: CloudinaryQuality
): string {
  const versionSegment = `v${version.replace(/^v/, '')}`
  // c_limit matches c_scale but never exceeds the original (safe at full-bleed widths).
  const pathToSign =
    `f_${format},${quality},c_limit,w_${Math.round(width)}/${versionSegment}/${publicId}`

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
  format: ImageFormat,
  widths: readonly number[],
  quality: CloudinaryQuality
): string {
  return widths
    .map((width) => `${buildUrl(publicId, version, width, format, quality)} ${width}w`)
    .join(', ')
}

/** Responsive scaled sources (webp + jpg) for a known public ID. */
export function buildScaledSources (
  publicId: string,
  version: string,
  widths: readonly number[],
  quality: CloudinaryQuality = CLOUDINARY_QUALITY_DEFAULT,
  fallbackWidth?: number
): ScaledImageSources {
  const resolvedFallback =
    fallbackWidth ?? widths[Math.min(widths.length - 1, Math.floor(widths.length / 2))] ??
    widths[0]

  return {
    webpSrcSet: buildSrcSet(publicId, version, 'webp', widths, quality),
    jpgSrcSet: buildSrcSet(publicId, version, 'jpg', widths, quality),
    fallbackUrl: buildUrl(publicId, version, resolvedFallback, 'jpg', quality)
  }
}

/**
 * Build responsive sources from a Cloudinary delivery URL.
 * Returns null when the URL is not a Cloudinary asset (passthrough).
 */
export function buildScaledSourcesFromUrl (
  url: string,
  widths: readonly number[],
  quality: CloudinaryQuality = CLOUDINARY_QUALITY_DEFAULT,
  fallbackWidth?: number
): ScaledImageSources | null {
  const asset = parseCloudinaryUrl(url)
  if (!asset) return null
  return buildScaledSources(
    asset.publicId,
    asset.version,
    widths,
    quality,
    fallbackWidth
  )
}

/** Responsive hero sources (webp + jpg), homepage quality. */
export function buildHeroSources (
  publicId: string = DEFAULT_HERO_PUBLIC_ID,
  version: string = DEFAULT_HERO_VERSION
): HeroImageSources {
  return buildScaledSources(
    publicId,
    version,
    HERO_WIDTHS,
    CLOUDINARY_QUALITY_HOMEPAGE,
    HERO_FALLBACK_WIDTH
  )
}

export interface CardDeliveryPreset {
  widths: readonly number[]
  sizes: string
  fallbackWidth: number
}

export function cardDeliveryForLayout (
  layout: 'vertical' | 'horizontal'
): CardDeliveryPreset {
  if (layout === 'horizontal') {
    return {
      widths: CARD_HORIZONTAL_WIDTHS,
      sizes: CARD_HORIZONTAL_SIZES,
      fallbackWidth: CARD_HORIZONTAL_FALLBACK_WIDTH
    }
  }
  return {
    widths: CARD_VERTICAL_WIDTHS,
    sizes: CARD_VERTICAL_SIZES,
    fallbackWidth: CARD_VERTICAL_FALLBACK_WIDTH
  }
}
