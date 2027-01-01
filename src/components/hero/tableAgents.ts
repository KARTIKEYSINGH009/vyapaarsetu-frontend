export interface TableAgent {
  id: 'echo' | 'pico' | 'kito' | 'moss' | 'aster' | 'tally';
  name: string;
  bodySrc: string;
  role: string;
  detail: string;
  /** Exact alpha-measured bottom transparent padding (%) from 512x512 RGBA file */
  bottomPadPct: number;
  /** Glossy button-eye SVG overlay position inside the 512x512 box (%) */
  faceCenterX: number;
  faceCenterY: number;
  mouthStyle: 'smile' | 'open';
  seatClass: 'echo' | 'pico' | 'kito' | 'moss' | 'aster' | 'tally';
  breatheDelaySec: number;
  blinkDelaySec: number;
  hoverTiltDeg: number;
}

/**
 * Exact seating around the wooden table matching Gemini_Generated_Image_c00f5a7463d346b8.png:
 * Back row (left -> right): Kito, Pico, Aster
 * Left side: Echo (mid-left by supplier directory), Moss (front-left corner)
 * Right side: Tally (front-right corner by clipboard & APPROVED stamp)
 */
export const TABLE_AGENTS: TableAgent[] = [
  {
    id: 'kito',
    name: 'Kito',
    bodySrc: '/body2.webp',
    role: 'Your personal lead',
    detail: 'Coordinates the team and brings back one clear offer for your yes.',
    bottomPadPct: 3.71,
    faceCenterX: 46.5,
    faceCenterY: 54.0,
    mouthStyle: 'open',
    seatClass: 'kito',
    breatheDelaySec: 0.0,
    blinkDelaySec: 2.3,
    hoverTiltDeg: -3,
  },
  {
    id: 'pico',
    name: 'Pico',
    bodySrc: '/body1.webp',
    role: 'Drafts & follows up',
    detail: 'Writes outreach notes to suppliers and follows up with customers.',
    bottomPadPct: 3.91,
    faceCenterX: 50.0,
    faceCenterY: 41.0,
    mouthStyle: 'smile',
    seatClass: 'pico',
    breatheDelaySec: 0.7,
    blinkDelaySec: 4.9,
    hoverTiltDeg: 2.5,
  },
  {
    id: 'aster',
    name: 'Aster',
    bodySrc: '/body4.webp',
    role: 'Checks terms & risks',
    detail: 'Spots hidden fees, missing tax lines, and delivery mismatches.',
    bottomPadPct: 8.01,
    faceCenterX: 50.0,
    faceCenterY: 40.5,
    mouthStyle: 'smile',
    seatClass: 'aster',
    breatheDelaySec: 1.2,
    blinkDelaySec: 6.1,
    hoverTiltDeg: 3,
  },
  {
    id: 'echo',
    name: 'Echo',
    bodySrc: '/body0.webp',
    role: 'Finds suppliers & buyers',
    detail: 'Scans supplier directories and matches customer demand.',
    bottomPadPct: 3.91,
    faceCenterX: 50.0,
    faceCenterY: 48.0,
    mouthStyle: 'smile',
    seatClass: 'echo',
    breatheDelaySec: 0.4,
    blinkDelaySec: 3.6,
    hoverTiltDeg: -2.5,
  },
  {
    id: 'moss',
    name: 'Moss',
    bodySrc: '/body3.webp',
    role: 'Supplier & order liaison',
    detail: 'Stays on the thread with both sides until replies come in.',
    bottomPadPct: 7.81,
    faceCenterX: 50.0,
    faceCenterY: 49.5,
    mouthStyle: 'smile',
    seatClass: 'moss',
    breatheDelaySec: 1.5,
    blinkDelaySec: 4.2,
    hoverTiltDeg: 2,
  },
  {
    id: 'tally',
    name: 'Tally',
    bodySrc: '/body5.webp',
    role: 'Checks the maths',
    detail: 'Verifies unit rates, totals, GST lines, and final comparison.',
    bottomPadPct: 7.81,
    faceCenterX: 50.0,
    faceCenterY: 46.5,
    mouthStyle: 'smile',
    seatClass: 'tally',
    breatheDelaySec: 0.9,
    blinkDelaySec: 3.0,
    hoverTiltDeg: -2,
  },
];
