/**
 * Mobile hero: right-anchored image with horizontal pointer pan.
 * Vertical page scroll stays native via touch-action: pan-y.
 * No-ops when the viewport is md+ or the image fits without overflow.
 */

const MOBILE_QUERY = '(max-width: 767px)'
const AXIS_THRESHOLD_PX = 10
const DRAG_CLASS = 'hero-pan-dragging'
const RESIZE_DEBOUNCE_MS = 100

type GestureState = 'idle' | 'pending' | 'panX' | 'releasedForScroll'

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
  let gesture: GestureState = 'idle'
  let hintHidden = false
  let resizeTimer: ReturnType<typeof setTimeout> | null = null
  let didInitialSnap = false
  let lastKnownWidth = 0
  let pendingOffset: number | null = null
  let rafId: number | null = null
  let needsSyncAfterGesture = false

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

  function isGestureActive (): boolean {
    return pointerId != null && gesture !== 'releasedForScroll'
  }

  function currentWidth (): number {
    return Math.round(window.visualViewport?.width ?? window.innerWidth)
  }

  function hideHint (): void {
    if (hintHidden || !hint) return
    hintHidden = true
    hint.classList.add('opacity-0')
  }

  function writeOffset (next: number): void {
    offsetX = clamp(next, minOffset(), 0)
    track.style.transform = `translate3d(${offsetX}px, 0, 0)`
  }

  function cancelPendingFrame (): void {
    if (rafId == null) return
    cancelAnimationFrame(rafId)
    rafId = null
  }

  function flushPendingOffset (): void {
    rafId = null
    if (pendingOffset == null) return
    const next = pendingOffset
    pendingOffset = null
    writeOffset(next)
  }

  /** Coalesce transform writes to one paint per frame. */
  function applyOffset (next: number): void {
    pendingOffset = next
    if (rafId != null) return
    rafId = requestAnimationFrame(flushPendingOffset)
  }

  function applyOffsetNow (next: number): void {
    pendingOffset = null
    cancelPendingFrame()
    writeOffset(next)
  }

  function setDragging (isDragging: boolean): void {
    track.classList.toggle(DRAG_CLASS, isDragging)
  }

  function capturePointer (id: number): void {
    try {
      viewport.setPointerCapture(id)
    } catch {
      // Capture can fail if the pointer is no longer active.
    }
  }

  function releaseCapture (id: number | null): void {
    if (id == null || !viewport.hasPointerCapture(id)) return
    try {
      viewport.releasePointerCapture(id)
    } catch {
      // Already released
    }
  }

  function resetGesture (): void {
    const activeId = pointerId
    pointerId = null
    gesture = 'idle'
    setDragging(false)
    releaseCapture(activeId)
    if (pendingOffset != null) flushPendingOffset()
    cancelPendingFrame()
  }

  function finishGesture (): void {
    resetGesture()
    if (!needsSyncAfterGesture) return
    needsSyncAfterGesture = false
    scheduleSync()
  }

  function resetDesktop (): void {
    resetGesture()
    track.style.transform = ''
    offsetX = 0
    didInitialSnap = false
    needsSyncAfterGesture = false
  }

  function sync (): void {
    if (isGestureActive()) {
      needsSyncAfterGesture = true
      return
    }
    if (!mediaQuery.matches) {
      resetDesktop()
      return
    }
    lastKnownWidth = currentWidth()
    if (!didInitialSnap) {
      applyOffsetNow(minOffset())
      didInitialSnap = true
      return
    }
    applyOffsetNow(offsetX)
  }

  function scheduleSync (): void {
    if (resizeTimer != null) clearTimeout(resizeTimer)
    resizeTimer = setTimeout(sync, RESIZE_DEBOUNCE_MS)
  }

  function beginHorizontalPan (event: PointerEvent, deltaX: number): void {
    gesture = 'panX'
    hideHint()
    setDragging(true)
    if (event.cancelable) event.preventDefault()
    applyOffset(startOffset + deltaX)
  }

  function onPointerDown (event: PointerEvent): void {
    if (!event.isPrimary || !canPan() || event.button !== 0) return
    if (pointerId != null) return
    sync()
    pointerId = event.pointerId
    startX = event.clientX
    startY = event.clientY
    startOffset = offsetX
    gesture = 'pending'
    // Viewport is the hit target on mobile, so capture stays on this element.
    capturePointer(event.pointerId)
  }

  function onPointerMove (event: PointerEvent): void {
    if (pointerId !== event.pointerId || !mediaQuery.matches) return
    if (gesture === 'releasedForScroll' || gesture === 'idle') return

    const deltaX = event.clientX - startX
    const deltaY = event.clientY - startY
    const absX = Math.abs(deltaX)
    const absY = Math.abs(deltaY)

    if (gesture === 'pending') {
      if (Math.hypot(deltaX, deltaY) < AXIS_THRESHOLD_PX) return
      // Lock one axis once movement is clear so a diagonal drag cannot stall.
      if (absY > absX) {
        const activeId = pointerId
        gesture = 'releasedForScroll'
        pointerId = null
        releaseCapture(activeId)
        return
      }
      beginHorizontalPan(event, deltaX)
      return
    }

    if (gesture !== 'panX') return
    if (event.cancelable) event.preventDefault()
    applyOffset(startOffset + deltaX)
  }

  function onPointerEnd (event: PointerEvent): void {
    if (gesture === 'releasedForScroll') {
      gesture = 'idle'
      return
    }
    if (pointerId !== event.pointerId) return
    finishGesture()
  }

  function onLostPointerCapture (event: PointerEvent): void {
    // lostpointercapture bubbles; ignore losses that are not this viewport.
    if (event.target !== viewport) return
    if (gesture === 'idle' || gesture === 'releasedForScroll') return
    if (pointerId != null && event.pointerId !== pointerId) return
    finishGesture()
  }

  function onViewportResize (): void {
    if (isGestureActive()) {
      needsSyncAfterGesture = true
      return
    }
    const width = currentWidth()
    // Ignore height-only chrome changes from the mobile toolbar.
    if (width === lastKnownWidth) return
    lastKnownWidth = width
    scheduleSync()
  }

  function onMediaChange (): void {
    if (isGestureActive()) finishGesture()
    sync()
  }

  function onImageReady (): void {
    lastKnownWidth = currentWidth()
    sync()
  }

  viewport.addEventListener('pointerdown', onPointerDown)
  viewport.addEventListener('pointermove', onPointerMove, { passive: false })
  viewport.addEventListener('pointerup', onPointerEnd)
  viewport.addEventListener('pointercancel', onPointerEnd)
  viewport.addEventListener('lostpointercapture', onLostPointerCapture)
  window.addEventListener('resize', onViewportResize)
  mediaQuery.addEventListener('change', onMediaChange)

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onViewportResize)
  }

  if (img) {
    if (img.complete && img.naturalWidth > 0) {
      onImageReady()
    } else {
      img.addEventListener('load', onImageReady, { once: true })
    }
  } else {
    onImageReady()
  }
}

function boot (): void {
  document.querySelectorAll<HTMLElement>('[data-hero-pan-root]').forEach(initHeroPan)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot)
} else {
  boot()
}

export {}
