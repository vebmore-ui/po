/* ------------------------------------------------------------------
   VEBMORE — Tech stack data
   Row-major order (5 × 3) drives the diagonal wave pop sequence.
   Icons are inline SVG paths from `simple-icons` (CC0), imported by
   name so the bundle carries only the glyphs that are rendered.
   ------------------------------------------------------------------ */

import {
  siReact,
  siNextdotjs,
  siVite,
  siReactrouter,
  siRemix,
  siTailwindcss,
  siJavascript,
  siTypescript,
  siPython,
  siNodedotjs,
  siGreensock,
  siThreedotjs,
  siFigma,
  siGit,
} from 'simple-icons'

export interface TechIcon {
  /** SVG path data drawn inside a 24×24 viewBox. */
  path: string
}

export interface TechItem {
  id: string
  name: string
  /** Index shown on the tile (01–15). */
  code: string
  /** Functional domain, revealed in place of the name on hover. */
  domain: string
  /** Present when a simple-icons glyph exists; absent → monogram fallback. */
  icon?: TechIcon
  /** Two-letter fallback shown when no glyph exists (e.g. Canva). */
  monogram?: string
}

/**
 * Row-major, five per row — this exact order drives the diagonal wave.
 *
 * Canva uses a monogram fallback because `simple-icons` does not ship
 * a Canva mark in the installed version.
 */
export const techStack: TechItem[] = [
  // ── Row 1 ──
  { id: 'react', name: 'React', code: '01', domain: 'UI Architecture', icon: { path: siReact.path } },
  { id: 'nextjs', name: 'Next.js', code: '02', domain: 'Full-Stack SSR', icon: { path: siNextdotjs.path } },
  { id: 'vite', name: 'Vite', code: '03', domain: 'Build Engine', icon: { path: siVite.path } },
  { id: 'react-router', name: 'React Router', code: '04', domain: 'Client Routing', icon: { path: siReactrouter.path } },
  { id: 'remix', name: 'Remix', code: '05', domain: 'Edge Framework', icon: { path: siRemix.path } },

  // ── Row 2 ──
  { id: 'tailwind', name: 'Tailwind CSS', code: '06', domain: 'Design Systems', icon: { path: siTailwindcss.path } },
  { id: 'javascript', name: 'JavaScript', code: '07', domain: 'Core Runtime', icon: { path: siJavascript.path } },
  { id: 'typescript', name: 'TypeScript', code: '08', domain: 'Type-Safe Logic', icon: { path: siTypescript.path } },
  { id: 'python', name: 'Python', code: '09', domain: 'AI & Automation', icon: { path: siPython.path } },
  { id: 'nodejs', name: 'Node.js', code: '10', domain: 'Server Runtime', icon: { path: siNodedotjs.path } },

  // ── Row 3 ──
  { id: 'gsap', name: 'GSAP', code: '11', domain: 'Kinetic Motion', icon: { path: siGreensock.path } },
  { id: 'threejs', name: 'Three.js', code: '12', domain: 'WebGL & 3D', icon: { path: siThreedotjs.path } },
  { id: 'figma', name: 'Figma', code: '13', domain: 'Interface Craft', icon: { path: siFigma.path } },
  { id: 'canva', name: 'Canva', code: '14', domain: 'Visual Assets', monogram: 'CA' },
  { id: 'git', name: 'Git', code: '15', domain: 'Version Control', icon: { path: siGit.path } },
]

/** Column count on desktop; used for the diagonal wave stagger maths. */
export const TECH_COLUMNS = 5

/** Delay per diagonal wave step in the pop sequence. */
export const TECH_POP_STAGGER_MS = 65

/** Duration of one tile's pop, matched to `--ts-pop-ms` in techstack.css. */
export const TECH_POP_DURATION_MS = 520