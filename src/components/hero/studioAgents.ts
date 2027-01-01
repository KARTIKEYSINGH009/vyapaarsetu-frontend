export interface StudioAgent {
  id: 'echo' | 'pico' | 'kito' | 'moss' | 'aster' | 'tally';
  name: string;
  bodySrc: string;
  role: string;
  shortAction: string;
  isLead?: boolean;
  eyeCenterY: number; // % from top calibrated from 512x512 body0-body5.webp & styles.css
  mouthStyle: 'smile' | 'open' | 'calm';
  breatheDelaySec: number;
  blinkDelaySec: number;
}

/** Exact lineup order left-to-right matching the Studio Ledge Hero and reference crew image. */
export const STUDIO_AGENTS: StudioAgent[] = [
  {
    id: 'echo',
    name: 'Echo',
    bodySrc: '/body0.webp',
    role: 'Listens & scouts',
    shortAction: 'Listens to what you need and finds suppliers and buyers on both sides.',
    eyeCenterY: 47,
    mouthStyle: 'smile',
    breatheDelaySec: 0.2,
    blinkDelaySec: 3.6,
  },
  {
    id: 'pico',
    name: 'Pico',
    bodySrc: '/body1.webp',
    role: 'Drafts & follows up',
    shortAction: 'Writes the outreach note and keeps polite follow-ups moving.',
    eyeCenterY: 39,
    mouthStyle: 'smile',
    breatheDelaySec: 0.8,
    blinkDelaySec: 5.2,
  },
  {
    id: 'kito',
    name: 'Kito',
    bodySrc: '/body2.webp',
    role: 'Your personal lead',
    shortAction: 'Brings back one clear recommendation ready for your yes.',
    isLead: true,
    eyeCenterY: 52,
    mouthStyle: 'open',
    breatheDelaySec: 0,
    blinkDelaySec: 2.3,
  },
  {
    id: 'moss',
    name: 'Moss',
    bodySrc: '/body3.webp',
    role: 'Connects both sides',
    shortAction: 'Connects supply with demand and collects comparable replies from both sides.',
    eyeCenterY: 48,
    mouthStyle: 'calm',
    breatheDelaySec: 1.3,
    blinkDelaySec: 4.5,
  },
  {
    id: 'aster',
    name: 'Aster',
    bodySrc: '/body4.webp',
    role: 'Catches risks',
    shortAction: 'Spots hidden fees, missing terms, and delivery mismatches.',
    eyeCenterY: 39,
    mouthStyle: 'calm',
    breatheDelaySec: 0.5,
    blinkDelaySec: 6.1,
  },
  {
    id: 'tally',
    name: 'Tally',
    bodySrc: '/body5.webp',
    role: 'Checks the math',
    shortAction: 'Lines up unit rates, totals, and timelines before you approve.',
    eyeCenterY: 45,
    mouthStyle: 'smile',
    breatheDelaySec: 1.0,
    blinkDelaySec: 3.1,
  },
];
