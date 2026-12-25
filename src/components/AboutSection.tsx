import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import VantaBirds from './about/VantaBirds'

/**
 * Motion & framing layer for the About section.
 * - Birds sit inside a single bordered box on the right side with no opening animation.
 * - Only `ABOUT “”` and the main title animate smoothly when entering the section.
 */
const ABOUT_MOTION_CSS = `
/* ------------------------------------------------------------------
   VEBMORE — About section motion & bird-plate framing
   Colours used: black, white, green (#0f8f4b).
   ------------------------------------------------------------------ */

/* ---------- Corner ticks: static (no opening animation) ---------- */

.ab-root .ab-corner {
  animation: none !important;
  opacity: 1;
  transform: none;
}

/* ---------- Label hairline ---------- */

.ab-root .ab-label {
  position: relative;
}

.ab-root .ab-label::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -0.9em;
  height: 1px;
  background: rgba(0, 0, 0, 0.14);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.ab-root.is-opening .ab-label::after {
  transform: scaleX(1);
  transition: transform 1.05s cubic-bezier(0.16, 1, 0.3, 1) 0.08s;
}

/* ---------- Label quotation marks ("") ---------- */

.ab-root .ab-quotes {
  display: inline-flex;
  align-items: baseline;
}

.ab-root .ab-quote {
  display: inline-block;
  color: #0f8f4b;
  opacity: 0;
  will-change: transform, opacity;
  transition:
    transform 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.28s ease-out;
}

.ab-root .ab-quote-open {
  transform: translateX(0.45em) scale(0.6) rotate(-10deg);
  transform-origin: 50% 70%;
}

.ab-root .ab-quote-close {
  transform: translateX(-0.45em) scale(0.6) rotate(10deg);
  transform-origin: 50% 70%;
}

.ab-root.is-opening .ab-quote {
  opacity: 1;
  transform: none;
  transition:
    transform 0.95s cubic-bezier(0.16, 1, 0.3, 1),
    opacity 0.45s ease-out;
}

.ab-root.is-opening .ab-quote-close {
  transition-delay: 0.08s;
}

/* ---------- Main Title: smooth masked letter rise ---------- */

.ab-root .ab-word-mask {
  display: inline-block;
  overflow: hidden;
  vertical-align: bottom;
  padding-bottom: 0.06em;
  margin-bottom: -0.06em;
  margin-right: 0.22em;
}

.ab-root .ab-word-mask:last-child {
  margin-right: 0;
}

.ab-root .ab-word {
  display: inline-block;
  transform: none;
  opacity: 1;
  transition: none;
}

.ab-root .ab-char {
  display: inline-block;
  opacity: 0;
  transform: translateY(108%) rotate(4deg);
  transform-origin: 0 100%;
  will-change: transform, opacity;
  transition:
    transform 0.42s cubic-bezier(0.4, 0, 0.2, 1) calc(var(--c, 0) * 14ms),
    opacity 0.28s ease-out calc(var(--c, 0) * 14ms);
}

.ab-root .ab-word.is-in .ab-char {
  opacity: 1;
  transform: none;
  transition:
    transform 0.95s cubic-bezier(0.16, 1, 0.3, 1) calc(var(--o, 0) * 28ms),
    opacity 0.5s ease-out calc(var(--o, 0) * 28ms);
}

.ab-root .ab-char-q {
  color: #0f8f4b;
  transform: translateY(108%) rotate(4deg) scale(0.8);
}

.ab-root .ab-word.is-in .ab-char-q {
  transform: none;
  transition:
    transform 1s cubic-bezier(0.16, 1, 0.3, 1) calc(var(--o, 0) * 28ms + 60ms),
    opacity 0.5s ease-out calc(var(--o, 0) * 28ms + 60ms);
}

/* Green rule under VEBMORE” */
.ab-root .ab-title::after {
  content: '';
  display: block;
  height: 2px;
  width: clamp(48px, 7vw, 96px);
  margin-top: clamp(12px, 2vh, 22px);
  background: #0f8f4b;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.3s ease-out;
}

.ab-root.is-mark .ab-title::after {
  transform: scaleX(1);
  transition: transform 0.95s cubic-bezier(0.16, 1, 0.3, 1) 0.35s;
}

/* ---------- Copy: immediately visible (no opening animation) ---------- */

.ab-root .ab-copy,
.ab-root .ab-copy > * {
  opacity: 1 !important;
  transform: none !important;
  transition: none !important;
  animation: none !important;
}

/* ---------- Right side: single bordered box containing all birds ---------- */

.ab-root .ab-right {
  opacity: 1 !important;
  transform: none !important;
  clip-path: none !important;
  transition: none !important;
  animation: none !important;
  min-width: 0;
}

.ab-root .ab-plate {
  position: relative;
  width: 100%;
  overflow: hidden;
  border-radius: var(--radius-m, 16px);
  border: 1px solid rgba(0, 0, 0, 0.16);
  background: #f8faf8;
  box-shadow:
    inset 0 0 0 1px rgba(15, 143, 75, 0.12),
    0 14px 34px rgba(0, 0, 0, 0.045);
  opacity: 1 !important;
  transform: none !important;
  clip-path: none !important;
  transition: none !important;
  animation: none !important;
}

.ab-root .ab-plate::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #0f8f4b 0%, rgba(15, 143, 75, 0.15) 100%);
  pointer-events: none;
  z-index: 2;
}

.ab-root .ab-birds,
.ab-root .ab-birds canvas {
  position: absolute !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  display: block !important;
  pointer-events: auto;
}

.ab-root .ab-caption {
  opacity: 1 !important;
  transform: none !important;
  transition: none !important;
}

/* ---------- Reduced motion ---------- */

@media (prefers-reduced-motion: reduce) {
  .ab-root .ab-label::after,
  .ab-root .ab-quote,
  .ab-root .ab-char,
  .ab-root .ab-title::after {
    animation: none;
    transition: none;
  }

  .ab-root .ab-quote,
  .ab-root .ab-char {
    opacity: 1;
    transform: none;
  }

  .ab-root .ab-label::after,
  .ab-root .ab-title::after {
    transform: scaleX(1);
  }
}
`

/** \u201C and \u201D are the curly opening / closing quotation marks. */
const WORDS = ['\u201CFLY', 'MORE', 'WITH']
const MARK = 'VEBMORE\u201D'

const len = (s: string) => Array.from(s).length
const WORD_BASES = WORDS.map((_, i) =>
  WORDS.slice(0, i).reduce((n, w) => n + len(w), 0),
)
const LINE_1_TOTAL = WORDS.reduce((n, w) => n + len(w), 0)
const LINE_2_TOTAL = len(MARK)

/** Smooth opening steps for `ABOUT “”` (1) and main title lines (2, 3). */
const OPEN_STEPS: Array<[number, number]> = [
  [100, 1],
  [360, 2],
  [660, 3],
]

const CLOSE_STEPS: Array<[number, number]> = [
  [0, 2],
  [90, 1],
  [200, 0],
]

interface Props {
  active?: boolean
  isStandalone?: boolean
}

function Letters({
  text,
  base,
  total,
}: {
  text: string
  base: number
  total: number
}) {
  return (
    <>
      {Array.from(text).map((ch, i) => {
        const isQuote = ch === '\u201C' || ch === '\u201D'
        const pos = base + i
        return (
          <span
            className={`ab-char${isQuote ? ' ab-char-q' : ''}`}
            key={i}
            aria-hidden="true"
            style={{ '--o': pos, '--c': total - 1 - pos } as CSSProperties}
          >
            {ch}
          </span>
        )
      })}
    </>
  )
}

export default function AboutSection({ active = true, isStandalone = false }: Props) {
  const [beat, setBeat] = useState(0)
  const [wantOpen, setWantOpen] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const timers = useRef<number[]>([])
  const rootRef = useRef<HTMLElement>(null)

  const isSectionActive = active || isStandalone

  /* ---------- Visibility & scroll watcher ---------- */
  useEffect(() => {
    if (!isSectionActive) return
    const el = rootRef.current
    if (!el) return

    let raf = 0
    let lastY = window.scrollY

    const evaluate = () => {
      raf = 0
      const y = window.scrollY
      const goingUp = y < lastY - 0.5
      lastY = y

      const r = el.getBoundingClientRect()
      const vh = window.innerHeight || 800
      const vw = window.innerWidth || 1

      const onAxis = r.left < vw * 0.75 && r.right > vw * 0.25
      const inView = onAxis && r.top < vh * 0.75 && r.bottom > vh * 0.2

      const pulledBack = goingUp && (r.top > vh * 0.55 || r.left > vw * 0.45)
      const fullyOut =
        r.top >= vh || r.bottom <= 0 || r.left >= vw || r.right <= 0

      setIsVisible(!fullyOut)

      if (fullyOut || pulledBack) setWantOpen(false)
      else if (inView) setWantOpen(true)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          setWantOpen(true)
        }
      },
      { threshold: 0.2 },
    )
    observer.observe(el)

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(evaluate)
    }

    raf = requestAnimationFrame(evaluate)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      observer.disconnect()
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [isSectionActive])

  /* ---------- Beat runner: animates ABOUT "" & main title only ---------- */
  useEffect(() => {
    if (!isSectionActive) return
    const steps = wantOpen ? OPEN_STEPS : CLOSE_STEPS
    steps.forEach(([ms, n]) =>
      timers.current.push(
        window.setTimeout(
          () => setBeat((b) => (wantOpen ? Math.max(b, n) : Math.min(b, n))),
          ms,
        ),
      ),
    )
    return () => {
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
  }, [isSectionActive, wantOpen])

  const shown = (n: number) => beat >= n
  const TitleTag = isStandalone ? 'h1' : 'h2'

  return (
    <section
      ref={rootRef}
      className={
        'ab-root' +
        (shown(1) ? ' is-opening' : '') +
        (shown(2) ? ' is-words' : '') +
        (shown(3) ? ' is-mark' : '')
      }
      aria-label="About Vebmore"
    >
      <style>{ABOUT_MOTION_CSS}</style>
      <div className="ab-grid">
        {/* ---------------- LEFT: the editorial column ---------------- */}
        <div className="ab-left">
          <span className="ab-frame" aria-hidden="true">
            <i className="ab-corner ab-corner-tl" />
            <i className="ab-corner ab-corner-tr" />
            <i className="ab-corner ab-corner-bl" />
            <i className="ab-corner ab-corner-br" />
          </span>

          <p className="ab-label">
            <span className="ab-label-text">ABOUT</span>
            <span className="ab-quotes" aria-hidden="true">
              <span className="ab-quote ab-quote-open">&ldquo;</span>
              <span className="ab-quote ab-quote-close">&rdquo;</span>
            </span>
          </p>

          <TitleTag className="ab-title" aria-label="Fly more with Vebmore">
            <span className="ab-title-line">
              {WORDS.map((word, i) => (
                <span className="ab-word-mask" key={word}>
                  <span className={`ab-word${shown(2) ? ' is-in' : ''}`}>
                    <Letters text={word} base={WORD_BASES[i]} total={LINE_1_TOTAL} />
                  </span>
                </span>
              ))}
            </span>
            <span className="ab-title-line">
              <span className="ab-word-mask">
                <span className={`ab-word ab-word-mark${shown(3) ? ' is-in' : ''}`}>
                  <Letters text={MARK} base={0} total={LINE_2_TOTAL} />
                </span>
              </span>
            </span>
          </TitleTag>

          <div className="ab-copy">
            <p className="ab-lede">A creative digital studio for the modern web.</p>
            <p>
              Vebmore is a focused digital agency building premium websites with quiet
              confidence. We combine design sensibility with clean engineering to create
              digital experiences that feel considered, intentional, and enduring.
            </p>
          </div>
        </div>

        {/* ---------------- RIGHT: single bordered box for all birds ---------------- */}
        <figure className="ab-right">
          <div className="ab-plate">
            <VantaBirds active={isSectionActive && isVisible} className="ab-birds" />
          </div>
          <figcaption className="ab-caption">
            <span className="ab-caption-index">02</span>
            <span>Motion study &mdash; Cursor closer to birds.</span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}