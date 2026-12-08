/**
 * Diagonal before/after grade compare.
 * Updates only --split via rAF; touch-action is scoped to each compare root.
 * prefers-reduced-motion: pin the center split and skip pointer drag.
 */

const RESIZE_DEBOUNCE_MS = 100
const KEY_STEP_RATIO = 0.04
const INV_SQRT2 = Math.SQRT1_2
/** Unit normal along CSS 135deg gradient (screen: x right, y down). */
const NORMAL_X = INV_SQRT2
const NORMAL_Y = INV_SQRT2
const REDUCE_MOTION = '(prefers-reduced-motion: reduce)'
const DRAG_CLASS = 'is-dragging'

function clamp (value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function initGradeCompare (root: HTMLElement): void {
  if (root.dataset.gradeCompareInitialized === 'true') return
  root.dataset.gradeCompareInitialized = 'true'

  const sliderEl = root.querySelector<HTMLElement>('[data-grade-compare-slider]')
  if (!sliderEl) return
  // Local binding so nested handlers see a definite HTMLElement.
  const slider: HTMLElement = sliderEl

  const reduceMotion = window.matchMedia(REDUCE_MOTION)
  let maxSplit = 0
  let split = 0
  let pointerId: number | null = null
  let centerX = 0
  let centerY = 0
  let resizeTimer: ReturnType<typeof setTimeout> | null = null
  let pendingSplit: number | null = null
  let rafId: number | null = null
  let dragging = false

  function refreshGeometry (): void {
    const rect = root.getBoundingClientRect()
    centerX = rect.left + rect.width / 2
    centerY = rect.top + rect.height / 2
    // Half-length of a 135deg gradient axis across the box.
    maxSplit = (rect.width + rect.height) * INV_SQRT2 * 0.5
  }

  function valueNow (): number {
    if (maxSplit <= 0) return 50
    return Math.round(((split + maxSplit) / (2 * maxSplit)) * 100)
  }

  function valueText (now: number): string {
    if (now <= 5) return 'Fully ungraded'
    if (now >= 95) return 'Fully graded'
    if (now >= 45 && now <= 55) return 'Equal split between ungraded and graded'
    return `${now}% toward graded`
  }

  function syncAria (): void {
    const now = valueNow()
    slider.setAttribute('aria-valuenow', String(now))
    slider.setAttribute('aria-valuetext', valueText(now))
  }

  function writeSplit (next: number): void {
    split = clamp(next, -maxSplit, maxSplit)
    root.style.setProperty('--split', `${split}px`)
    syncAria()
  }

  function cancelPendingFrame (): void {
    if (rafId == null) return
    cancelAnimationFrame(rafId)
    rafId = null
  }

  function flushPendingSplit (): void {
    rafId = null
    if (pendingSplit == null) return
    const next = pendingSplit
    pendingSplit = null
    writeSplit(next)
  }

  /** Coalesce --split writes to one paint per frame. */
  function applySplit (next: number): void {
    pendingSplit = next
    if (rafId != null) return
    rafId = requestAnimationFrame(flushPendingSplit)
  }

  function applySplitNow (next: number): void {
    pendingSplit = null
    cancelPendingFrame()
    writeSplit(next)
  }

  function setDragging (isDragging: boolean): void {
    dragging = isDragging
    root.classList.toggle(DRAG_CLASS, isDragging)
  }

  function splitFromClient (clientX: number, clientY: number): number {
    return (clientX - centerX) * NORMAL_X + (clientY - centerY) * NORMAL_Y
  }

  function capturePointer (id: number): void {
    try {
      slider.setPointerCapture(id)
    } catch {
      // Capture can fail if the pointer is no longer active.
    }
  }

  function releaseCapture (id: number | null): void {
    if (id == null || !slider.hasPointerCapture(id)) return
    try {
      slider.releasePointerCapture(id)
    } catch {
      // Already released
    }
  }

  function finishPointer (): void {
    const activeId = pointerId
    pointerId = null
    setDragging(false)
    releaseCapture(activeId)
    if (pendingSplit != null) flushPendingSplit()
    cancelPendingFrame()
  }

  function onPointerDown (event: PointerEvent): void {
    if (reduceMotion.matches) return
    if (!event.isPrimary || event.button !== 0 || pointerId != null) return

    refreshGeometry()
    pointerId = event.pointerId
    setDragging(true)
    capturePointer(event.pointerId)
    if (event.cancelable) event.preventDefault()
    event.stopPropagation()
    applySplit(splitFromClient(event.clientX, event.clientY))
  }

  function onPointerMove (event: PointerEvent): void {
    if (pointerId !== event.pointerId || !dragging) return
    if (event.cancelable) event.preventDefault()
    applySplit(splitFromClient(event.clientX, event.clientY))
  }

  function onPointerEnd (event: PointerEvent): void {
    if (pointerId !== event.pointerId) return
    finishPointer()
  }

  function onLostPointerCapture (event: PointerEvent): void {
    // Bubbles; ignore losses that are not this slider.
    if (event.target !== slider) return
    if (pointerId == null || event.pointerId !== pointerId) return
    finishPointer()
  }

  function onKeyDown (event: KeyboardEvent): void {
    if (reduceMotion.matches) return

    const step = Math.max(4, maxSplit * KEY_STEP_RATIO)
    let next = split

    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowUp':
        next = split - step
        break
      case 'ArrowRight':
      case 'ArrowDown':
        next = split + step
        break
      case 'Home':
        next = -maxSplit
        break
      case 'End':
        next = maxSplit
        break
      default:
        return
    }

    event.preventDefault()
    refreshGeometry()
    applySplitNow(next)
  }

  function scheduleGeometry (): void {
    if (resizeTimer != null) clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      refreshGeometry()
      applySplitNow(split)
    }, RESIZE_DEBOUNCE_MS)
  }

  function onReduceMotionChange (): void {
    if (pointerId != null) finishPointer()
    if (reduceMotion.matches) applySplitNow(0)
  }

  refreshGeometry()
  applySplitNow(0)

  slider.addEventListener('pointerdown', onPointerDown)
  slider.addEventListener('pointermove', onPointerMove, { passive: false })
  slider.addEventListener('pointerup', onPointerEnd)
  slider.addEventListener('pointercancel', onPointerEnd)
  slider.addEventListener('lostpointercapture', onLostPointerCapture)
  slider.addEventListener('keydown', onKeyDown)
  reduceMotion.addEventListener('change', onReduceMotionChange)

  const resizeObserver = new ResizeObserver(() => {
    if (dragging) return
    scheduleGeometry()
  })
  resizeObserver.observe(root)
}

function boot (): void {
  document.querySelectorAll<HTMLElement>('[data-grade-compare]').forEach(initGradeCompare)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot)
} else {
  boot()
}

export {}
