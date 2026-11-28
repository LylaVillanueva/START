import { View } from "react-native";
import { PixelSprite, type Sprite } from "./pixel";
import { colors } from "../theme";

/**
 * Each rank has its own sprite and palette so the collection reads as a set of
 * distinct objects, not one trophy icon recoloured. Unknown ranks fall back to the star.
 */
export const TROPHY_SPRITES: Record<string, { sprite: Sprite; palette: Record<string, string>; tint: string }> = {
  beginner: {
    tint: "#E3F0E0",
    palette: { a: "#5FA46A", b: "#3D7A4A", c: "#E08E6B", d: "#B8684A" },
    sprite: [
      "............",
      "..aa....aa..",
      ".aaaa..aaaa.",
      ".aaaab.aaaa.",
      "..aaabbaaa..",
      ".....bb.....",
      ".....bb.....",
      "...cccccc...",
      "..cccccccc..",
      "..cdcccccc..",
      "...cccccc...",
      "............",
    ],
  },
  starter: {
    tint: "#FBE4E5",
    palette: { a: "#EC6B86", b: "#C73E62", w: "#FFFFFF" },
    sprite: [
      ".....aa.....",
      ".....aa.....",
      "....abba....",
      "....abba....",
      "..aaabbaaa..",
      "aaabbwwbbaaa",
      "aaabbwwbbaaa",
      "..aaabbaaa..",
      "....abba....",
      "....abba....",
      ".....aa.....",
      ".....aa.....",
    ],
  },
  builder: {
    tint: "#FBEBD3",
    palette: { a: "#E3A23B", b: "#B67818", w: "#FFF3D6" },
    sprite: [
      "............",
      "....aaaa....",
      "....awba....",
      "....aaaa....",
      "..aaaaaaaa..",
      "..awbaawba..",
      "..aaaaaaaa..",
      "aaaaaaaaaaaa",
      "awbaawbaawba",
      "aaaaaaaaaaaa",
      "bbbbbbbbbbbb",
      "............",
    ],
  },
  achiever: {
    tint: "#EFE4F7",
    palette: { a: "#E3A23B", b: "#8F62B8", c: "#B67818", w: "#FFF3D6" },
    sprite: [
      "..bb....bb..",
      "...bb..bb...",
      "....bbbb....",
      ".....bb.....",
      "....aaaa....",
      "..aaaaaaaa..",
      "..aacwwcaa..",
      ".aaacwwcaaa.",
      ".aaaaccaaaa.",
      "..aaaaaaaa..",
      "...aaaaaa...",
      "............",
    ],
  },
  "momentum-maker": {
    tint: "#E0EEF3",
    palette: { a: "#4E9BB5", b: "#9FD0DE", w: "#FFFFFF" },
    sprite: [
      "........aaa.",
      ".......aaaaa",
      "......aawwaa",
      ".....aaawwaa",
      "....b.aaaaa.",
      "...bb..aaa..",
      "..bb.b......",
      ".bb.b.......",
      "bb.b........",
      "b.b.........",
      "............",
      "............",
    ],
  },
  unstoppable: {
    tint: "#FBE4E5",
    palette: { a: "#E3A23B", b: "#B67818", r: "#C73E62", w: "#FFFFFF" },
    sprite: [
      "............",
      ".a....a...a.",
      ".aa..aaa.aa.",
      ".aaa.aaaaaa.",
      ".aaaaaaaaaa.",
      ".aarwaarwaa.",
      ".aarraarraa.",
      ".aaaaaaaaaa.",
      ".bbbbbbbbbb.",
      "............",
      "............",
      "............",
    ],
  },
};

const fallback = TROPHY_SPRITES.starter;

export function TrophyArt({ id, size = 64, locked = false }: { id: string; size?: number; locked?: boolean }) {
  const art = TROPHY_SPRITES[id] ?? fallback;
  const palette = locked ? Object.fromEntries(Object.keys(art.palette).map((key) => [key, colors.lineStrong])) : art.palette;
  return (
    <View style={{ width: size * 1.5, height: size * 1.5, alignItems: "center", justifyContent: "center", backgroundColor: locked ? colors.blushSoft : art.tint, borderRadius: 8 }} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <PixelSprite sprite={art.sprite} size={size} palette={palette} />
    </View>
  );
}
