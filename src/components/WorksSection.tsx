import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type CSSProperties,
  type KeyboardEvent,
  type TouchEvent,
} from 'react'
import { featuredProjects, type Project } from './works/worksData'
import { navigate, Link } from '../router'
import './works.css'

const TITLE_WORDS = ['GROW', 'MORE', 'WITH']
const MARK = 'VEBMORE'
const AXIS_TILT_DEG = -30
const AXIS_TILT_RAD = (AXIS_TILT_DEG * Math.PI) / 180
const COS_TILT = Math.cos(AXIS_TILT_RAD)
const SIN_TILT = Math.sin(AXIS_TILT_RAD)
/** How long each project is showcased on the right before auto-advancing. */
const SHOWCASE_MS = 5200
const DEG_PER_SLOT = 360 / 5 // 72 deg
const BASE_VELOCITY = 360 / 28 // ~12.857 deg per second

/** Per-project hover effect styles (see PER-PROJECT HOVER EFFECTS in works.css). */
type FxKind =
  | 'scan'
  | 'radar'
  | 'drift'
  | 'shine'
  | 'blueprint'
  | 'route'
  | 'weave'
  | 'editorial'
  | 'nodes'
  | 'plan'

const FX_BY_INDEX: FxKind[] = ['scan', 'radar', 'drift', 'shine', 'blueprint']

/** Each project gets the animation that matches what it actually is. */
const FX_BY_ID: Record<string, FxKind> = {
  haulwise: 'route', // logistics / truck booking / live tracking
  femiknit: 'weave', // ethnic wear / fabric / festive fashion
  northline: 'editorial', // editorial typography / high-latitude apparel
  halcyon: 'nodes', // interaction lab / spatial UI / pointer
  'shree-architects': 'plan', // architecture / floor plans / light
  // Non-featured projects (in case they are promoted later)
  vantage: 'scan',
  lattice: 'blueprint',
  obsidian: 'editorial',
}

/**
 * Picks the hover effect for a project.
 * 1. Explicit per-project mapping (by id).
 * 2. Keyword hints from name / role / tags (for newly added projects).
 * 3. Fixed per-slot fallback so every project still gets an animation.
 */
function pickFx(project: Project, index: number): FxKind {
  const byId = FX_BY_ID[project.id]
  if (byId) return byId

  const text = [project.name, project.role, ...(project.tags ?? [])]
    .join(' ')
    .toLowerCase()

  if (/logistic|freight|truck|transport|shipping|delivery|tracking/.test(text)) return 'route'
  if (/architect|interior|construction|residential|real estate|property/.test(text)) return 'plan'
  if (/ethnic|saree|textile|boutique|apparel|fashion/.test(text)) return 'weave'
  if (/editorial|typograph|magazine|publication/.test(text)) return 'editorial'
  if (/interaction|spatial|canvas|generative|lab\b/.test(text)) return 'nodes'

  if (/dashboard|saas|software|platform|app\b|admin|crm|erp|tool|ai\b/.test(text)) {
    return 'scan'
  }
  if (/3d|game|motion|animat|interactive|immersive|webgl|three|creative|studio/.test(text)) {
    return 'radar'
  }
  if (/travel|food|restaurant|cafe|hotel|photo|nature|event|wedding/.test(text)) {
    return 'drift'
  }
  if (/shop|store|commerce|brand|luxury|jewel|product|retail|beauty/.test(text)) {
    return 'shine'
  }
  if (/design|ui|ux|figma|portfolio|landing|agency|identity|logo/.test(text)) {
    return 'blueprint'
  }
  return FX_BY_INDEX[index % FX_BY_INDEX.length]
}

interface Props {
  triggerEntry?: boolean
  slideProgressRef?: React.RefObject<number>
}

export default function WorksSection({ triggerEntry, slideProgressRef }: Props) {
  const rootRef = useRef<HTMLElement>(null)
  const carouselRegionRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([])

  const [beat, setBeat] = useState(0)
  const entryFired = useRef(false)
  const timers = useRef<number[]>([])

  // Hovered / active project for detail panel
  const [activeProject, setActiveProject] = useState<Project | null>(null)

  // Default showcase: when nothing is hovered, the right side auto-cycles through
  // the featured projects (each with its own animation) instead of sitting empty.
  const [autoIndex, setAutoIndex] = useState(0)
  const [detailHover, setDetailHover] = useState(false)
  const [reducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const hoverLeaveTimer = useRef<number | null>(null)
  const touchDeselectTimer = useRef<number | null>(null)

  // Carousel physics & animation refs
  const thetaRef = useRef(0)
  const targetThetaRef = useRef(0)
  const isTweeningRef = useRef(false)
  const tweenStartTimeRef = useRef(0)
  const tweenStartThetaRef = useRef(0)
  const tweenEndThetaRef = useRef(0)

  const isHoveredRef = useRef(false)
  const isDetailHoveredRef = useRef(false)
  const pauseUntilRef = useRef(0)
  const currentVelocityRef = useRef(BASE_VELOCITY)

  const isVisibleRef = useRef(false)
  const isReducedMotionRef = useRef(false)
  const rafRef = useRef(0)
  const lastTimeRef = useRef(0)

  // Cached dimensions
  const dimsRef = useRef({ w: 400, h: 400, rx: 140, ry: 90 })

  // ── Entry animation schedule ──
  const fireEntry = useCallback(() => {
    if (entryFired.current) return
    entryFired.current = true

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timers.current.push(window.setTimeout(() => setBeat(4), 0))
      return
    }

    const schedule: Array<[number, number]> = [
      [100, 1], // label rises
      [250, 2], // line 1 "GROW MORE WITH": words rise out of a mask with a soft blur-in
      [850, 3], // line 2 "VEBMORE": letters flip in, green glow pulse, underline draws
      [1500, 4], // carousel + showcase fade in
    ]

    schedule.forEach(([ms, n]) => {
      timers.current.push(
        window.setTimeout(() => setBeat((prev) => Math.max(prev, n)), ms),
      )
    })
  }, [])

  useEffect(() => {
    if (triggerEntry) fireEntry()
  }, [triggerEntry, fireEntry])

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
      { threshold: 0.15 },
    )
    observer.observe(el)

    return () => {
      observer.disconnect()
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
  }, [triggerEntry, fireEntry])

  const shown = (n: number) => beat >= n

  // ── Reduced motion check ──
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    isReducedMotionRef.current = mq.matches
    const update = (e: MediaQueryListEvent) => {
      isReducedMotionRef.current = e.matches
    }
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // ── Measure carousel region ──
  useEffect(() => {
    const region = carouselRegionRef.current
    if (!region) return

    const measure = () => {
      const w = region.clientWidth || 400
      const h = region.clientHeight || 400
      // Cards are landscape, approximately 140px wide x 105px high.
      const cardW = Math.min(Math.max(w * 0.28, 112), 168)
      const cardH = cardW * (3 / 4)
      const rx = Math.max((w - cardW) * 0.44, 40)
      const ry = Math.max((h - cardH) * 0.42, 30)
      dimsRef.current = { w, h, rx, ry }
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(region)
    return () => ro.disconnect()
  }, [])

  // ── Render transforms for cards ──
  const applyCardTransforms = useCallback((thetaDeg: number) => {
    const { rx, ry } = dimsRef.current
    const count = featuredProjects.length

    for (let i = 0; i < count; i++) {
      const el = cardRefs.current[i]
      if (!el) continue

      const phiDeg = thetaDeg + i * (360 / count)
      const phiRad = (phiDeg * Math.PI) / 180

      // Before tilt: x = Rx * sin φ, y = -Ry * cos φ
      const x0 = rx * Math.sin(phiRad)
      const y0 = -ry * Math.cos(phiRad)
      const w = Math.cos(phiRad) // depth: +1 front, -1 back

      // Tilt around Z axis by AXIS_TILT_DEG
      const x = x0 * COS_TILT - y0 * SIN_TILT
      const y = x0 * SIN_TILT + y0 * COS_TILT

      const normDepth = (w + 1) / 2 // 0 (back) to 1 (front)
      const scale = 0.58 + 0.42 * normDepth
      const opacity = 0.28 + 0.72 * normDepth
      const zIndex = Math.round(normDepth * 30) + 1
      const rotY = Math.sin(phiRad) * 12

      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)}) rotateY(${rotY.toFixed(1)}deg)`
      el.style.opacity = opacity.toFixed(3)
      el.style.zIndex = String(zIndex)
    }
  }, [])

  // ── Orbit rAF Loop ──
  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting
      },
      { threshold: 0.05 },
    )
    observer.observe(el)

    const loop = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1)
      lastTimeRef.current = timestamp

      const slideQ = slideProgressRef?.current ?? 0
      const isPanelActive = isVisibleRef.current && slideQ < 0.98

      if (isPanelActive && !isReducedMotionRef.current) {
        // Tweening from arrow click
        if (isTweeningRef.current) {
          const elapsed = timestamp - tweenStartTimeRef.current
          const progress = Math.min(elapsed / 700, 1)
          // cubic ease-in-out
          const eased =
            progress < 0.5
              ? 4 * progress * progress * progress
              : 1 - Math.pow(-2 * progress + 2, 3) / 2

          thetaRef.current =
            tweenStartThetaRef.current +
            (tweenEndThetaRef.current - tweenStartThetaRef.current) * eased

          if (progress >= 1) {
            isTweeningRef.current = false
            thetaRef.current = tweenEndThetaRef.current % 360
            targetThetaRef.current = thetaRef.current
          }
        } else {
          // Normal auto-rotation with hover damping
          const isPaused =
            isHoveredRef.current ||
            timestamp < pauseUntilRef.current

          const targetVelocity = isPaused ? 0 : BASE_VELOCITY
          const rate = isPaused ? 0.35 : 0.6
          currentVelocityRef.current +=
            (targetVelocity - currentVelocityRef.current) * Math.min(dt / rate, 1)

          thetaRef.current = (thetaRef.current + currentVelocityRef.current * dt) % 360
          targetThetaRef.current = thetaRef.current
        }

        applyCardTransforms(thetaRef.current)
      } else if (isReducedMotionRef.current) {
        // Static staggered arrangement
        applyCardTransforms(0)
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(rafRef.current)
    }
  }, [applyCardTransforms, slideProgressRef])

  // ── Step Carousel (Arrows / Keys / Swipe) ──
  const stepSlot = useCallback(
    (direction: 1 | -1) => {
      const now = performance.now()
      pauseUntilRef.current = now + 3000 // pause 3s after arrow

      if (isReducedMotionRef.current) {
        thetaRef.current = (thetaRef.current + direction * DEG_PER_SLOT) % 360
        targetThetaRef.current = thetaRef.current
        applyCardTransforms(thetaRef.current)
        return
      }

      tweenStartTimeRef.current = now
      tweenStartThetaRef.current = thetaRef.current
      tweenEndThetaRef.current = thetaRef.current + direction * DEG_PER_SLOT
      isTweeningRef.current = true
    },
    [applyCardTransforms],
  )

  // ── Default showcase auto-advance ──
  const autoPlaying = shown(4) && !activeProject && !detailHover && !reducedMotion
  useEffect(() => {
    if (!autoPlaying) return
    const id = window.setInterval(() => {
      if (document.hidden || !isVisibleRef.current) return
      if ((slideProgressRef?.current ?? 0) > 0.5) return
      setAutoIndex((i) => (i + 1) % featuredProjects.length)
    }, SHOWCASE_MS)
    // Depends on autoIndex so a manual jump restarts the countdown.
    return () => window.clearInterval(id)
  }, [autoPlaying, autoIndex, slideProgressRef])

  const jumpTo = (i: number) => {
    setAutoIndex(i)
    if (activeProject) setActiveProject(featuredProjects[i])
  }

  // ── Hover Intent Handlers ──
  const handleCardMouseEnter = (project: Project) => {
    if (hoverLeaveTimer.current) {
      window.clearTimeout(hoverLeaveTimer.current)
      hoverLeaveTimer.current = null
    }
    isHoveredRef.current = true
    setActiveProject(project)
    // Resume the showcase from this project when the pointer leaves.
    const idx = featuredProjects.indexOf(project)
    if (idx >= 0) setAutoIndex(idx)
  }

  const handleCardMouseLeave = () => {
    isHoveredRef.current = false
    hoverLeaveTimer.current = window.setTimeout(() => {
      if (!isDetailHoveredRef.current) {
        setActiveProject(null)
      }
    }, 300)
  }

  const handleDetailMouseEnter = () => {
    if (hoverLeaveTimer.current) {
      window.clearTimeout(hoverLeaveTimer.current)
      hoverLeaveTimer.current = null
    }
    isDetailHoveredRef.current = true
    setDetailHover(true)
  }

  const handleDetailMouseLeave = () => {
    isDetailHoveredRef.current = false
    setDetailHover(false)
    hoverLeaveTimer.current = window.setTimeout(() => {
      if (!isHoveredRef.current) {
        setActiveProject(null)
      }
    }, 300)
  }

  // ── Touch Tap Handler ──
  const handleCardTouch = (project: Project) => {
    setActiveProject(project)
    const idx = featuredProjects.indexOf(project)
    if (idx >= 0) setAutoIndex(idx)
    isHoveredRef.current = true
    if (touchDeselectTimer.current) window.clearTimeout(touchDeselectTimer.current)
    touchDeselectTimer.current = window.setTimeout(() => {
      setActiveProject(null)
      isHoveredRef.current = false
    }, 8000)
  }

  // Touch Swipe
  const touchStartXRef = useRef<number | null>(null)
  const onTouchStart = (e: TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX
  }
  const onTouchEnd = (e: TouchEvent) => {
    if (touchStartXRef.current === null) return
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current
    if (Math.abs(deltaX) > 40) {
      stepSlot(deltaX < 0 ? 1 : -1)
    }
    touchStartXRef.current = null
  }

  // Keyboard navigation
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      stepSlot(-1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      stepSlot(1)
    }
  }

  const displayProject: Project = activeProject ?? featuredProjects[autoIndex]
  const displayIndex = activeProject ? featuredProjects.indexOf(activeProject) : autoIndex
  const displayFx: FxKind = pickFx(displayProject, displayIndex)
  const isShowcase = !activeProject

  return (
    <section ref={rootRef} className="wk-root" aria-labelledby="wk-heading">
      <div className="wk-grid-bg" aria-hidden="true" />

      <div className="wk-layout">
        {/* ── LEFT COLUMN: Header & Carousel ── */}
        <div className="wk-left-col">
          <div className="wk-head">
            <p className={`wk-label wk-rise${shown(1) ? ' is-in' : ''}`}>
              <span>WORKS</span>
              <span className="wk-quotes" aria-hidden="true">
                &ldquo;&rdquo;
              </span>
            </p>

            <h2
              id="wk-heading"
              className="wk-title"
              aria-label={`${TITLE_WORDS.join(' ')} ${MARK}`}
            >
              {/* Line 1: words rise out of a mask with a soft blur-in */}
              <span className="wk-title-line" aria-hidden="true">
                {TITLE_WORDS.map((w, i) => (
                  <span className="wk-word-mask" key={w}>
                    <span
                      className={`wk-word${shown(2) ? ' is-in' : ''}`}
                      style={{ transitionDelay: `${i * 110}ms` }}
                    >
                      {w}
                    </span>
                  </span>
                ))}
              </span>

              {/* Line 2: letters flip in one by one, pulse green, underline draws */}
              <span className="wk-title-line" aria-hidden="true">
                <span className="wk-mark">
                  {MARK.split('').map((ch, i) => (
                    <span className="wk-char-mask" key={`${ch}-${i}`}>
                      <span
                        className={`wk-char${shown(3) ? ' is-in' : ''}`}
                        style={{ ['--i' as string]: i } as CSSProperties}
                      >
                        {ch}
                      </span>
                    </span>
                  ))}
                  <span className={`wk-title-rule${shown(3) ? ' is-in' : ''}`} />
                </span>
              </span>
            </h2>
          </div>

          {/* Diagonal Orbit Carousel Region */}
          <div
            ref={carouselRegionRef}
            className={`wk-carousel-wrap wk-fade${shown(4) ? ' is-in' : ''}`}
            tabIndex={0}
            role="region"
            aria-label="Featured projects carousel"
            onKeyDown={onKeyDown}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            {/* Tilted orbit track ring */}
            <div className="wk-orbit-track" aria-hidden="true" />

            {/* Orbiting Cards */}
            <div className="wk-cards-orbit">
              {featuredProjects.map((p, idx) => (
                <a
                  key={p.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el
                  }}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`wk-card${activeProject?.id === p.id ? ' is-active' : ''}${isShowcase && displayProject.id === p.id ? ' is-spotlight' : ''}`}
                  data-cursor="view"
                  style={{ background: p.gradient }}
                  onMouseEnter={() => handleCardMouseEnter(p)}
                  onMouseLeave={handleCardMouseLeave}
                  onFocus={() => handleCardMouseEnter(p)}
                  onBlur={handleCardMouseLeave}
                  onTouchStart={() => handleCardTouch(p)}
                  aria-label={`${p.name} — ${p.role}`}
                >
                  {p.image && (
                    <img
                      className="wk-card-image"
                      src={p.image}
                      alt={`${p.name} — ${p.role} website preview`}
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <span className="wk-card-index">0{idx + 1}</span>
                  <span className="wk-card-name">{p.name}</span>
                </a>
              ))}
            </div>

            {/* Carousel Arrow Controls */}
            <button
              type="button"
              className="wk-arrow-btn wk-arrow-prev"
              onClick={() => stepSlot(-1)}
              aria-label="Previous project"
            >
              ‹
            </button>
            <button
              type="button"
              className="wk-arrow-btn wk-arrow-next"
              onClick={() => stepSlot(1)}
              aria-label="Next project"
            >
              ›
            </button>
          </div>
        </div>

        {/* ── RIGHT COLUMN: Detail Stage & More Works Button ── */}
        <div
          className={`wk-right-col wk-fade${shown(4) ? ' is-in' : ''}`}
          onMouseEnter={handleDetailMouseEnter}
          onMouseLeave={handleDetailMouseLeave}
        >
          <div className="wk-detail-container">
            {/* Showcase selector: segments fill while auto-playing */}
            <div className="wk-showcase-nav" role="group" aria-label="Featured project selector">
              <span className="wk-showcase-status">
                <span className="wk-prompt-pulse" aria-hidden="true" />
                {isShowcase ? 'NOW SHOWING' : 'SELECTED'}
              </span>
              <div className="wk-showcase-segs">
                {featuredProjects.map((p, i) => {
                  const current = i === displayIndex
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`wk-seg${i < displayIndex ? ' is-done' : ''}${current ? ' is-current' : ''}${current && autoPlaying ? ' is-playing' : ''}`}
                      style={{ ['--wk-cycle' as string]: `${SHOWCASE_MS}ms` } as CSSProperties}
                      onClick={() => jumpTo(i)}
                      aria-label={`Show ${p.name}`}
                      aria-current={current ? 'true' : undefined}
                    >
                      <span className="wk-seg-fill" key={current ? `${p.id}-${autoPlaying}` : p.id} />
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="wk-detail-active" key={displayProject.id}>
              <div
                className={`wk-plate wk-fx-${displayFx}`}
                style={{ background: displayProject.gradient }}
              >
                {displayProject.image && (
                  <img
                    className="wk-plate-image"
                    src={displayProject.image}
                    alt={`${displayProject.name} — ${displayProject.role} interactive project preview`}
                    loading="lazy"
                    decoding="async"
                  />
                )}
                {/* Project-specific animation overlay */}
                <div className="wk-fx" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <span className="wk-plate-index">
                  0{displayIndex + 1} / 0{featuredProjects.length}
                </span>
              </div>

              <div className="wk-detail-meta-block">
                <div className="wk-detail-head">
                  <span className="wk-detail-index">
                    0{displayIndex + 1} / 0{featuredProjects.length}
                  </span>
                  <h3 className="wk-detail-name">{displayProject.name}</h3>
                  <p className="wk-detail-meta">
                    YEAR: {displayProject.year} · ROLE: {displayProject.role}
                  </p>
                </div>

                <p className="wk-detail-desc">{displayProject.description}</p>

                <div className="wk-detail-tags">
                  {displayProject.tags.map((t) => (
                    <span key={t} className="wk-tag-chip">
                      {t}
                    </span>
                  ))}
                </div>

                <div className="wk-detail-actions">
                  <p className="wk-detail-hint">
                    {isShowcase
                      ? 'HOVER A PROJECT TO TAKE CONTROL · CLICK TO VISIT ↗'
                      : 'CLICK THE ROTATING PROJECT TO VISIT IT ↗'}
                  </p>
                  <div className="wk-project-actions">
                    <a
                      href={displayProject.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wk-visit-btn"
                    >
                      LIVE ↗
                    </a>
                    {displayProject.secondaryUrl && (
                      <a
                        href={displayProject.secondaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="wk-visit-btn"
                      >
                        DESIGN ↗
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MORE DESIGNS & WORK ↗ Pill Link */}
          <div className="wk-more-wrap">
            <Link to="/works" className="wk-more-btn">
              MORE DESIGNS &amp; WORK ↗
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}