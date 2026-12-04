/**
 * Convert a YouTube or Vimeo watch URL into an embeddable iframe src.
 * Returns null when the URL is not recognized.
 */
export function getVideoEmbedUrl (url: string): string | null {
  try {
    const parsed = new URL(url)

    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '')
      return id ? `https://www.youtube.com/embed/${id}` : null
    }

    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v')
      if (id) {
        return `https://www.youtube.com/embed/${id}`
      }
      const embedMatch = parsed.pathname.match(/\/embed\/([^/]+)/)
      if (embedMatch) {
        return `https://www.youtube.com/embed/${embedMatch[1]}`
      }
      return null
    }

    if (parsed.hostname.includes('vimeo.com')) {
      const id = parsed.pathname.split('/').filter(Boolean).pop()
      return id ? `https://player.vimeo.com/video/${id}` : null
    }

    return null
  } catch {
    return null
  }
}
