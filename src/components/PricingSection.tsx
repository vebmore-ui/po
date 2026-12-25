// PricingSection.tsx
import {
  useEffect,
  useRef,
  useState,
  useCallback,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import {
  CORE_PLANS,
  SPECIALIZED_TIER,
  COMPARISON_ROWS,
  buildPricingWhatsappUrl,
} from './pricing/pricingData'
import './pricing.css'

const TITLE_WORDS = ['BUILD', 'MORE', 'WITH']
const TITLE_MARK = 'VEBMORE'

const ASSURANCES = [
  'Pay once — no monthly fees',
  'Free maintenance on every plan',
  'Free hosting on every plan',
]

/* Module-level flag: survives the section unmounting/re-entering,
   but resets on a full page refresh. The title animation plays only once. */
let titleAnimated = false

/* How long (ms) the section holds at the top after it arrives, so leftover
   scroll momentum from the previous section can't push the header under the nav. */
const ARRIVAL_LOCK_MS = 700
const ARRIVAL_LOCK_MAX_MS = 2500
const ARRIVAL_MOMENTUM_GAP_MS = 160

type ViewMode = 'cards' | 'compare'

interface Props {
  triggerEntry?: boolean
  isStandalone?: boolean
  /**
   * Inside the pinned Works stage the page scroll drives the stage, so Pricing
   * must NOT scroll internally while it is still sliding into place. The stage
   * passes false until Pricing has fully settled. Standalone: leave undefined.
   */
  scrollEnabled?: boolean
}

function CheckIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg
      className={`pr-feature-icon${filled ? ' is-filled' : ''}`}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="9" className="pr-icon-circle" />
      <polyline
        points="6 10.4 8.7 13 14 7.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pr-icon-tick"
      />
    </svg>
  )
}

export default function PricingSection({
  triggerEntry,
  isStandalone = false,
  scrollEnabled = true,
}: Props) {
  const rootRef = useRef<HTMLElement>(null)
  const [beat, setBeat] = useState(0)
  const [titleDone, setTitleDone] = useState(titleAnimated)
  const [viewMode, setViewMode] = useState<ViewMode>('cards')
  const [moreBelow, setMoreBelow] = useState(false)
  const entryFired = useRef(false)
  const triggerRef = useRef(triggerEntry)
  triggerRef.current = triggerEntry
  const enabledRef = useRef(scrollEnabled)
  enabledRef.current = scrollEnabled
  const timers = useRef<number[]>([])

  // Arrival lock timestamps (performance.now() based)
  const lockUntil = useRef(0)
  const lockStart = useRef(0)

  const fireEntry = useCallback(() => {
    if (entryFired.current) return
    entryFired.current = true

    // Standalone arrival lock: start at the top and ignore leftover momentum.
    // (Inside the stage the lock starts when scrolling becomes enabled instead.)
    if (enabledRef.current) {
      const now = performance.now()
      lockStart.current = now
      lockUntil.current = now + ARRIVAL_LOCK_MS
      if (rootRef.current) rootRef.current.scrollTop = 0
    }

    const markTitleDone = () => {
      titleAnimated = true
      setTitleDone(true)
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timers.current.push(window.setTimeout(() => setBeat(6), 0))
      markTitleDone()
      return
    }

    const schedule: Array<[number, number]> = [
      [80, 1],
      [180, 2],
      [700, 3],
      [1150, 4],
      [1350, 5],
      [1550, 6],
    ]

    schedule.forEach(([ms, n]) => {
      timers.current.push(window.setTimeout(() => setBeat((b) => Math.max(b, n)), ms))
    })

    // Intentionally NOT stored in `timers`, so leaving the section can't cancel it.
    if (!titleAnimated) window.setTimeout(markTitleDone, 2600)
  }, [])

  useEffect(() => {
    if (triggerEntry) {
      fireEntry()
    } else if (triggerEntry === false) {
      timers.current.forEach(clearTimeout)
      timers.current = []
      entryFired.current = false
      lockUntil.current = 0
      if (rootRef.current) rootRef.current.scrollTop = 0
      const id = window.setTimeout(() => setBeat(0), 0)
      timers.current.push(id)
    }
  }, [triggerEntry, fireEntry])

  // When inner scrolling gets switched on (stage: Pricing has settled) hold the
  // content at the top briefly so leftover momentum can't scroll the header away.
  // When it gets switched off, snap back to the top.
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    if (scrollEnabled) {
      const now = performance.now()
      lockStart.current = now
      lockUntil.current = now + ARRIVAL_LOCK_MS
    } else {
      lockUntil.current = 0
      el.scrollTop = 0
    }
  }, [scrollEnabled])

  useEffect(() => {
    if (triggerEntry !== undefined) return
    const el = rootRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        fireEntry()
      },
      { threshold: 0.12 },
    )
    observer.observe(el)

    return () => {
      observer.disconnect()
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
  }, [triggerEntry, fireEntry])

  /* ── Scroll hand-off ──────────────────────────────────────────────
     Goal: the whole pricing section is seen before the site moves on.
     • While this section can still scroll in the user's direction, the wheel /
       swipe / key event is kept HERE (and never reaches the code that switches
       sections).
     • A NEW gesture that starts when the section is already at its top/bottom
       edge is passed up, so the site moves to the previous/next section.
     • ARRIVAL LOCK: for a moment after the section appears, it stays at the top
       and swallows leftover momentum, so the header is never scrolled under the
       fixed navbar.
     Listeners sit on `window` in the capture phase so they run before any
     section-switching handler that listens lower down the page. */
  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const inside = (t: EventTarget | null) => t instanceof Node && el.contains(t)
    const maxScroll = () => el.scrollHeight - el.clientHeight
    const canScroll = (dir: 1 | -1) => {
      if (maxScroll() <= 2) return false
      return dir > 0 ? el.scrollTop < maxScroll() - 1 : el.scrollTop > 1
    }
    const updateHint = () => setMoreBelow(canScroll(1))
    const locked = () => performance.now() < lockUntil.current

    /* mouse wheel / trackpad */
    let lastWheel = 0
    let owns = false // this gesture started while we could still scroll
    let edgeSince = 0 // when this gesture first hit the edge
    const onWheel = (e: WheelEvent) => {
      if (!enabledRef.current) return // let the page scroll drive the stage
      if (!inside(e.target) || e.ctrlKey || e.deltaY === 0) return
      const now = performance.now()

      // Arrival lock: swallow leftover momentum, extend while it keeps coming
      if (now < lockUntil.current) {
        lockUntil.current = Math.min(
          Math.max(lockUntil.current, now + ARRIVAL_MOMENTUM_GAP_MS),
          lockStart.current + ARRIVAL_LOCK_MAX_MS,
        )
        e.stopImmediatePropagation()
        e.preventDefault()
        lastWheel = now
        owns = false
        return
      }

      const fresh = now - lastWheel > 200 // pause = new gesture
      lastWheel = now
      const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1

      if (fresh) {
        owns = canScroll(dir)
        edgeSince = 0
      }

      if (canScroll(dir)) {
        owns = true
        e.stopImmediatePropagation() // browser still scrolls the section natively
        return
      }

      // At the edge. If this same gesture was scrolling the section, swallow the
      // leftover momentum so one flick can't skip the section…
      if (owns && maxScroll() > 2) {
        if (!edgeSince) edgeSince = now
        if (now - edgeSince < 1000) {
          e.stopImmediatePropagation()
          e.preventDefault()
          return
        }
      }
      // …otherwise (fresh gesture at the edge) let it through: next/prev section.
    }

    /* touch swipes */
    let startY = 0
    let decided = false
    let internal = false
    const onTouchStart = (e: TouchEvent) => {
      if (!enabledRef.current || !inside(e.target)) return
      startY = e.touches[0].clientY
      decided = false
      internal = false
    }
    const onTouchMove = (e: TouchEvent) => {
      if (!enabledRef.current || !inside(e.target)) return
      const dy = startY - e.touches[0].clientY
      if (!decided && Math.abs(dy) >= 4) {
        decided = true
        internal = canScroll(dy > 0 ? 1 : -1)
      }
      if (internal) e.stopImmediatePropagation()
    }
    const onTouchEnd = (e: TouchEvent) => {
      if (internal) e.stopImmediatePropagation()
      decided = false
      internal = false
    }

    /* keyboard (only while this section is the one on screen) */
    let visible = true
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
      },
      { threshold: 0.4 },
    )
    io.observe(el)

    const onKey = (e: KeyboardEvent) => {
      if (!enabledRef.current || !visible || triggerRef.current === false) return
      if (locked()) return
      const t = e.target as HTMLElement | null
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return
      let dir: 1 | -1 | 0 = 0
      let step = 0
      switch (e.key) {
        case 'ArrowDown':
          dir = 1
          step = 90
          break
        case 'ArrowUp':
          dir = -1
          step = 90
          break
        case 'PageDown':
          dir = 1
          step = el.clientHeight * 0.85
          break
        case 'PageUp':
          dir = -1
          step = el.clientHeight * 0.85
          break
        case 'End':
          dir = 1
          step = maxScroll()
          break
        case 'Home':
          dir = -1
          step = maxScroll()
          break
        case ' ':
          if (t && /^(BUTTON|A)$/.test(t.tagName)) return
          dir = e.shiftKey ? -1 : 1
          step = el.clientHeight * 0.85
          break
      }
      if (!dir || !canScroll(dir)) return
      e.preventDefault()
      e.stopImmediatePropagation()
      el.scrollBy({ top: dir * step, behavior: 'smooth' })
    }

    /* keep the section pinned to the top during the arrival lock */
    const onScroll = () => {
      if (locked() && el.scrollTop > 0) el.scrollTop = 0
      updateHint()
    }

    window.addEventListener('wheel', onWheel, { capture: true, passive: false })
    window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true })
    window.addEventListener('touchmove', onTouchMove, { capture: true, passive: true })
    window.addEventListener('touchend', onTouchEnd, { capture: true })
    window.addEventListener('touchcancel', onTouchEnd, { capture: true })
    window.addEventListener('keydown', onKey, { capture: true })
    el.addEventListener('scroll', onScroll, { passive: true })

    const ro = new ResizeObserver(updateHint)
    ro.observe(el)
    const inner = el.querySelector('.pr-container')
    if (inner) ro.observe(inner)
    updateHint()

    return () => {
      window.removeEventListener('wheel', onWheel, { capture: true })
      window.removeEventListener('touchstart', onTouchStart, { capture: true })
      window.removeEventListener('touchmove', onTouchMove, { capture: true })
      window.removeEventListener('touchend', onTouchEnd, { capture: true })
      window.removeEventListener('touchcancel', onTouchEnd, { capture: true })
      window.removeEventListener('keydown', onKey, { capture: true })
      el.removeEventListener('scroll', onScroll)
      io.disconnect()
      ro.disconnect()
    }
  }, [])

  const switchView = (mode: ViewMode) => {
    setViewMode(mode)
    if (rootRef.current) rootRef.current.scrollTop = 0
  }

  const handleCardPointerMove = (e: PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  const shown = (n: number) => beat >= n
  // Title animation plays once per page load; afterwards it is always visible.
  const titleShown = (n: number) => titleDone || beat >= n
  const HeadingTag = isStandalone ? 'h1' : 'h2'

  const cell = (value: string) =>
    value.trim() === '—' ? <span className="pr-na">Not included</span> : value

  return (
    <section
      ref={rootRef}
      className={`pr-root dark-surface${scrollEnabled ? '' : ' is-scroll-locked'}`}
      data-theme="dark"
      aria-labelledby="pr-heading"
      data-reveal-armed=""
      data-lenis-prevent=""
    >
      <div className="pr-bg" aria-hidden="true">
        <div className="pr-dot-grid" />
        <div className="pr-glow-corner" />
      </div>

      <div className="pr-container">
        {/* ── Header ── */}
        <header className="pr-header">
          <div className="pr-header-left">
            <p className={`pr-label pr-rise${shown(1) ? ' is-in' : ''}`}>
              <span>PRICING</span>
              <span className="pr-quotes" aria-hidden="true">
                &ldquo;&rdquo;
              </span>
            </p>

            <HeadingTag
              id="pr-heading"
              className="pr-title"
              aria-label={`${TITLE_WORDS.join(' ')} ${TITLE_MARK}`}
            >
              {/* Line 1 — word-by-word rise with soft blur-in */}
              <span className="pr-title-line" aria-hidden="true">
                {TITLE_WORDS.map((word, i) => (
                  <span className="pr-word-mask" key={word}>
                    <span
                      className={`pr-word${titleShown(2) ? ' is-in' : ''}`}
                      style={{ transitionDelay: `${i * 110}ms` }}
                    >
                      {word}
                    </span>
                  </span>
                ))}
              </span>

              {/* Line 2 — letter-by-letter rise, green glow pulse, underline draw */}
              <span className="pr-title-line" aria-hidden="true">
                <span className="pr-mark">
                  {TITLE_MARK.split('').map((ch, i) => (
                    <span className="pr-char-mask" key={`${ch}-${i}`}>
                      <span
                        className={`pr-char${titleShown(3) ? ' is-in' : ''}`}
                        style={{ ['--i' as string]: i } as CSSProperties}
                      >
                        {ch}
                      </span>
                    </span>
                  ))}
                  <span className={`pr-title-rule${titleShown(3) ? ' is-in' : ''}`} />
                </span>
              </span>
            </HeadingTag>
          </div>

          <div className={`pr-header-right pr-rise${shown(4) ? ' is-in' : ''}`}>
            <p className="pr-lede">
              Simple one-time pricing with no hidden fees. Pick a plan, or switch to
              the comparison view to see everything side by side.
            </p>

            <div className="pr-view-toggle" role="tablist" aria-label="Choose pricing view">
              <button
                type="button"
                role="tab"
                id="pr-tab-cards"
                aria-selected={viewMode === 'cards'}
                aria-controls="pr-panel"
                className={`pr-toggle-btn${viewMode === 'cards' ? ' is-active' : ''}`}
                onClick={() => switchView('cards')}
              >
                Plans
              </button>
              <button
                type="button"
                role="tab"
                id="pr-tab-compare"
                aria-selected={viewMode === 'compare'}
                aria-controls="pr-panel"
                className={`pr-toggle-btn${viewMode === 'compare' ? ' is-active' : ''}`}
                onClick={() => switchView('compare')}
              >
                Compare
              </button>
            </div>
          </div>
        </header>

        <div
          id="pr-panel"
          role="tabpanel"
          aria-labelledby={viewMode === 'cards' ? 'pr-tab-cards' : 'pr-tab-compare'}
          className="pr-panel"
          key={viewMode}
        >
          {viewMode === 'cards' ? (
            <>
              {/* ── Core plans ── */}
              <div className="pr-grid">
                {CORE_PLANS.map((plan, idx) => {
                  const isPopular = Boolean(plan.popular)
                  return (
                    <article
                      key={plan.id}
                      className={`pr-card${isPopular ? ' is-popular' : ''}${shown(5) ? ' is-in' : ''}`}
                      style={{ transitionDelay: `${idx * 95}ms` }}
                      onPointerMove={handleCardPointerMove}
                    >
                      <span className="pr-card-spotlight" aria-hidden="true" />

                      {isPopular && <span className="pr-card-badge">Most popular</span>}

                      <div className="pr-card-head">
                        <div className="pr-card-meta">
                          <span className="pr-card-index">{plan.index}</span>
                          <span className="pr-card-category">{plan.category}</span>
                        </div>

                        <h3 className="pr-card-name">{plan.name}</h3>

                        <div className="pr-card-price-row">
                          <span className="pr-card-price">{plan.price}</span>
                          {plan.priceSuffix && (
                            <span className="pr-card-period">{plan.priceSuffix}</span>
                          )}
                        </div>

                        <p className="pr-card-tagline">{plan.tagline}</p>
                      </div>

                      {/* Key facts */}
                      <dl className="pr-spec-bar" aria-label="Key facts">
                        {plan.specs.map((spec) => (
                          <div
                            key={spec.label}
                            className={`pr-spec-cell${spec.accent ? ' is-accent' : ''}`}
                          >
                            <dt className="pr-spec-k">{spec.label}</dt>
                            <dd className="pr-spec-v">{spec.value}</dd>
                          </div>
                        ))}
                      </dl>

                      {/* What's included */}
                      <div className="pr-features-wrap">
                        <p className="pr-includes-prefix">
                          {plan.includesPrefix ?? "What's included"}
                        </p>
                        <ul className="pr-features-list" role="list">
                          {plan.features.map((feat, fIdx) => (
                            <li
                              key={fIdx}
                              className={`pr-feature-item${feat.highlight ? ' is-highlight' : ''}`}
                            >
                              <CheckIcon filled={feat.highlight} />
                              <span>
                                <strong className="pr-feature-lead">{feat.lead}</strong>{' '}
                                <span className="pr-feature-detail">{feat.text}</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <a
                        href={buildPricingWhatsappUrl(plan.whatsappGreeting)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pr-cta-btn"
                        aria-label={`${plan.ctaText} via WhatsApp for ${plan.name} plan (${plan.price})`}
                      >
                        <span>{plan.ctaText}</span>
                      </a>
                    </article>
                  )
                })}
              </div>

              {/* ── Specialized plan ── */}
              <article
                className={`pr-special-card${shown(6) ? ' is-in' : ''}`}
                onPointerMove={handleCardPointerMove}
              >
                <span className="pr-card-spotlight" aria-hidden="true" />

                <div className="pr-special-summary">
                  <div className="pr-special-header-row">
                    <span className="pr-card-index">{SPECIALIZED_TIER.index}</span>
                    <span className="pr-special-badge">{SPECIALIZED_TIER.badge}</span>
                  </div>

                  <h3 className="pr-special-title">{SPECIALIZED_TIER.name}</h3>
                  <p className="pr-special-desc">{SPECIALIZED_TIER.tagline}</p>

                  <div className="pr-special-price-box">
                    <span className="pr-special-price">{SPECIALIZED_TIER.price}</span>
                    <span className="pr-special-note">{SPECIALIZED_TIER.priceNote}</span>
                  </div>

                  <a
                    href={buildPricingWhatsappUrl(SPECIALIZED_TIER.whatsappGreeting)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pr-cta-btn"
                    aria-label={`${SPECIALIZED_TIER.ctaText} via WhatsApp for ${SPECIALIZED_TIER.name}`}
                  >
                    <span>{SPECIALIZED_TIER.ctaText}</span>
                  </a>
                </div>

                <div className="pr-special-grid-wrap">
                  <div className="pr-special-grid-head">
                    <span>What you get</span>
                    <span className="pr-maintenance-pill">
                      <span className="pr-maintenance-dot" aria-hidden="true" />
                      <span>{SPECIALIZED_TIER.maintenance}</span>
                    </span>
                  </div>

                  <ul className="pr-special-deliverables" role="list">
                    {SPECIALIZED_TIER.deliverables.map((item, dIdx) => (
                      <li key={dIdx} className="pr-special-deliv-card">
                        <CheckIcon filled />
                        <div className="pr-special-deliv-copy">
                          <strong className="pr-special-deliv-title">{item.title}</strong>
                          <span className="pr-special-deliv-detail">{item.detail}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>

              <ul className={`pr-assure pr-rise${shown(6) ? ' is-in' : ''}`} role="list">
                {ASSURANCES.map((text) => (
                  <li key={text}>
                    <CheckIcon filled />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>

              <p className="pr-footnote">
                Domain registration is billed separately at actual cost.
              </p>
            </>
          ) : (
            /* ── Comparison table ── */
            <div className={`pr-compare-wrap${shown(5) ? ' is-in' : ''}`}>
              <p className="pr-swipe-hint" aria-hidden="true">
                Swipe sideways to see all plans →
              </p>
              <div className="pr-compare-scroll" tabIndex={0} aria-label="Plan comparison table">
                <table className="pr-compare-table">
                  <caption className="pr-sr-only">Comparison of all VEBMORE plans</caption>
                  <thead>
                    <tr>
                      <th scope="col" className="pr-col-label">
                        What you get
                      </th>
                      {CORE_PLANS.map((plan) => (
                        <th
                          key={plan.id}
                          scope="col"
                          className={plan.popular ? 'is-popular-col' : undefined}
                        >
                          <span className="pr-th-name">
                            {plan.name}
                            {plan.popular && <span className="pr-th-tag">Popular</span>}
                          </span>
                          <span className="pr-th-price">{plan.price}</span>
                        </th>
                      ))}
                      <th scope="col">
                        <span className="pr-th-name">E-Commerce / Booking</span>
                        <span className="pr-th-price">From ₹31,999</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.feature}>
                        <th scope="row" className="pr-col-label">
                          {row.feature}
                        </th>
                        <td>{cell(row.starter)}</td>
                        <td className="is-popular-col">{cell(row.pro)}</td>
                        <td>{cell(row.plus)}</td>
                        <td>{cell(row.specialized)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row" className="pr-col-label">
                        Get started
                      </th>
                      {CORE_PLANS.map((plan) => (
                        <td
                          key={plan.id}
                          className={plan.popular ? 'is-popular-col' : undefined}
                        >
                          <a
                            href={buildPricingWhatsappUrl(plan.whatsappGreeting)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`pr-cta-btn pr-table-cta${plan.popular ? ' is-popular-btn' : ''}`}
                          >
                            {plan.ctaText}
                          </a>
                        </td>
                      ))}
                      <td>
                        <a
                          href={buildPricingWhatsappUrl(SPECIALIZED_TIER.whatsappGreeting)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="pr-cta-btn pr-table-cta"
                        >
                          {SPECIALIZED_TIER.ctaText}
                        </a>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="pr-footnote">
                * Free cloud hosting is included on all plans. Domain registration is billed
                separately at actual cost.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className={`pr-scroll-hint${moreBelow ? ' is-visible' : ''}`}>
        <button
          type="button"
          className="pr-scroll-hint-btn"
          tabIndex={moreBelow ? 0 : -1}
          aria-hidden={!moreBelow}
          onClick={() =>
            rootRef.current?.scrollBy({
              top: Math.round((rootRef.current?.clientHeight ?? 500) * 0.7),
              behavior: 'smooth',
            })
          }
        >
          Scroll for more <span aria-hidden="true">↓</span>
        </button>
      </div>
    </section>
  )
}