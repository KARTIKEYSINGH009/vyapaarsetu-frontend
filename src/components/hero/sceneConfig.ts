export interface AgentLayerConfig {
  id: 'echo' | 'pico' | 'kito' | 'moss' | 'aster' | 'tally';
  name: string;
  src: string;
  role: string;
  detail: string;
  /** Position center (% of diorama stage) */
  cx: number;
  cy: number;
  widthPct: number;
  zIndex: number;
  /** Subtle parallax multiplier (negative = recedes behind table) */
  parallaxDepth: number;
  /** Calibrated glossy SVG button-eye overlay inside 512x512 body */
  faceCenterX: number;
  faceCenterY: number;
  mouthStyle: 'smile' | 'open';
  hoverTiltDeg: number;
  breatheDelaySec: number;
  blinkDelaySec: number;
}

export interface PropLayerConfig {
  id: string;
  src: string;
  label: string;
  cx: number;
  cy: number;
  widthPct: number;
  rotateDeg: number;
  zIndex: number;
  parallaxDepth: number;
}

export const TABLE_LAYER = {
  src: '/assets/table-empty.webp',
  cx: 54.0,
  cy: 65.5,
  widthPct: 82.0,
  zIndex: 4,
  parallaxDepth: 0.25,
} as const;

export const AGENT_LAYERS: AgentLayerConfig[] = [
  {
    id: 'kito',
    name: 'Kito',
    src: '/body2.webp',
    role: 'Your personal lead',
    detail: 'Coordinates the team and brings back one clear yes.',
    cx: 37,
    cy: 27,
    widthPct: 24,
    zIndex: 2,
    parallaxDepth: -0.6,
    faceCenterX: 46.5,
    faceCenterY: 53.5,
    mouthStyle: 'open',
    hoverTiltDeg: -3,
    breatheDelaySec: 0.0,
    blinkDelaySec: 2.3,
  },
  {
    id: 'pico',
    name: 'Pico',
    src: '/body1.webp',
    role: 'Drafts & follows up',
    detail: 'Reaches out to suppliers and follows up with customers.',
    cx: 58,
    cy: 27.5,
    widthPct: 23,
    zIndex: 2,
    parallaxDepth: -0.65,
    faceCenterX: 50.0,
    faceCenterY: 41.0,
    mouthStyle: 'smile',
    hoverTiltDeg: 2.5,
    breatheDelaySec: 0.7,
    blinkDelaySec: 4.9,
  },
  {
    id: 'aster',
    name: 'Aster',
    src: '/body4.webp',
    role: 'Checks terms & risks',
    detail: 'Flags hidden fees, missing tax lines, and delivery mismatches.',
    cx: 79,
    cy: 29,
    widthPct: 23.5,
    zIndex: 2,
    parallaxDepth: -0.55,
    faceCenterX: 50.0,
    faceCenterY: 40.5,
    mouthStyle: 'smile',
    hoverTiltDeg: 3,
    breatheDelaySec: 1.2,
    blinkDelaySec: 6.1,
  },
  {
    id: 'echo',
    name: 'Echo',
    src: '/body0.webp',
    role: 'Finds suppliers & buyers',
    detail: 'Finds customers and suppliers and matches demand with supply.',
    cx: 17,
    cy: 40,
    widthPct: 24.5,
    zIndex: 3,
    parallaxDepth: -0.35,
    faceCenterX: 50.0,
    faceCenterY: 48.0,
    mouthStyle: 'smile',
    hoverTiltDeg: -2.5,
    breatheDelaySec: 0.4,
    blinkDelaySec: 3.6,
  },
  {
    id: 'moss',
    name: 'Moss',
    src: '/body3.webp',
    role: 'Connects both sides',
    detail: 'Connects supply and demand and keeps both sides updated.',
    cx: 13.5,
    cy: 71,
    widthPct: 24.5,
    zIndex: 12,
    parallaxDepth: 0.8,
    faceCenterX: 50.0,
    faceCenterY: 49.5,
    mouthStyle: 'smile',
    hoverTiltDeg: 2,
    breatheDelaySec: 1.5,
    blinkDelaySec: 4.2,
  },
  {
    id: 'tally',
    name: 'Tally',
    src: '/body5.webp',
    role: 'Checks the maths',
    detail: 'Verifies unit rates, totals, GST, and offer comparisons.',
    cx: 90,
    cy: 67,
    widthPct: 23.5,
    zIndex: 12,
    parallaxDepth: 0.85,
    faceCenterX: 50.0,
    faceCenterY: 46.5,
    mouthStyle: 'smile',
    hoverTiltDeg: -2,
    breatheDelaySec: 0.9,
    blinkDelaySec: 3.0,
  },
];

export const PROP_LAYERS: PropLayerConfig[] = [
  { id: 'mug',        src: '/assets/prop-mug.webp',        label: 'Coffee mug',           cx: 31, cy: 45, widthPct: 7,  rotateDeg: 0,   zIndex: 5,  parallaxDepth: 0.35 },
  { id: 'calculator', src: '/assets/prop-calculator.webp', label: 'Desk calculator',      cx: 43, cy: 47, widthPct: 11.5, rotateDeg: 2,   zIndex: 6,  parallaxDepth: 0.4  },
  { id: 'notebook',   src: '/assets/prop-notebook.webp',   label: 'Ruled notebook',       cx: 61, cy: 47, widthPct: 24, rotateDeg: -2,  zIndex: 6,  parallaxDepth: 0.4  },
  { id: 'envelopes',  src: '/assets/prop-envelopes.webp',  label: 'Twine-tied envelopes', cx: 80, cy: 45.5, widthPct: 15, rotateDeg: 5,   zIndex: 6,  parallaxDepth: 0.42 },
  { id: 'papers',     src: '/assets/prop-papers.webp',     label: 'Loose quote sheets',   cx: 73, cy: 52, widthPct: 13, rotateDeg: 8,   zIndex: 7,  parallaxDepth: 0.48 },
  { id: 'directory',  src: '/assets/prop-directory.webp',  label: 'Business directory',   cx: 35, cy: 58, widthPct: 28, rotateDeg: -8,  zIndex: 8,  parallaxDepth: 0.56 },
  { id: 'magnifier',  src: '/assets/prop-magnifier.webp',  label: 'Magnifying glass',     cx: 24.5, cy: 55, widthPct: 9.5,  rotateDeg: 22,  zIndex: 9,  parallaxDepth: 0.62 },
  { id: 'clipboard',  src: '/assets/prop-clipboard.webp',  label: 'Approved checklist',   cx: 68, cy: 60, widthPct: 25, rotateDeg: 6,   zIndex: 9,  parallaxDepth: 0.62 },
  { id: 'stamp',      src: '/assets/prop-stamp.webp',      label: 'Rubber stamp & ink',   cx: 82, cy: 58, widthPct: 12.5, rotateDeg: -3,  zIndex: 10, parallaxDepth: 0.68 },
];
