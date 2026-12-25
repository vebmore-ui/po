import { useRef, useEffect, useState } from 'react'
import WorksSection from './WorksSection'
import PricingSection from './PricingSection'
import ContactSection from './ContactSection'
import {
  HOLD_WORKS,
  VERTICAL_WORKS_PRICING,
  HOLD_PRICING,
  SLIDE_PRICING_CONTACT,
  HOLD_CONTACT,
} from '../sectionMap'
import './worksContactStage.css'

/**
 * Pinned stage: WORKS (with PRICING underneath) → CONTACT (from the left).
 *
 * DOM structure:
 * - Left panel (wc-panel-contact): ContactSection
 * - Right panel (wc-panel-main):
 *     Vertical track (wc-vertical-track):
 *       - WorksSection (top subpanel)
 *       - PricingSection (bottom subpanel, underneath Works)
 *
 * Track starts at translateX(-100vw), so the right panel (Works) is on screen.
 * Timeline:
 *   1. HOLD_WORKS (70svh): Works holds, carousel active.
 *   2. VERTICAL_WORKS_PRICING (90svh): wc-vertical-track moves translateY(0 -> -50%)
 *      Works scrolls up, and Pricing rises from UNDER Works.
 *   3. HOLD_PRICING (80svh): Pricing holds, fully interactive.
 *   4. SLIDE_PRICING_CONTACT (100svh): Track moves translateX(-100vw -> 0vw).
 *      Pricing exits right, and Contact enters from the LEFT (as it was originally!).
 *   5. HOLD_CONTACT (50svh): Contact holds, clock ticks, page ends.
 */

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

interface Props {
  currentRoute?: string
}

export default function WorksContactStage({ currentRoute = '/' }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const verticalTrackRef = useRef<HTMLDivElement>(null)
  const worksSubpanelRef = useRef<HTMLDivElement>(null)
  const separatorRef = useRef<HTMLDivElement>(null)
  const contactParallaxRef = useRef<HTMLDivElement>(null)

  const [worksTrigger, setWorksTrigger] = useState(false)
  const [pricingTrigger, setPricingTrigger] = useState(false)
  const [contactTrigger, setContactTrigger] = useState(false)
  // Pricing may scroll internally ONLY once it has fully settled on screen.
  // While it is still sliding in/out, the page scroll drives the stage instead.
  const [pricingSettled, setPricingSettled] = useState(false)
  const pricingSettledRef = useRef(false)

  const worksSlideRef = useRef(0)
  const rafRef = useRef(0)
  const worksFired = useRef(false)
  const pricingFired = useRef(false)
  const contactFired = useRef(false)

  // Total wrapper height: 490svh
  const wrapperSvh =
    100 +
    HOLD_WORKS +
    VERTICAL_WORKS_PRICING +
    HOLD_PRICING +
    SLIDE_PRICING_CONTACT +
    HOLD_CONTACT

  const isDisabled = useRef(false)
  useEffect(() => {
    const mq900 = window.matchMedia('(max-width: 900px)')
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const check = () => {
      isDisabled.current = mq900.matches || mqMotion.matches
      if (isDisabled.current) {
        setWorksTrigger(true)
        setPricingTrigger(true)
        setContactTrigger(true)
      }
    }
    check()
    mq900.addEventListener('change', check)
    mqMotion.addEventListener('change', check)
    return () => {
      mq900.removeEventListener('change', check)
      mqMotion.removeEventListener('change', check)
    }
  }, [])

  useEffect(() => {
    // Cached layout metrics: reading getBoundingClientRect / offsetHeight every
    // frame forces layout and makes the scroll stutter, so measure only when the
    // layout can actually change.
    let wrapTop = 0
    let sepHeight = Math.round(window.innerHeight * 0.28)
    let vh = window.innerHeight
    let lastScrollY = -1
    let lastVert = -1
    let lastHoriz = -1

    const measure = () => {
      const wrap = wrapRef.current
      if (!wrap) return
      vh = window.innerHeight
      wrapTop = wrap.getBoundingClientRect().top + window.scrollY
      sepHeight = separatorRef.current?.offsetHeight ?? Math.round(vh * 0.28)
      lastScrollY = -1 // force the next frame to re-apply transforms
    }
    measure()

    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    if (wrapRef.current) ro.observe(wrapRef.current)
    window.addEventListener('resize', measure)
    window.addEventListener('load', measure)

    const tick = () => {
      rafRef.current = requestAnimationFrame(tick)
      if (isDisabled.current) return

      const track = trackRef.current
      const vertTrack = verticalTrackRef.current
      if (!track || !vertTrack) return

      const y = window.scrollY
      if (y === lastScrollY) return // nothing moved: do no work
      lastScrollY = y

      const svh = vh / 100
      const s = clamp((y - wrapTop) / svh, 0, 1e6)

      // Works entry trigger: fire as soon as the stage starts rising into view
      // (not only once it is pinned), so the opening animation is actually seen.
      if (!worksFired.current && wrapTop - y <= vh * 0.6) {
        worksFired.current = true
        setWorksTrigger(true)
      }

      // Step 1: Vertical scroll Works -> Pricing
      const sVertStart = HOLD_WORKS
      const qVert = clamp((s - sVertStart) / VERTICAL_WORKS_PRICING, 0, 1)
      worksSlideRef.current = qVert

      // Step 2: Horizontal slide from Pricing to Contact (Contact enters from LEFT)
      const sHorizStart = sVertStart + VERTICAL_WORKS_PRICING + HOLD_PRICING
      const qHoriz = clamp((s - sHorizStart) / SLIDE_PRICING_CONTACT, 0, 1)

      if (qVert !== lastVert) {
        lastVert = qVert
        const easedVert = easeInOut(qVert)
        // Travel distance: full height of Works + separator buffer
        const travelY = vh + sepHeight
        vertTrack.style.transform = `translate3d(0, ${(-easedVert * travelY).toFixed(2)}px, 0)`

        // Works gracefully fades out as it scrolls up into the buffer
        if (worksSubpanelRef.current) {
          worksSubpanelRef.current.style.opacity = clamp(1 - qVert * 2.2, 0, 1).toFixed(3)
        }
      }

      if (qHoriz !== lastHoriz) {
        lastHoriz = qHoriz
        const easedHoriz = easeInOut(qHoriz)
        track.style.transform = `translate3d(${(-100 * (1 - easedHoriz)).toFixed(3)}vw, 0, 0)`

        // Contact parallax lag: -6vw -> 0 across the horizontal slide
        if (contactParallaxRef.current) {
          contactParallaxRef.current.style.transform = `translate3d(${((1 - easedHoriz) * -6).toFixed(3)}vw, 0, 0)`
        }
      }

      // Pricing entry trigger: fires at qVert >= 0.45, resets when scrolling back up (qVert < 0.20)
      if (qVert >= 0.45 && !pricingFired.current) {
        pricingFired.current = true
        setPricingTrigger(true)
      } else if (qVert < 0.2 && pricingFired.current) {
        pricingFired.current = false
        setPricingTrigger(false)
      }

      // Pricing is "settled" only when it is fully in place (vertical done, horizontal
      // not started). Small hysteresis so it doesn't flicker at the edges.
      const settled = pricingSettledRef.current
        ? qVert > 0.985 && qHoriz < 0.02
        : qVert >= 0.999 && qHoriz <= 0.0
      if (settled !== pricingSettledRef.current) {
        pricingSettledRef.current = settled
        setPricingSettled(settled)
      }

      // Contact entry trigger: fires at qHoriz >= 0.45, resets when scrolling back right (qHoriz < 0.20)
      if (qHoriz >= 0.45 && !contactFired.current) {
        contactFired.current = true
        setContactTrigger(true)
      } else if (qHoriz < 0.2 && contactFired.current) {
        contactFired.current = false
        setContactTrigger(false)
      }
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafRef.current)
      ro.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('load', measure)
    }
  }, [])

  return (
    <div
      ref={wrapRef}
      className="wc-wrap"
      style={{
        height: `${wrapperSvh}svh`,
        minHeight: `${wrapperSvh}vh`,
      }}
    >
      <div className="wc-pin">
        <div ref={trackRef} className="wc-track">
          {/* Contact panel: sits on the LEFT of the track, revealed as track moves right */}
          <div className="wc-panel wc-panel-contact">
            <div ref={contactParallaxRef} className="wc-parallax-layer">
              <ContactSection
                triggerEntry={contactTrigger}
                isStandalone={currentRoute === '/contact'}
              />
            </div>
          </div>

          {/* Right panel: holds Works and Pricing (underneath Works) */}
          <div className="wc-panel wc-panel-main">
            <div ref={verticalTrackRef} className="wc-vertical-track">
              <div ref={worksSubpanelRef} className="wc-subpanel wc-subpanel-works">
                <WorksSection
                  triggerEntry={worksTrigger}
                  slideProgressRef={worksSlideRef}
                />
              </div>

              {/* Dedicated breathing space & editorial separator between Works and Pricing */}
              <div
                ref={separatorRef}
                className="wc-vertical-separator"
                aria-hidden="true"
              >
                <div className="wc-separator-line" />
                <span className="wc-separator-tag">
                  // STUDIO PLANS & ARCHITECTURE
                </span>
              </div>

              <div className="wc-subpanel wc-subpanel-pricing">
                <PricingSection
                  triggerEntry={pricingTrigger}
                  scrollEnabled={isDisabled.current ? true : pricingSettled}
                  isStandalone={currentRoute === '/pricing'}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}