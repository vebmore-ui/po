// pricing/pricingData.ts
/**
 * PRICING & PLANS DATA
 *
 * Tier definitions, structured comparison specs, and deliverables matching VEBMORE's studio standards.
 */

import { PHONES } from '../contact/contactData'

export interface PlanFeature {
  lead: string
  text: string
  highlight?: boolean
}

export interface PlanSpecMetric {
  label: string
  value: string
  accent?: boolean
}

export interface PricingPlan {
  id: string
  index: string
  name: string
  tagline: string
  category: string
  price: string
  priceNumeric: number
  priceSuffix?: string
  popular?: boolean
  maintenance: string
  maintenanceShort: string
  pages: string
  pagesShort: string
  hosting: string
  hostingShort: string
  specs: [PlanSpecMetric, PlanSpecMetric, PlanSpecMetric]
  includesPrefix?: string
  features: PlanFeature[]
  ctaText: string
  whatsappGreeting: string
}

export interface SpecializedDeliverable {
  title: string
  detail: string
}

export interface SpecializedTier {
  id: string
  index: string
  name: string
  badge: string
  tagline: string
  price: string
  priceNote: string
  maintenance: string
  deliverables: SpecializedDeliverable[]
  ctaText: string
  whatsappGreeting: string
}

export interface ComparisonRow {
  feature: string
  starter: string
  pro: string
  plus: string
  specialized: string
}

const PRIMARY_PHONE_DIGITS = PHONES[0]?.digits ?? '919427550414'

export function buildPricingWhatsappUrl(greeting: string): string {
  return `https://wa.me/${PRIMARY_PHONE_DIGITS}?text=${encodeURIComponent(greeting)}`
}

export const CORE_PLANS: PricingPlan[] = [
  {
    id: 'starter',
    index: '01',
    name: 'STARTER',
    category: 'SPRINT PRESENCE',
    tagline: 'High-impact landing page & concise studio presence.',
    price: '₹5,999',
    priceNumeric: 5999,
    priceSuffix: 'One-Time',
    maintenance: '6 Months Free Maintenance',
    maintenanceShort: '6 Mos Free',
    pages: 'Up to 2 Web Pages (1 Long Scrollable + 1 Short Sub-Page)',
    pagesShort: 'Up to 2 Pages',
    hosting: 'Free Hosting Included · Domain Charges Differ (At Actuals)',
    hostingShort: 'Free Hosting',
    specs: [
      { label: 'Pages', value: 'Up to 2' },
      { label: 'Free Care', value: '6 Months', accent: true },
      { label: 'Hosting', value: 'Free Cloud' },
    ],
    features: [
      {
        lead: 'Up to 2 web pages',
        text: '(1 long scrollable + 1 short sub-page)',
      },
      {
        lead: '6 months free studio maintenance',
        text: 'included post-launch',
        highlight: true,
      },
      {
        lead: 'Free high-speed cloud hosting',
        text: '(domain charges at actuals)',
      },
      {
        lead: 'Responsive architecture',
        text: 'across mobile, tablet & desktop',
      },
      {
        lead: 'Sub-second Core Web Vitals',
        text: 'speed & SEO foundation',
      },
      {
        lead: 'Direct WhatsApp integration',
        text: 'for instant customer inquiries',
        highlight: true,
      },
    ],
    ctaText: 'Start with Starter ↗',
    whatsappGreeting: `Hello VEBMORE,

I would like to get started with the STARTER Plan (₹5,999).

• Scope: Landing Page / Studio Presence (Up to 2 web pages)
• Included: 6 Months Free Maintenance + Free Cloud Hosting
• Contact Integration: Direct WhatsApp

Please share the onboarding details and kickoff timeline.`,
  },
  {
    id: 'pro',
    index: '02',
    name: 'PRO',
    category: 'STUDIO STANDARD',
    tagline: 'Complete digital narrative with bespoke motion choreography.',
    price: '₹11,999',
    priceNumeric: 11999,
    priceSuffix: 'One-Time',
    popular: true,
    maintenance: '1 Year Free Maintenance',
    maintenanceShort: '1 Yr Free',
    pages: '5–7 Web Pages (Up to 3 Extendable Long-Scroll Pages)',
    pagesShort: '5–7 Pages',
    hosting: 'Free Hosting Included · Domain Charges Differ (At Actuals)',
    hostingShort: 'Free Hosting',
    specs: [
      { label: 'Pages', value: '5–7 Pages' },
      { label: 'Free Care', value: '1 Full Year', accent: true },
      { label: 'Hosting', value: 'Free Cloud' },
    ],
    includesPrefix: 'Everything in Starter, upgraded with:',
    features: [
      {
        lead: 'Up to 5–7 web pages',
        text: '(up to 3 extendable long-scroll pages)',
      },
      {
        lead: '1 year free studio maintenance',
        text: '& priority content updates',
        highlight: true,
      },
      {
        lead: 'High-class animations',
        text: '& choreographed scroll effects',
        highlight: true,
      },
      {
        lead: 'Smart contact buttons',
        text: 'with pre-filled WhatsApp messaging',
      },
      {
        lead: 'Interactive contact form',
        text: 'with automated input validation',
        highlight: true,
      },
      {
        lead: 'Free high-speed cloud hosting',
        text: '(domain charges at actuals)',
      },
    ],
    ctaText: 'Choose Pro Plan ↗',
    whatsappGreeting: `Hello VEBMORE,

I am interested in building our digital presence with the PRO Plan (₹11,999).

• Scope: 5–7 Web Pages (Up to 3 extendable long-scroll pages)
• Features: Bespoke Animation & Choreographed Scroll Effects
• Included: 1 Year Free Maintenance + Cloud Hosting + Custom Contact Form

Let's discuss my project details and get started.`,
  },
  {
    id: 'plus',
    index: '03',
    name: 'PLUS',
    category: 'FLAGSHIP SYSTEM',
    tagline: 'Flagship web platform with custom CMS & dedicated media server.',
    price: '₹24,499',
    priceNumeric: 24499,
    priceSuffix: 'One-Time',
    maintenance: '2 Years Free Maintenance',
    maintenanceShort: '2 Yrs Free',
    pages: 'Up to 20 Extensive Web Pages',
    pagesShort: 'Up to 20 Pages',
    hosting: 'Free Hosting + Free Database Server for Image Storage',
    hostingShort: 'Hosting + DB',
    specs: [
      { label: 'Pages', value: 'Up to 20' },
      { label: 'Free Care', value: '2 Full Years', accent: true },
      { label: 'Server', value: 'Hosting + DB' },
    ],
    includesPrefix: 'Everything in Pro, scaled with:',
    features: [
      {
        lead: 'Up to 20 extensive web pages',
        text: 'for multi-service brands',
      },
      {
        lead: '2 years free studio maintenance',
        text: '& ongoing technical care',
        highlight: true,
      },
      {
        lead: 'Custom Admin Dashboard (CMS)',
        text: 'to edit details & add/delete images',
        highlight: true,
      },
      {
        lead: 'Free database server',
        text: 'dedicated for image storage',
        highlight: true,
      },
      {
        lead: 'Fluid scrollable storytelling',
        text: '& bespoke motion design',
      },
      {
        lead: 'Free hosting + Edge CDN',
        text: 'asset optimization (domain at actuals)',
      },
    ],
    ctaText: 'Build with Plus ↗',
    whatsappGreeting: `Hello VEBMORE,

I want to build our digital presence with the PLUS Flagship Platform (₹24,499).

• Scope: Up to 20 Web Pages
• Key Features: Custom Admin Dashboard (CMS) + Dedicated Image Storage Server
• Included: 2 Years Free Maintenance + Fluid Storytelling & CDN Optimization

Please let me know your availability for an architectural discussion.`,
  },
]

export const SPECIALIZED_TIER: SpecializedTier = {
  id: 'ecommerce-booking',
  index: '04',
  name: 'E-BOOKING / E-COMMERCE',
  badge: 'SPECIALIZED ARCHITECTURE',
  tagline:
    'Custom transactional engines, real-time booking systems, or end-to-end digital storefronts built for scale.',
  price: 'Starting from ₹31,999',
  priceNote: 'Final price decided upon architectural discussion',
  maintenance: '18 Months Free Maintenance',
  deliverables: [
    {
      title: 'Storefront or Booking Engine',
      detail: 'Full e-commerce catalog or real-time reservation system',
    },
    {
      title: 'Multi-Gateway Payments',
      detail: 'Seamless UPI, Cards & NetBanking checkout',
    },
    {
      title: 'Inventory & Slot Scheduling',
      detail: 'Dynamic stock tracking or appointment calendar control',
    },
    {
      title: 'Admin Order Analytics',
      detail: 'Central dashboard for sales, bookings & customer data',
    },
    {
      title: 'Automated Alerts',
      detail: 'Instant Email & WhatsApp order/booking confirmations',
    },
    {
      title: '18 Months Free Care + Cloud DB',
      detail: 'Dedicated database server, monitoring & maintenance',
    },
  ],
  ctaText: 'Discuss Architecture ↗',
  whatsappGreeting: `Hello VEBMORE,

I would like to discuss a custom project for the E-BOOKING / E-COMMERCE Tier (Starting from ₹31,999).

• Architecture: E-Commerce Storefront / Real-Time Booking & Reservation Engine
• Deliverables: Payment Processing, Inventory / Appointments & Admin Analytics
• Included: 18 Months Dedicated Maintenance & Cloud Infrastructure

Let's schedule an architectural discussion to finalize our scope and quotation.`,
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    feature: 'Investment',
    starter: '₹5,999 One-Time',
    pro: '₹11,999 One-Time',
    plus: '₹24,499 One-Time',
    specialized: 'From ₹31,999',
  },
  {
    feature: 'Page Scope',
    starter: 'Up to 2 Pages (1 Long + 1 Short)',
    pro: '5–7 Pages (Up to 3 Long-Scroll)',
    plus: 'Up to 20 Extensive Pages',
    specialized: 'Custom Full-Stack Platform',
  },
  {
    feature: 'Free Maintenance',
    starter: '6 Months Free',
    pro: '1 Year Free',
    plus: '2 Years Free',
    specialized: '18 Months Free',
  },
  {
    feature: 'Hosting & Storage',
    starter: 'Free Cloud Hosting*',
    pro: 'Free Cloud Hosting*',
    plus: 'Free Hosting + Image DB Server*',
    specialized: 'Dedicated Cloud + Database',
  },
  {
    feature: 'Motion & Animations',
    starter: 'Clean Responsive Polish',
    pro: 'Choreographed Scroll Effects',
    plus: 'Fluid Scroll Storytelling',
    specialized: 'Custom Interactive UX',
  },
  {
    feature: 'Leads & Forms',
    starter: 'Direct WhatsApp Button',
    pro: 'Pre-filled WhatsApp + Validated Form',
    plus: 'Pre-filled WhatsApp + Validated Form',
    specialized: 'Auto Email / WhatsApp Alerts',
  },
  {
    feature: 'Admin Dashboard',
    starter: '—',
    pro: '—',
    plus: 'Full Content & Image Manager',
    specialized: 'Orders, Inventory & Analytics',
  },
  {
    feature: 'Payments & Booking',
    starter: '—',
    pro: '—',
    plus: '—',
    specialized: 'UPI, Cards, NetBanking & Slots',
  },
]