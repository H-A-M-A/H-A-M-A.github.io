/**
 * Click-to-play YouTube facade.
 * Swaps a thumbnail + play button for an autoplaying iframe on user intent.
 * Advances through thumbnail fallbacks when a preferred size 404s.
 */

function parseThumbnailFallbacks (raw: string | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is string => typeof entry === 'string')
      : []
  } catch {
    return []
  }
}

function initThumbnailFallbacks (img: HTMLImageElement): void {
  const fallbacks = parseThumbnailFallbacks(img.dataset.thumbnailFallbacks)
  if (fallbacks.length === 0) return

  let index = 0

  const onError = (): void => {
    if (index >= fallbacks.length) {
      img.removeEventListener('error', onError)
      return
    }
    const next = fallbacks[index]
    index += 1
    img.src = next
  }

  img.addEventListener('error', onError)

  // Cached 404s may not re-fire error after the listener is attached.
  if (img.complete && img.naturalWidth === 0) {
    onError()
  }
}

function activateFacade (root: HTMLElement): void {
  if (root.dataset.playing === 'true') return

  const embedUrl = root.dataset.embedUrl
  const title = root.dataset.videoTitle || 'YouTube video'
  const media = root.querySelector<HTMLElement>('[data-youtube-facade-media]')
  if (!embedUrl || !media) return

  const iframe = document.createElement('iframe')
  iframe.src = embedUrl
  iframe.title = title
  iframe.className = 'absolute inset-0 h-full w-full border-0'
  iframe.setAttribute(
    'allow',
    'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
  )
  iframe.setAttribute('allowfullscreen', '')
  iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')

  root.querySelector('[data-youtube-facade-trigger]')?.remove()
  media.appendChild(iframe)

  root.dataset.playing = 'true'

  const status = root.querySelector<HTMLElement>('[data-youtube-facade-status]')
  if (status) status.textContent = `Playing: ${title}`

  iframe.focus?.()
}

function initYouTubeFacade (root: HTMLElement): void {
  if (root.dataset.youtubeFacadeInitialized === 'true') return
  root.dataset.youtubeFacadeInitialized = 'true'

  const thumb = root.querySelector<HTMLImageElement>('[data-youtube-facade-thumb]')
  if (thumb) initThumbnailFallbacks(thumb)

  const trigger = root.querySelector<HTMLElement>('[data-youtube-facade-trigger]')
  if (!trigger) return

  trigger.addEventListener('click', () => {
    activateFacade(root)
  })
}

function boot (): void {
  document
    .querySelectorAll<HTMLElement>('[data-youtube-facade]')
    .forEach(initYouTubeFacade)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot)
} else {
  boot()
}

export {}
