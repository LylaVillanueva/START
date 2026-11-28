import type { Sprite } from "../pixel";
import { compose, startySprite, type StartyPose } from "./art";

/**
 * Pocket Life: small pixel scenes that sit ABOVE screen titles (never behind text).
 * Each scene uses a metaphor tied to a real feature; none adds a game mechanic.
 *
 *   plan     pathway to a flag   — daily progress toward a milestone
 *   money    treasure chest      — what you keep and spend
 *   ideas    garden of sprouts   — ideas growing
 *   ask      signpost and stars  — asking for directions
 *   you      cottage             — your personal space
 *   goals    map flags           — destinations
 *   trophies summit flag         — lifetime progression
 */
export type PocketScene = "plan" | "money" | "ideas" | "ask" | "you" | "goals" | "trophies";

const SCENE_W = 96;
const SCENE_H = 30;
const GROUND = 23;

const TREE: Sprite = ["..hhh..", ".hhGhh.", "hhhhhGh", "hGhhhhh", "hhhhGhh", ".hhhhh.", "...B...", "...B...", "...B...", "..BBB.."];
const BUSH: Sprite = [".hhh.", "hhGhh", "hhhhh"];
const CLOUD: Sprite = ["..uuu....", ".uuuuuuu.", "uuuuuuuuu"];
const FLOWER: Sprite = [".s.", "sys", ".G."];
const SPROUT: Sprite = ["G.G", ".G.", ".G."];
const STAR: Sprite = [".y.", "yyy", ".y."];
const TWINKLE: Sprite = ["y"];
const FLAG: Sprite = ["osss.", "ossss", "oss..", "o....", "o....", "o....", "o....", "o...."];
const CHEST: Sprite = [".ooooooo.", "obbbbbbbo", "ooooyoooo", "obbbybbbo", "oBBBBBBBo", "ooooooooo"];
const COTTAGE: Sprite = [
  ".....KKKK.....",
  "...KKKKKKKK...",
  ".KKKKKKKKKKKK.",
  "KKKKKKKKKKKKKK",
  "oHHHHHHHHHHHHo",
  "oHllHHHHHHllHo",
  "oHllHHHHHHllHo",
  "oHHHHHBBHHHHHo",
  "oHHHHHBBHHHHHo",
  "oHHHHHByHHHHHo",
  "oooooooooooooo",
];
const SIGNPOST: Sprite = ["BBBBBBB", "BnnnnnB", "BBBBBBB", "...B...", "...B...", "...B...", "...B...", "..BBB.."];

function fill(width: number, rows: number, key: string): Sprite {
  return Array.from({ length: rows }, () => key.repeat(width));
}

/** A far hill as a soft ellipse of `j`. */
function hill(width: number, height: number): Sprite {
  return Array.from({ length: height }, (_, y) => {
    const t = 1 - (height - y) / height;
    const half = Math.round((width / 2) * Math.sqrt(Math.max(0, t * (2 - t))));
    const pad = Math.floor(width / 2) - half;
    return ".".repeat(Math.max(0, pad)) + "j".repeat(Math.max(0, width - pad * 2)) + ".".repeat(Math.max(0, pad));
  });
}

/** A continuous dirt path from `fromX` to `toX` across the grass, with soft edges. */
function path(fromX: number, toX: number): { sprite: Sprite; x: number; y: number }[] {
  const width = toX - fromX;
  return [
    { sprite: ["D" + "d".repeat(width - 2) + "D"], x: fromX, y: GROUND + 3 },
    { sprite: ["d".repeat(width)], x: fromX - 1, y: GROUND + 4 },
  ];
}

function ground(): { sprite: Sprite; x: number; y: number }[] {
  return [
    { sprite: fill(SCENE_W, 1, "h"), x: 0, y: GROUND },
    { sprite: fill(SCENE_W, SCENE_H - GROUND - 1, "G"), x: 0, y: GROUND + 1 },
  ];
}

/** Where Starty's 24×24 sprite stands in the scene grid (left end of the path). */
export const STARTY_AT = { x: 4, y: GROUND + 5 - 24, size: 24 } as const;

const SCENE_POSE: Record<PocketScene, StartyPose> = {
  plan: "organizing",
  money: "wallet",
  ideas: "writing",
  ask: "thinking",
  you: "explorer",
  goals: "map",
  trophies: "celebrating",
};

function sceneLayers(scene: PocketScene) {
  const sky = [
    { sprite: CLOUD, x: 34, y: 2 },
    { sprite: CLOUD, x: 70, y: 5 },
    { sprite: TWINKLE, x: 56, y: 3 },
  ];
  const base = [{ sprite: hill(40, 9), x: 50, y: GROUND - 8 }, ...ground()];
  switch (scene) {
    case "plan":
      return [...sky, ...base, { sprite: TREE, x: 30, y: GROUND - 9 }, ...path(26, 90), { sprite: FLAG, x: 86, y: GROUND - 7 }, { sprite: FLOWER, x: 44, y: GROUND - 2 }, { sprite: FLOWER, x: 62, y: GROUND - 2 }, { sprite: BUSH, x: 74, y: GROUND - 2 }];
    case "money":
      return [...sky, ...base, { sprite: TREE, x: 40, y: GROUND - 9 }, ...path(26, 76), { sprite: CHEST, x: 78, y: GROUND - 4 }, { sprite: STAR, x: 81, y: GROUND - 9 }, { sprite: FLOWER, x: 56, y: GROUND - 2 }];
    case "ideas":
      return [...sky, ...base, { sprite: TREE, x: 82, y: GROUND - 9 }, ...[30, 38, 46, 54, 62, 70].map((x, i) => ({ sprite: i % 2 ? FLOWER : SPROUT, x, y: GROUND - 2 })), { sprite: TWINKLE, x: 40, y: 8 }, { sprite: STAR, x: 66, y: 9 }];
    case "ask":
      return [...sky, ...base, { sprite: SIGNPOST, x: 34, y: GROUND - 7 }, ...path(26, 90), { sprite: STAR, x: 52, y: 9 }, { sprite: STAR, x: 80, y: 12 }, { sprite: BUSH, x: 66, y: GROUND - 2 }];
    case "you":
      return [...sky, ...base, { sprite: TREE, x: 30, y: GROUND - 9 }, ...path(26, 72), { sprite: COTTAGE, x: 72, y: GROUND - 10 }, { sprite: FLOWER, x: 50, y: GROUND - 2 }, { sprite: FLAG, x: 90, y: GROUND - 7 }];
    case "goals":
      return [...sky, ...base, ...path(26, 90), { sprite: FLAG, x: 46, y: GROUND - 6 }, { sprite: FLAG, x: 66, y: GROUND - 7 }, { sprite: CHEST, x: 82, y: GROUND - 4 }, { sprite: STAR, x: 85, y: GROUND - 9 }];
    case "trophies":
      return [...sky, { sprite: hill(52, 14), x: 40, y: GROUND - 13 }, ...ground(), { sprite: FLAG, x: 64, y: GROUND - 20 }, { sprite: STAR, x: 52, y: 5 }, { sprite: STAR, x: 80, y: 7 }, ...path(26, 60)];
  }
}

const cache = new Map<string, Sprite>();

/** The scene without Starty, so Starty can be drawn (and animated) as a separate layer on top. */
export function sceneBackdrop(scene: PocketScene): Sprite {
  const key = `${scene}:backdrop`;
  const hit = cache.get(key);
  if (hit) return hit;
  const sprite = compose(SCENE_W, SCENE_H, sceneLayers(scene));
  cache.set(key, sprite);
  return sprite;
}

/** The scene with Starty standing on the left of the path. */
export function sceneSprite(scene: PocketScene, pose: StartyPose = SCENE_POSE[scene]): Sprite {
  const key = `${scene}:${pose}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const sprite = compose(SCENE_W, SCENE_H, [...sceneLayers(scene), { sprite: startySprite(pose), x: STARTY_AT.x, y: STARTY_AT.y }]);
  cache.set(key, sprite);
  return sprite;
}

export const SCENE_SIZE = { width: SCENE_W, height: SCENE_H, groundRow: GROUND } as const;
export { SCENE_POSE };
