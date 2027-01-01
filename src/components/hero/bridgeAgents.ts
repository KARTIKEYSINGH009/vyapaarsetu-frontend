export type AgentId = 'echo' | 'pico' | 'kito' | 'moss' | 'aster' | 'tally'

export interface BridgeAgentData {
  id: AgentId
  /** Exact file index matching public/body{index}.webp */
  index: 0 | 1 | 2 | 3 | 4 | 5
  name: string
  role: string
  oneLine: string
  /** Exact public path used by Mascot.tsx in vyapaarsetu-frontend */
  src: string
  alt: string
  priority: boolean
  /**
   * Face center coordinates directly derived from vyapaarsetu-frontend/src/app/(frontend)/styles.css
   * (.b0..b5 --cy values). body0.webp..body5.webp are intentionally faceless 512x512 RGBA transparent
   * front-facing felt bodies, so crisp vector eyes & mouth are rendered on top and genuinely blink.
   */
  eyeY: string
  mouthY: string
  /** Subtle white rim on Echo's dark teal body so black eyes stay crisp in both themes */
  darkBodyRim?: boolean
  /** Consistent visual scale across the 6 silhouettes so headphones/ears/beanie read as one crew */
  scale: number
  /** Staggered idle timings (seconds) so six agents never breathe or blink in sync */
  breatheDur: number
  blinkDelay: number
  blinkRepeatDelay: number
}

/**
 * Display order along the bridge (workflow order left -> right):
 * Echo (body0) -> Moss (body3) -> Pico (body1) -> Tally (body5) -> Aster (body4) -> Kito (body2)
 * Exact mapping verified against image-977aaaf8.jpg and body0.webp..body5.webp:
 *   body0 = Echo  (teal body, cream headphones)
 *   body1 = Pico  (cream body, rust bandana)
 *   body2 = Kito  (orange body, dark beanie)
 *   body3 = Moss  (sage body, leaf ears)
 *   body4 = Aster (blue star, cream scarf)
 *   body5 = Tally (cream bear, teal overalls)
 */
export const BRIDGE_STORY_AGENTS: readonly BridgeAgentData[] = [
  {
    id: 'echo',
    index: 0,
    name: 'Echo',
    role: 'Finds both sides',
    oneLine: 'Searches suppliers and customers for your exact need.',
    src: '/body0.webp',
    alt: 'Echo, teal felt teammate with cream headphones who finds suppliers and customers',
    priority: true,
    eyeY: '47%',
    mouthY: '51%',
    darkBodyRim: true,
    scale: 1.0,
    breatheDur: 3.9,
    blinkDelay: 0.7,
    blinkRepeatDelay: 4.1,
  },
  {
    id: 'moss',
    index: 3,
    name: 'Moss',
    role: 'Connects supply & demand',
    oneLine: 'Links both sides hand-to-hand and pools small orders safely.',
    src: '/body3.webp',
    alt: 'Moss, sage felt teammate with upright leaf ears who connects supply and demand',
    priority: true,
    eyeY: '48%',
    mouthY: '52%',
    scale: 1.02,
    breatheDur: 3.5,
    blinkDelay: 1.8,
    blinkRepeatDelay: 4.6,
  },
  {
    id: 'pico',
    index: 1,
    name: 'Pico',
    role: 'Drafts messages',
    oneLine: 'Writes quotes, orders, and follow-ups — draft only until you OK.',
    src: '/body1.webp',
    alt: 'Pico, cream felt teammate wearing a rust bandana who drafts messages and order notes',
    priority: false,
    eyeY: '39%',
    mouthY: '43%',
    scale: 1.02,
    breatheDur: 3.3,
    blinkDelay: 2.5,
    blinkRepeatDelay: 3.8,
  },
  {
    id: 'tally',
    index: 5,
    name: 'Tally',
    role: 'Checks the maths',
    oneLine: 'Verifies unit price, delivery, and total in exact integer paise.',
    src: '/body5.webp',
    alt: 'Tally, cream felt bear in teal overalls who checks every rupee',
    priority: true,
    eyeY: '45%',
    mouthY: '49%',
    scale: 1.02,
    breatheDur: 4.2,
    blinkDelay: 3.1,
    blinkRepeatDelay: 5.0,
  },
  {
    id: 'aster',
    index: 4,
    name: 'Aster',
    role: 'Blocks hidden costs',
    oneLine: 'Catches surprise fees and unsafe terms before they reach you.',
    src: '/body4.webp',
    alt: 'Aster, blue felt star wearing a cream scarf who blocks hidden costs',
    priority: false,
    eyeY: '39%',
    mouthY: '43%',
    scale: 1.04,
    breatheDur: 3.7,
    blinkDelay: 1.4,
    blinkRepeatDelay: 4.8,
  },
  {
    id: 'kito',
    index: 2,
    name: 'Kito',
    role: 'Gets your approval',
    oneLine: 'Brings the final checked plan to you — nothing moves without your yes.',
    src: '/body2.webp',
    alt: 'Kito, orange felt teammate in a dark knit beanie who asks for owner approval',
    priority: true,
    eyeY: '52%',
    mouthY: '56%',
    scale: 1.0,
    breatheDur: 4.0,
    blinkDelay: 2.2,
    blinkRepeatDelay: 5.2,
  },
] as const

export interface StoryBeat {
  id: number
  startSec: number
  pauseSec: number
  label: string
  activeAgent: AgentId | null
  caption: string
}

/**
 * 9 concrete cause-and-effect beats (17.0s once -> calm living idle).
 * Neutral any-business example: handloom cotton stoles (any-business example).
 */
export const STORY_BEATS: readonly StoryBeat[] = [
  { id: 1, startSec: 0.0, pauseSec: 1.2, label: 'Owner need', activeAgent: null, caption: 'A customer asks for 40 cotton stoles under ₹450 each.' },
  { id: 2, startSec: 1.8, pauseSec: 3.2, label: 'Echo finds', activeAgent: 'echo', caption: 'Echo matches a local weaver and this customer.' },
  { id: 3, startSec: 3.5, pauseSec: 4.9, label: 'Moss links', activeAgent: 'moss', caption: 'Moss links both sides hand-to-hand across the gap.' },
  { id: 4, startSec: 5.2, pauseSec: 6.7, label: 'Pico drafts', activeAgent: 'pico', caption: 'Pico writes the quote note — draft only.' },
  { id: 5, startSec: 7.0, pauseSec: 8.5, label: 'Tally checks', activeAgent: 'tally', caption: 'Tally checks exact maths: ₹17,000 + ₹800 delivery.' },
  { id: 6, startSec: 8.8, pauseSec: 10.4, label: 'Aster blocks', activeAgent: 'aster', caption: 'Aster catches and blocks an unlisted ₹1,200 fee.' },
  { id: 7, startSec: 11.0, pauseSec: 12.4, label: 'Kito approves', activeAgent: 'kito', caption: 'Kito asks the owner — approved before anything moves.' },
  { id: 8, startSec: 12.9, pauseSec: 14.2, label: 'Match crosses', activeAgent: 'moss', caption: 'The confirmed order crosses the bridge to the weaver.' },
  { id: 9, startSec: 14.8, pauseSec: 16.9, label: 'Goods & pay', activeAgent: null, caption: 'Goods cross right, payment crosses left — both sides win.' },
] as const
