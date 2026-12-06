/**
 * Mobile hero: right-anchored image with horizontal touch/drag pan.
 * No-ops when the viewport is md+ or the image fits without overflow.
 */

const MOBILE_QUERY = '(max-width: 767px)'
const AXIS_THRESHOLD_PX = 8

function clamp (value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function initHeroPan (root: HTMLElement): void {
  if (root.dataset.panInitialized === 'true') return
  root.dataset.panInitialized = 'true'

  const viewportEl = root.querySelector<HTMLElement>('[data-hero-pan-viewport]')
  const trackEl = root.querySelector<HTMLElement>('[data-hero-pan-track]')
  const hint = root.querySelector<HTMLElement>('[data-hero-pan-hint]')
  const img = trackEl?.querySelector('img')

  if (!viewportEl || !trackEl) return

  const viewport = viewportEl
  const track = trackEl
  const mediaQuery = window.matchMedia(MOBILE_QUERY)
  let offsetX = 0
  let pointerId: number | null = null
  let startX = 0
  let startY = 0
  let startOffset = 0
  let axis: 'x' | 'y' | null = null
  let hintHidden = false
  let resizeTimer: ReturnType<typeof setTimeout> | null = null
  let didInitialSnap = false

  function contentWidth (): number {
    if (img && img.offsetWidth > 0) return img.offsetWidth
    return Math.max(track.scrollWidth, track.offsetWidth)
  }

  function minOffset (): number {
    return Math.min(0, viewport.clientWidth - contentWidth())
  }

  function canPan (): boolean {
    return mediaQuery.matches && minOffset() < 0
  }

  function hideHint (): void {
    if (hintHidden || !hint) return
    hintHidden = true
    hint.classList.add('opacity-0')
  }

  function applyOffset (next: number): void {
    offsetX = clamp(next, minOffset(), 0)
    track.style.transform = `translate3d(${offsetX}px, 0, 0)`
  }

  function endPointer (): void {
    if (pointerId != null) {
      try {
        viewport.releasePointerCapture(pointerId)
      } catch {
        // Already released
      }
    }
    pointerId = null
    axis = null
  }

  function resetDesktop (): void {
    endPointer()
    track.style.transform = ''
    offsetX = 0
    didInitialSnap = false
  }

  function sync (): void {
    if (!mediaQuery.matches) {
      resetDesktop()
      return
    }
    if (!didInitialSnap) {
      applyOffset(minOffset())
      didInitialSnap = true
      return
    }
    applyOffset(offsetX)
  }

  function onPointerDown (event: PointerEvent): void {
    if (!canPan() || event.button !== 0) return
    sync()
    pointerId = event.pointerId
    startX = event.clientX
    startY = event.clientY
    startOffset = offsetX
    axis = null
    hideHint()
    viewport.setPointerCapture(event.pointerId)
  }

  function onPointerMove (event: PointerEvent): void {
    if (pointerId !== event.pointerId || !mediaQuery.matches) return

    const deltaX = event.clientX - startX
    const deltaY = event.clientY - startY

    if (axis == null) {
      if (Math.hypot(deltaX, deltaY) < AXIS_THRESHOLD_PX) return
      axis = Math.abs(deltaX) >= Math.abs(deltaY) ? 'x' : 'y'
      if (axis === 'y') {
        endPointer()
        return
      }
    }

    if (axis !== 'x') return
    event.preventDefault()
    applyOffset(startOffset + deltaX)
  }

  function onPointerUp (event: PointerEvent): void {
    if (pointerId !== event.pointerId) return
    endPointer()
  }

  function onResize (): void {
    if (resizeTimer != null) clearTimeout(resizeTimer)
    resizeTimer = setTimeout(sync, 100)
  }

  viewport.addEventListener('pointerdown', onPointerDown)
  viewport.addEventListener('pointermove', onPointerMove, { passive: false })
  viewport.addEventListener('pointerup', onPointerUp)
  viewport.addEventListener('pointercancel', onPointerUp)
  viewport.addEventListener('lostpointercapture', () => {
    pointerId = null
    axis = null
  })
  window.addEventListener('resize', onResize)
  mediaQuery.addEventListener('change', sync)

  if (img) {
    const onReady = (): void => { sync() }
    if (img.complete && img.naturalWidth > 0) {
      onReady()
    } else {
      img.addEventListener('load', onReady, { once: true })
    }
  }

  sync()
}

function boot (): void {
  document.querySelectorAll<HTMLElement>('[data-hero-pan-root]').forEach(initHeroPan)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot)
} else {
  boot()
}
