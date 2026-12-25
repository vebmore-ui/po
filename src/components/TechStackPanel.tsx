// TechStackPanel.tsx
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import {
  techStack,
  TECH_COLUMNS,
  TECH_POP_STAGGER_MS,
  TECH_POP_DURATION_MS,
  type TechItem,
} from './techstack/techData'
import './techstack.css'

interface Props {
  /** Drives the pop sequence. `undefined` = no stage parent → use the observer. */
  triggerPop?: boolean
}

/** Column count matching the CSS breakpoints (5 / 3 / 2). */
const getColumns = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return TECH_COLUMNS
  if (window.matchMedia('(max-width: 480px)').matches) return 2
  if (window.matchMedia('(max-width: 900px)').matches) return 3
  return TECH_COLUMNS
}

function useGridColumns() {
  const [columns, setColumns] = useState(getColumns)

  useEffect(() => {
    const queries = [
      window.matchMedia('(max-width: 480px)'),
      window.matchMedia('(max-width: 900px)'),
    ]
    const update = () => setColumns(getColumns())
    queries.forEach((q) => q.addEventListener('change', update))
    return () => queries.forEach((q) => q.removeEventListener('change', update))
  }, [])

  return columns
}

export default function TechStackPanel({ triggerPop }: Props) {
  const rootRef = useRef<HTMLElement>(null)
  const [popped, setPopped] = useState(false)
  const [showAllTools, setShowAllTools] = useState(false)
  const columns = useGridColumns()

  // ── Stage-driven sequence ──
  useEffect(() => {
    if (triggerPop === undefined) return

    if (!triggerPop) {
      const resetTimer = window.setTimeout(() => setPopped(false), 0)
      return () => clearTimeout(resetTimer)
    }

    const startTimer = window.setTimeout(() => setPopped(true), 0)
    return () => clearTimeout(startTimer)
  }, [triggerPop])

  // ── Fallback: IntersectionObserver (mobile / reduced motion) ──
  useEffect(() => {
    if (triggerPop !== undefined) return
    const el = rootRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        setPopped(true)
      },
      { threshold: 0.2 },
    )
    observer.observe(el)

    return () => observer.disconnect()
  }, [triggerPop])

  const inClass = popped ? ' is-in' : ''

  return (
    <section
      ref={rootRef}
      className="ts-root dark-surface"
      data-theme="dark"
      aria-label="Tech stack"
    >
      <div className="ts-inner">
        <div className="ts-header-row">
          <h2 className={`ts-label ts-rise${inClass}`}>
            <span className="ts-label-dot" aria-hidden="true" />
            <span>Tools we fly with</span>
          </h2>
          <span className={`ts-rule${inClass}`} aria-hidden="true" />
          <span className={`ts-subtag ts-rise${inClass}`}>Production stack</span>
        </div>

        <ul
          id="tech-stack-grid"
          className={`ts-grid${showAllTools ? ' is-expanded' : ''}`}
          role="list"
        >
          {techStack.map((item, i) => (
            <TechTile
              key={item.id}
              item={item}
              index={i}
              columns={columns}
              popped={popped}
            />
          ))}
        </ul>

        <button
          type="button"
          className={`ts-more${showAllTools ? ' is-open' : ''}`}
          aria-label={showAllTools ? 'Show fewer tools' : 'Show all tools'}
          aria-expanded={showAllTools}
          aria-controls="tech-stack-grid"
          onClick={() => setShowAllTools((expanded) => !expanded)}
        >
          <span className="ts-more-chevron" aria-hidden="true" />
        </button>

        <p className={`ts-caption ts-rise${inClass}`}>
          [{String(techStack.length).padStart(2, '0')}] Technologies
        </p>
      </div>
    </section>
  )
}

function TechTile({
  item,
  index,
  columns,
  popped,
}: {
  item: TechItem
  index: number
  columns: number
  popped: boolean
}) {
  // Diagonal wave stagger, based on the live column count.
  const row = Math.floor(index / columns)
  const col = index % columns
  const delay = (row + col) * TECH_POP_STAGGER_MS

  const [settled, setSettled] = useState(false)

  useEffect(() => {
    if (!popped) {
      const resetTimer = window.setTimeout(() => setSettled(false), 0)
      return () => clearTimeout(resetTimer)
    }
    const settleTimer = window.setTimeout(
      () => setSettled(true),
      delay + TECH_POP_DURATION_MS,
    )
    return () => clearTimeout(settleTimer)
  }, [popped, delay])

  const handlePointerMove = (e: PointerEvent<HTMLLIElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  const style = {
    '--ts-tile-delay': `${delay}ms`,
  } as CSSProperties

  return (
    <li
      className={`ts-tile${popped ? ' is-in' : ''}${settled ? ' is-ready' : ''}`}
      style={style}
      onPointerMove={handlePointerMove}
    >
      <span className="ts-glow" aria-hidden="true" />
      <span className="ts-sheen" aria-hidden="true" />
      <span className="ts-index" aria-hidden="true">
        {item.code}
      </span>

      <span className="ts-logo" aria-hidden="true">
        {item.icon ? (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={item.icon.path} />
          </svg>
        ) : (
          <span className="ts-monogram">{item.monogram}</span>
        )}
      </span>

      <span className="ts-meta">
        <span className="ts-name">{item.name}</span>
        <span className="ts-domain">{item.domain}</span>
      </span>
    </li>
  )
}