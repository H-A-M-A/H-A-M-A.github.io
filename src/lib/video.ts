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

/**
 * Build a YouTube thumbnail URL for a video ID.
 * Prefer `hq` for Shorts; `max` for landscape.
 */
export function getYouTubeThumbnailUrl (
  id: string,
  quality: 'hq' | 'max' = 'hq'
): string {
  const file = quality === 'max' ? 'maxresdefault.jpg' : 'hqdefault.jpg'
  return `https://i.ytimg.com/vi/${id}/${file}`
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
