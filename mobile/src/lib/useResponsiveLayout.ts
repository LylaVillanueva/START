import { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import { layoutFor, type ResponsiveLayout } from "../theme/breakpoints";

/**
 * The current layout category and the decisions that follow from it.
 * Re-renders when the window changes (rotation, split view, resizing on web)
 * or when the person changes their text size — never a one-time measurement.
 */
export function useResponsiveLayout(): ResponsiveLayout {
  const { width, fontScale } = useWindowDimensions();
  return useMemo(() => layoutFor(width, fontScale), [width, fontScale]);
}
