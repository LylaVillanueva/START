import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Icon } from "../../components/pixel";
import { colors, radii, spacing, type as t } from "../../theme";
import { releasePhotoUri, resolvePhotoUri } from "./photo-storage";

/**
 * An idea's photo at a fixed 4:3 frame: it fills the width available, never stretches
 * (cropped with "cover"), and reserves its space before loading so the list doesn't jump.
 * If the file is gone (for example after restoring a backup made without photos), the frame
 * says so instead of showing an empty box. The idea itself is untouched.
 */
export function IdeaPhoto({ uri, label, style }: { uri: string; label: string; style?: StyleProp<ViewStyle> }) {
  const [missing, setMissing] = useState(false);
  const [displayUri, setDisplayUri] = useState(uri);
  useEffect(() => {
    let active = true;
    let resolvedUri = "";
    setMissing(false);
    void resolvePhotoUri(uri).then((resolved) => { resolvedUri = resolved; if (active) setDisplayUri(resolved || uri); else releasePhotoUri(resolved); });
    return () => { active = false; releasePhotoUri(resolvedUri); };
  }, [uri]);
  if (missing) {
    return (
      <View style={[styles.frame, styles.missing, style]} accessible accessibilityLabel={`${label}. The photo file couldn't be found on this phone.`}>
        <Icon name="image" size={20} color={colors.muted} />
        <Text style={[t.caption, { textAlign: "center" }]}>Photo not found on this phone</Text>
      </View>
    );
  }
  return <Image source={{ uri: displayUri }} onError={() => setMissing(true)} style={[styles.frame, style as never]} resizeMode="cover" accessibilityLabel={label} accessibilityIgnoresInvertColors />;
}

const styles = StyleSheet.create({
  frame: { width: "100%", aspectRatio: 4 / 3, borderRadius: radii.md, backgroundColor: colors.blushSoft },
  missing: { alignItems: "center", justifyContent: "center", gap: spacing.sm, borderWidth: 1, borderColor: colors.line, borderStyle: "dashed", padding: spacing.lg },
});
