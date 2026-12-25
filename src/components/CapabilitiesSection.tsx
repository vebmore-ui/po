import { useEffect, useRef, useState, useCallback } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import './capabilities.css'

/* ------------------------------------------------------------------ */
/*  Data                                                               */
/* ------------------------------------------------------------------ */

interface Capability {
  bearing: string
  degrees: number
  name: string
  /** The mini labels shown as chips inside the open panel. */
  tags: string[]
  description: string
}

const items: Capability[] = [
  {
    bearing: '000° N',
    degrees: 0,
    name: 'Brand Strategy & Identity',
    tags: ['Positioning', 'Naming', 'Visual systems'],
    description:
      'We build brands that hold their shape under pressure. Clear positioning, considered naming, and visual systems engineered to scale without losing discipline.',
  },
  {
    bearing: '090° E',
    degrees: 90,
    name: 'Creative Web Development',
    tags: ['React', 'WebGL', 'Three.js', 'GSAP'],
    description:
      'Performance-driven websites where motion serves intent. Every interaction is authored, every transition is earned, and the engineering is invisible.',
  },
  {
    bearing: '180° S',
    degrees: 180,
    name: 'Digital Systems & UI/UX',
    tags: ['Design systems', 'Product UI', 'Prototyping'],
    description:
      'Interface architecture that stays coherent at scale. Token-driven design systems, component libraries, and prototyping workflows built for the long term.',
  },
  {
    bearing: '270° W',
    degrees: 270,
    name: 'Motion & 3D',
    tags: ['Motion design', 'Interaction', 'Real-time 3D'],
    description:
      'Choreographed motion and real-time 3D that reward attention. We animate with restraint — every frame has a reason, every axis has a destination.',
  },
]

const TITLE_LINES: string[][] = [['WHAT', 'WE'], ['NAVIGATE']]

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function CapabilitiesSection({
  triggerEntry,
  isStandalone = false,
}: {
  triggerEntry?: boolean
  isStandalone?: boolean
}) {
  const rootRef = useRef<HTMLElement>(null)
  const [beat, setBeat] = useState(0)
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  const timers = useRef<number[]>([])
  const entryFired = useRef(false)

  // ── Beat schedule (shared by both trigger paths) ──
  const fireEntry = useCallback(() => {
    if (entryFired.current) return
    entryFired.current = true
    const schedule: Array<[number, number]> = [
      [100, 1], // label rise
      [280, 2], // title words
      [500, 3], // lede
      [650, 4], // row 1
      [740, 5], // row 2
      [830, 6], // row 3
      [920, 7], // row 4
    ]
    schedule.forEach(([ms, n]) =>
      timers.current.push(
        window.setTimeout(() => setBeat((b) => Math.max(b, n)), ms),
      ),
    )
  }, [])

  // ── Always clear pending timers on unmount (both trigger paths) ──
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      timers.current = []
    },
    [],
  )

  // ── Stage-driven trigger ──
  useEffect(() => {
    if (triggerEntry) fireEntry()
  }, [triggerEntry, fireEntry])

  // ── Fallback: IntersectionObserver (used when not inside stage) ──
  useEffect(() => {
    if (triggerEntry !== undefined) return // stage controls entry
    const el = rootRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        fireEntry()
      },
      { threshold: 0.2 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [triggerEntry, fireEntry])

  const shown = (n: number) => beat >= n

  // Clicking the open row again closes it; clicking another row switches to it.
  const toggle = useCallback((idx: number) => {
    setOpenIdx((prev) => (prev === idx ? null : idx))
  }, [])

  const close = useCallback(() => setOpenIdx(null), [])

  // Escape closes whichever row is open.
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape' && openIdx !== null) close()
  }

  const TitleTag = isStandalone ? 'h1' : 'h2'

  return (
    <section
      ref={rootRef}
      className="cap-root"
      aria-labelledby="cap-heading"
      onKeyDown={onKeyDown}
    >
      {/* ── Header ── */}
      <div className="cap-header">
        <div>
          <p className={`cap-label cap-rise${shown(1) ? ' is-in' : ''}`}>
            <span>CAPABILITIES</span>
            <span className="cap-quotes" aria-hidden="true">
              &ldquo;&rdquo;
            </span>
          </p>

          <TitleTag id="cap-heading" className="cap-title">
            {TITLE_LINES.map((line, lineIdx) => (
              <span className="cap-title-line" key={lineIdx}>
                {line.map((word, i) => {
                  const order =
                    TITLE_LINES.slice(0, lineIdx).reduce((n, l) => n + l.length, 0) + i
                  return (
                    <span className="cap-word-mask" key={word}>
                      <span
                        className={`cap-word${shown(2) ? ' is-in' : ''}`}
                        style={{ transitionDelay: `${order * 90}ms` }}
                      >
                        {word}
                      </span>
                    </span>
                  )
                })}
              </span>
            ))}
          </TitleTag>
        </div>

        <p className={`cap-lede cap-rise${shown(3) ? ' is-in' : ''}`}>
          Four cardinal directions. Each one a discipline we practise with care.
          We do not list services — we chart bearings.
        </p>
      </div>

      {/* ── Capability rows ── */}
      <ul className="cap-list" role="list">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx
          const rowBeat = 4 + idx // rows enter at beats 4, 5, 6, 7
          const panelId = `cap-panel-${idx}`
          const btnId = `cap-btn-${idx}`

          return (
            <li
              key={item.bearing}
              className={`cap-row${shown(rowBeat) ? ' is-in' : ''}${isOpen ? ' is-open' : ''}`}
              // Tells the custom cursor this row is a black surface when open.
              data-cursor-tone={isOpen ? 'dark' : undefined}
            >
              {/* Black block that sweeps in when the row opens */}
              <div className="cap-wipe" aria-hidden="true" />

              <button
                id={btnId}
                className="cap-btn"
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(idx)}
              >
                <span className="cap-btn-inner">
                  <span className="cap-bearing">{item.bearing}</span>
                  <span className="cap-name-wrap">
                    <span className="cap-name">{item.name}</span>
                  </span>
                  <span className="cap-tags">{item.tags.join(' · ')}</span>
                  <span className="cap-toggle-cell">
                    <span
                      className={`cap-toggle${isOpen ? ' is-on' : ''}`}
                      role="presentation"
                    />
                  </span>
                </span>
              </button>

              <div
                id={panelId}
                className="cap-desc-wrap"
                role="region"
                aria-labelledby={btnId}
                aria-hidden={!isOpen}
              >
                <div className="cap-desc-inner">
                  {/* Clicking anywhere in the panel also closes the row */}
                  <div className="cap-panel" onClick={close}>
                    <p className="cap-desc">{item.description}</p>

                    <div className="cap-scope">
                      <p className="cap-scope-title">Scope</p>
                      <ul className="cap-chips" role="list">
                        {item.tags.map((tag, k) => (
                          <li
                            className="cap-chip"
                            key={tag}
                            style={{ '--k': k } as CSSProperties}
                          >
                            {tag}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}