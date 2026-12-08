export interface VideoEmbedOptions {
  autoplay?: boolean
  rel?: boolean
}

/**
 * Extract a YouTube video ID from watch, short, embed, or youtu.be URLs.
 * Returns null when the URL is not a recognized YouTube link.
 */
export function getYouTubeVideoId (url: string): string | null {
  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, '')

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      return id || null
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const watchId = parsed.searchParams.get('v')
      if (watchId) return watchId

      const pathMatch = parsed.pathname.match(
        /^\/(?:shorts|embed|live)\/([^/]+)/
      )
      if (pathMatch) return pathMatch[1]

      return null
    }

    return null
  } catch {
    return null
  }
}

function youtubeThumb (id: string, file: string): string {
  return `https://i.ytimg.com/vi/${id}/${file}`
}

/** Official custom thumb first; portrait adds oar2 before low-res always-on fallbacks. */
const LANDSCAPE_THUMB_FILES = [
  'maxresdefault.jpg',
  'hq720.jpg',
  'sddefault.jpg',
  'hqdefault.jpg'
] as const

const PORTRAIT_THUMB_FILES = [
  'maxresdefault.jpg',
  'hq720.jpg',
  'oar2.jpg',
  'sddefault.jpg',
  'hqdefault.jpg'
] as const

export function getYouTubePortraitThumbnailUrls (id: string): string[] {
  return PORTRAIT_THUMB_FILES.map((file) => youtubeThumb(id, file))
}

export function getYouTubeLandscapeThumbnailUrls (id: string): string[] {
  return LANDSCAPE_THUMB_FILES.map((file) => youtubeThumb(id, file))
}

export function getYouTubeThumbnailUrls (
  id: string,
  layout: 'landscape' | 'portrait'
): string[] {
  return layout === 'portrait'
    ? getYouTubePortraitThumbnailUrls(id)
    : getYouTubeLandscapeThumbnailUrls(id)
}

export function getYouTubeThumbnailDimensions (
  layout: 'landscape' | 'portrait'
): { width: number, height: number } {
  return layout === 'portrait'
    ? { width: 1080, height: 1920 }
    : { width: 1280, height: 720 }
}

/**
 * Build a YouTube thumbnail URL for a video ID.
 * Prefer official maxres; use `hq` only when explicitly requested.
 */
export function getYouTubeThumbnailUrl (
  id: string,
  quality: 'hq' | 'max' | 'portrait' = 'hq'
): string {
  if (quality === 'hq') return youtubeThumb(id, 'hqdefault.jpg')
  return getYouTubeThumbnailUrls(
    id,
    quality === 'portrait' ? 'portrait' : 'landscape'
  )[0]
}

function withEmbedParams (base: string, options?: VideoEmbedOptions): string {
  if (!options) return base

  const params = new URLSearchParams()
  if (options.autoplay) {
    params.set('autoplay', '1')
    params.set('playsinline', '1')
  }
  if (options.rel === false) params.set('rel', '0')

  const query = params.toString()
  return query ? `${base}?${query}` : base
}

/**
 * Convert a YouTube or Vimeo watch URL into an embeddable iframe src.
 * Returns null when the URL is not recognized.
 */
export function getVideoEmbedUrl (
  url: string,
  options?: VideoEmbedOptions
): string | null {
  const youtubeId = getYouTubeVideoId(url)
  if (youtubeId) {
    return withEmbedParams(
      `https://www.youtube.com/embed/${youtubeId}`,
      options
    )
  }

  try {
    const parsed = new URL(url)
    if (!parsed.hostname.includes('vimeo.com')) return null

    const id = parsed.pathname.split('/').filter(Boolean).pop()
    if (!id) return null
    return withEmbedParams(`https://player.vimeo.com/video/${id}`, options)
  } catch {
    return null
  }
}

/** True when the URL path is a YouTube Shorts link. */
export function isYouTubeShortsUrl (url: string): boolean {
  try {
    return new URL(url).pathname.includes('/shorts/')
  } catch {
    return false
  }
}
