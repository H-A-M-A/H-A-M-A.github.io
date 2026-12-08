/**
 * Click-to-play YouTube facade.
 * Swaps a thumbnail + play button for an autoplaying iframe on user intent.
 */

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
