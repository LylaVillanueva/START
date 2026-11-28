import type { Sprite } from "../pixel";

/**
 * Starty — START's companion: a small cat-inspired explorer with goggles, a scarf, a backpack
 * and a star emblem. See docs/CHARACTER_GUIDELINES.md.
 *
 * Every pose is built from the SAME 24×24 base plus small layers (face, arms, prop), so all
 * expressions are the same character at the same pixel density. Nothing is drawn per pose
 * from scratch. Palette keys are shared with the Pocket Life scenes (see `PIXEL_PALETTE`).
 */

/** One palette for the character and the world. Decorative only — never used for text. */
export const PIXEL_PALETTE: Record<string, string> = {
  o: "#4A1426", // outline (ink)
  e: "#4A1426", // eyes
  m: "#4A1426", // mouth
  f: "#FFF4EA", // fur
  p: "#F6C5CA", // ears, cheeks
  w: "#FFFFFF", // eye highlight
  g: "#7A4A35", // goggle frame / strap
  l: "#BFE6EA", // goggle lens
  s: "#EC6B86", // scarf, flags, petals
  S: "#C73E62", // scarf shade
  b: "#C98A5E", // backpack, chest
  B: "#8E5A3C", // backpack shade, wood
  y: "#F2B33D", // star emblem, stars, gold
  r: "#C73E62", // wallet
  R: "#8A1838", // wallet shade
  n: "#FFF8F3", // paper
  k: "#E7BDBE", // ruled lines
  c: "#B8325A", // notebook cover
  v: "#2F6B50", // tick
  q: "#F3E2B8", // map parchment
  x: "#C73E62", // map mark
  z: "#B8325A", // sleep "z"
  // world
  h: "#A8D08D", // light grass / leaves
  G: "#6FA35F", // dark grass / leaves
  j: "#D5E8BE", // far hill
  d: "#EED6B8", // path
  D: "#D8AF86", // path edge
  u: "#FFF8F3", // cloud
  H: "#FFF1E0", // cottage wall
  K: "#E07A93", // cottage roof
};

const W = 24;
const H = 24;

/** The shared body: ears, head with goggles on the forehead, scarf, star emblem, backpack, feet. Face area left as fur. */
const BASE: Sprite = [
  "........................",
  ".....oo..........oo.....",
  "....ofpo........opfo....",
  "....offpo......opffo....",
  "....offfoooooooofffo....",
  "...offggggffffggggffo...",
  "...ogggllggggggllgggo...",
  "...offggggffffggggffo...",
  "...offffffffffffffffo...",
  "...offffffffffffffffo...",
  "...ofppffffffffffppfo...",
  "...offffffffffffffffo...",
  "....offffffffffffffo....",
  ".....osssssssssssso.....",
  ".....oSSSSSSSSSSSSo.....",
  "...obbosSffyyffBfobbo...",
  "...obbosSfyyyyfBfobbo...",
  "...obbofBffyyffBfobbo...",
  "...obbofBffffffBfobbo...",
  "...oBBoffffffffffoBBo...",
  "....oooffffffffffooo....",
  "......offfoooofffo......",
  "......oooo....oooo......",
  "........................",
];

type Layer = { sprite: Sprite; x: number; y: number };

/** Paints layers onto a transparent canvas; "." in a layer leaves what's underneath. */
export function compose(width: number, height: number, layers: Layer[]): Sprite {
  const canvas = Array.from({ length: height }, () => Array.from({ length: width }, () => "."));
  for (const { sprite, x, y } of layers) {
    sprite.forEach((row, dy) => {
      [...row].forEach((key, dx) => {
        const cx = x + dx;
        const cy = y + dy;
        if (key !== "." && cx >= 0 && cy >= 0 && cx < width && cy < height) canvas[cy][cx] = key;
      });
    });
  }
  return canvas.map((row) => row.join(""));
}

const mirrorX = (sprite: Sprite): Sprite => sprite.map((row) => [...row].reverse().join(""));

// ── Faces: 10×5, placed at (7, 8). Eyes over columns 8–9 and 14–15, mouth at 11–12. ──
const FACES = {
  open: [".we....we.", ".ee....ee.", "..........", "....mm....", ".........."],
  smile: [".we....we.", ".ee....ee.", "..........", "...m..m...", "....mm...."],
  happy: [".e......e.", "e.e....e.e", "..........", "...m..m...", "....mm...."],
  cheer: [".e......e.", "e.e....e.e", "..........", "...mmmm...", "....pp...."],
  thinking: [".fe....fe.", ".ff....ff.", "..........", "......m...", ".........."],
  resting: ["..........", ".ee....ee.", "..........", "....mm....", ".........."],
  soft: ["..........", ".ee....ee.", "..........", "...m..m...", "....mm...."],
  focused: [".ee....ee.", ".ew....ew.", "..........", "....mm....", ".........."],
} satisfies Record<string, Sprite>;

/** Explorer: goggles pulled down over the eyes; the forehead strap is cleared. */
const GOGGLES_DOWN: Sprite = [".gllggggllg.", ".gllg..gllg."];
const CLEAR_FOREHEAD: Sprite = ["offffffffffffffffo", "offffffffffffffffo", "offffffffffffffffo"];

// ── Arms ──
const PAWS_DOWN: Sprite = ["of..........fo", "of..........fo", ".o..........o."]; // at (5, 16)
const WAVE_RIGHT: Sprite = [
  "..oo.",
  ".offo",
  ".offo",
  ".ofo.",
  "ofo..",
  "ofo..",
  "fo...",
]; // at (19, 9): paw raised beside the head
const WAVE_LEFT = mirrorX(WAVE_RIGHT); // at (0, 9)
const PAW_DOWN_LEFT: Sprite = ["of", "of", ".o"]; // at (5, 16)

// ── Props held in front of the chest ──
const PROPS = {
  wallet: ["oooooooo", "orrrrryo", "orrrrryo", "oRRRRRRo", "oooooooo"], // at (8, 16)
  book: ["oooooooooo", "onnnoonnno", "onkkoonkko", "onnnoonnno", "oooooooooo"], // at (7, 16)
  notebook: ["oooooo", "occcco", "ocnnco", "occcco", "oooooo"], // at (8, 16)
  pencil: ["..p", "..y", ".y.", ".y.", "o.."], // at (14, 13)
  clipboard: ["...gg...", "oooooooo", "onvkkkno", "onnnnnno", "onvkkkno", "oooooooo"], // at (8, 15)
  map: ["oooooooooo", "oqqkqqqqqo", "oqqqkkqxqo", "oqqqqqkqqo", "oooooooooo"], // at (7, 16)
} satisfies Record<string, Sprite>;

const SPARKLES: Sprite = [
  "..y..................y..",
  ".yyy................yyy.",
  "..y..................y..",
];
const SLEEP_Z: Sprite = ["zzz", ".z.", "zzz"]; // at (20, 0)
const THOUGHT: Sprite = ["..c", "...", ".c.", "...", "c.."]; // at (20, 0)
const STAR_SPARK: Sprite = [".y.", "yyy", ".y."]; // at (21, 5)

export const STARTY_POSES = [
  "neutral", "welcome", "waving", "happy", "celebrating", "thinking", "reading", "writing",
  "organizing", "wallet", "map", "resting", "reassuring", "explorer",
] as const;
export type StartyPose = (typeof STARTY_POSES)[number];

/** What each pose is for — shown in docs and used to pick poses consistently. */
export const POSE_USE: Record<StartyPose, string> = {
  neutral: "General presence",
  welcome: "Onboarding and daily greeting",
  waving: "Welcome back, finished onboarding",
  happy: "A successful action",
  celebrating: "A new trophy (meaningful milestones only)",
  thinking: "Ask START and recommendations",
  reading: "Reviewing saved ideas, searching",
  writing: "Capturing a new idea",
  organizing: "Planning the day",
  wallet: "Money and spending",
  map: "Savings goals",
  resting: "Quiet or empty days",
  reassuring: "Errors and difficult moments",
  explorer: "Trophies and personal progress",
};

const face = (name: keyof typeof FACES): Layer => ({ sprite: FACES[name], x: 7, y: 8 });
const paws: Layer = { sprite: PAWS_DOWN, x: 5, y: 16 };

function layersFor(pose: StartyPose): Layer[] {
  switch (pose) {
    case "neutral": return [face("open"), paws];
    case "welcome": return [face("smile"), { sprite: PAW_DOWN_LEFT, x: 5, y: 16 }, { sprite: WAVE_RIGHT, x: 19, y: 9 }];
    case "waving": return [face("happy"), { sprite: PAW_DOWN_LEFT, x: 5, y: 16 }, { sprite: WAVE_RIGHT, x: 19, y: 9 }];
    case "happy": return [face("happy"), paws];
    case "celebrating": return [face("cheer"), { sprite: WAVE_LEFT, x: 0, y: 9 }, { sprite: WAVE_RIGHT, x: 19, y: 9 }, { sprite: SPARKLES, x: 0, y: 0 }];
    case "thinking": return [face("thinking"), paws, { sprite: THOUGHT, x: 20, y: 0 }];
    case "reading": return [face("focused"), paws, { sprite: PROPS.book, x: 7, y: 16 }];
    case "writing": return [face("focused"), paws, { sprite: PROPS.notebook, x: 8, y: 16 }, { sprite: PROPS.pencil, x: 14, y: 13 }];
    case "organizing": return [face("smile"), paws, { sprite: PROPS.clipboard, x: 8, y: 15 }];
    case "wallet": return [face("smile"), paws, { sprite: PROPS.wallet, x: 8, y: 16 }];
    case "map": return [face("open"), paws, { sprite: PROPS.map, x: 7, y: 16 }];
    case "resting": return [face("resting"), paws, { sprite: SLEEP_Z, x: 20, y: 0 }];
    case "reassuring": return [face("soft"), paws];
    case "explorer": return [{ sprite: CLEAR_FOREHEAD, x: 3, y: 5 }, face("smile"), { sprite: GOGGLES_DOWN, x: 6, y: 8 }, { sprite: PAW_DOWN_LEFT, x: 5, y: 16 }, { sprite: WAVE_RIGHT, x: 19, y: 9 }, { sprite: STAR_SPARK, x: 21, y: 5 }];
  }
}

const cache = new Map<StartyPose, Sprite>();

/** The full 24×24 sprite for a pose. */
export function startySprite(pose: StartyPose): Sprite {
  const hit = cache.get(pose);
  if (hit) return hit;
  const sprite = compose(W, H, [{ sprite: BASE, x: 0, y: 0 }, ...layersFor(pose)]);
  cache.set(pose, sprite);
  return sprite;
}

/** Head and scarf only (20×15), for avatars next to text. */
export function startyHead(pose: StartyPose = "neutral"): Sprite {
  return startySprite(pose).slice(0, 15).map((row) => row.slice(2, 22));
}

export const STARTY_SIZE = { width: W, height: H } as const;
