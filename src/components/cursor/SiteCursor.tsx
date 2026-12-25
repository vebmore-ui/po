import { useEffect, useRef } from 'react'
import './cursor.css'

/**
 * CUSTOM CURSOR
 *
 * Precision cursor enabled only for (hover: hover) and (pointer: fine).
 * - Automatically detects dark vs. light surfaces under the pointer and
 *   toggles `.on-dark` (white on dark sections, black on light/neon surfaces).
 * - Single rAF loop running only during motion; stops after ~1s stillness.
 * - Hides when the pointer leaves the window / the tab loses focus, and is
 *   restored on the very next pointer movement when you come back.
 */

function checkElementTheme(el: Element | null): boolean | null {
  let curr: Element | null = el

  while (curr && curr !== document.documentElement) {
    if (curr.matches('[data-theme="light"], [data-surface="light"], .light-surface')) {
      return false
    }
    if (curr.matches('[data-theme="dark"], [data-surface="dark"], .dark-surface')) {
      return true
    }

    const bg = window.getComputedStyle(curr).backgroundColor
    const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
    if (match) {
      const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1
      if (alpha > 0.35) {
        const r = Number(match[1])
        const g = Number(match[2])
        const b = Number(match[3])
        const luminance = 0.299 * r + 0.587 * g + 0.114 * b
        return luminance < 130
      }
    }

    curr = curr.parentElement
  }

  return null
}

function isDarkAtPoint(x: number, y: number, primaryTarget: Element | null): boolean {
  const direct = checkElementTheme(primaryTarget)
  if (direct !== null) return direct

  if (typeof document.elementsFromPoint === 'function') {
    const stack = document.elementsFromPoint(x, y)
    for (const el of stack) {
      if (el.classList.contains('cur-root') || el.closest('.cur-root')) continue
      const result = checkElementTheme(el)
      if (result !== null) return result
    }
  }

  return false
}

export default function SiteCursor() {
  const rootRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mqHover = window.matchMedia('(hover: hover) and (pointer: fine)')
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!mqHover.matches || mqMotion.matches) return

    const root = rootRef.current
    const dot = dotRef.current
    const ring = ringRef.current
    if (!root || !dot || !ring) return

    let targetX = 0
    let targetY = 0
    let ringX = 0
    let ringY = 0
    let hasPosition = false // we have received at least one real pointer position
    let visible = false // custom cursor currently shown
    let isMoving = false
    let lastMoveTime = 0
    let rafId = 0
    let isPressed = false
    let lastDarkState = false

    const syncSurface = (el: Element | null) => {
      const nextDark = isDarkAtPoint(targetX, targetY, el)
      if (nextDark !== lastDarkState) {
        lastDarkState = nextDark
        root.classList.toggle('on-dark', nextDark)
      }
    }

    const updateTransforms = () => {
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`
      ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)${
        isPressed ? ' scale(0.88)' : ''
      }`
    }

    const loop = (timestamp: number) => {
      ringX += (targetX - ringX) * 0.18
      ringY += (targetY - ringY) * 0.18

      updateTransforms()

      const dist = Math.hypot(targetX - ringX, targetY - ringY)
      if (timestamp - lastMoveTime > 1000 && dist < 0.2) {
        ringX = targetX
        ringY = targetY
        updateTransforms()
        isMoving = false
        rafId = 0
        return
      }

      rafId = requestAnimationFrame(loop)
    }

    const startLoop = () => {
      lastMoveTime = performance.now()
      if (!isMoving) {
        isMoving = true
        rafId = requestAnimationFrame(loop)
      }
    }

    /* Show the custom cursor (and hide the native one). Safe to call repeatedly. */
    const showCursor = (snapRing: boolean) => {
      if (snapRing) {
        ringX = targetX
        ringY = targetY
        updateTransforms()
      }
      if (visible) return
      visible = true
      document.documentElement.classList.add('has-custom-cursor')
      root.classList.add('is-live')
    }

    /* Hide the custom cursor and give the native cursor back until we return. */
    const hideCursor = () => {
      visible = false
      isPressed = false
      root.classList.remove('is-live', 'is-pressed')
      document.documentElement.classList.remove('has-custom-cursor')
    }

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX
      targetY = e.clientY

      const underPointer =
        (e.target as Element | null) ?? document.elementFromPoint(targetX, targetY)
      syncSurface(underPointer)

      if (!hasPosition) {
        hasPosition = true
        showCursor(true)
      } else if (!visible) {
        // Coming back from another tab / window / browser profile:
        // jump the ring to the pointer so it doesn't fly across the screen.
        showCursor(true)
      }

      startLoop()
    }

    const onScroll = () => {
      if (!hasPosition || !visible) return
      syncSurface(document.elementFromPoint(targetX, targetY))
    }

    const onPointerOver = (e: PointerEvent) => {
      const target = e.target as Element | null
      if (!target) return

      syncSurface(target)

      const navTarget = target.closest('.nav-header')
      if (navTarget && !target.closest('.nav-menu-btn')) {
        root.classList.remove('is-view', 'is-interactive', 'is-text')
        return
      }

      const viewEl = target.closest('[data-cursor="view"]')
      if (viewEl) {
        root.classList.add('is-view')
        root.classList.remove('is-interactive', 'is-text')
        return
      }
      root.classList.remove('is-view')

      const textEl = target.closest(
        'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]',
      )
      if (textEl) {
        root.classList.add('is-text')
        root.classList.remove('is-interactive')
        return
      }
      root.classList.remove('is-text')

      const interactive = target.closest('a, button, [role="button"]')
      if (interactive) {
        root.classList.add('is-interactive')
      } else {
        root.classList.remove('is-interactive')
      }
    }

    const onPointerDown = () => {
      isPressed = true
      root.classList.add('is-pressed')
      startLoop()
    }

    const onPointerUp = () => {
      isPressed = false
      root.classList.remove('is-pressed')
      startLoop()
    }

    /* Pointer left the page (mouse out of the window). */
    const onMouseOut = (e: MouseEvent) => {
      if (e.relatedTarget === null) hideCursor()
    }

    /* Pointer re-entered the page: show again at the reported position. */
    const onMouseOver = (e: MouseEvent) => {
      if (!hasPosition) return
      targetX = e.clientX
      targetY = e.clientY
      syncSurface((e.target as Element | null) ?? document.elementFromPoint(targetX, targetY))
      showCursor(true)
      startLoop()
    }

    /* Tab switch / other window / other Chrome profile / other browser. */
    const onWindowBlur = () => hideCursor()
    const onVisibilityChange = () => {
      if (document.hidden) hideCursor()
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('pointerover', onPointerOver, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    window.addEventListener('pointercancel', onPointerUp, { passive: true })
    document.addEventListener('mouseout', onMouseOut)
    document.addEventListener('mouseover', onMouseOver)
    window.addEventListener('blur', onWindowBlur)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('pointerover', onPointerOver)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      document.removeEventListener('mouseout', onMouseOut)
      document.removeEventListener('mouseover', onMouseOver)
      window.removeEventListener('blur', onWindowBlur)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      document.documentElement.classList.remove('has-custom-cursor')
    }
  }, [])

  return (
    <div ref={rootRef} className="cur-root" aria-hidden="true">
      <div ref={ringRef} className="cur-ring">
        <div className="cur-ticks">
          <span className="cur-tick cur-tick-n" />
          <span className="cur-tick cur-tick-s" />
          <span className="cur-tick cur-tick-e" />
          <span className="cur-tick cur-tick-w" />
        </div>
        <span className="cur-view-label">VIEW</span>
      </div>
      <div ref={dotRef} className="cur-dot" />
    </div>
  )
}