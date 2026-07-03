import { ImageBackground, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { palette } from "../theme/palette";

type Props = {
  title: string;
  author: string;
  pageCount?: number;
  coverImageUrl?: string;
  accent?: string;
};

function getSpineWidth(pageCount?: number) {
  if (typeof pageCount !== "number" || pageCount <= 0) {
    return 42;
  }

  const clamped = Math.max(1, Math.min(pageCount, 1200));

  if (clamped <= 40) {
    return Math.round(18 + clamped * 0.2);
  }

  if (clamped <= 120) {
    return Math.round(26 + (clamped - 40) * 0.22);
  }

  if (clamped <= 300) {
    return Math.round(44 + (clamped - 120) * 0.12);
  }

  if (clamped <= 600) {
    return Math.round(66 + (clamped - 300) * 0.07);
  }

  return Math.round(87 + (clamped - 600) * 0.03);
}

export function BookSpine({
  title,
  author,
  pageCount,
  coverImageUrl,
  accent = palette.accent
}: Props) {
  const spineWidth = Math.max(18, Math.min(106, getSpineWidth(pageCount)));

  return (
    <View style={[styles.spine, { backgroundColor: accent, width: spineWidth }]}> 
      {coverImageUrl ? (
        <ImageBackground source={{ uri: coverImageUrl }} style={styles.coverImage} imageStyle={styles.coverImageShape}>
          <View style={styles.coverOverlay}>
            <LinearGradient
              pointerEvents="none"
              colors={["rgba(255,255,255,0.28)", "rgba(255,255,255,0.06)", "rgba(255,255,255,0)"]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 0.35, y: 0.5 }}
              style={[styles.edgeGradient, styles.leftEdge]}
            />
            <LinearGradient
              pointerEvents="none"
              colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.18)", "rgba(0,0,0,0.34)"]}
              start={{ x: 0.65, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[styles.edgeGradient, styles.rightEdge]}
            />
            <LinearGradient
              pointerEvents="none"
              colors={["rgba(255,255,255,0.16)", "rgba(255,255,255,0)"]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.28 }}
              style={styles.topSheen}
            />
            <View style={styles.verticalTextWrap}>
              <Text numberOfLines={1} style={styles.title}>
                {title}
              </Text>
              <Text numberOfLines={1} style={styles.author}>
                {author}
              </Text>
            </View>
          </View>
        </ImageBackground>
      ) : (
        <View style={styles.coverOverlay}>
          <LinearGradient
            pointerEvents="none"
            colors={["rgba(255,255,255,0.2)", "rgba(255,255,255,0)"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 0.3, y: 0.5 }}
            style={[styles.edgeGradient, styles.leftEdge]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.3)"]}
            start={{ x: 0.7, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.edgeGradient, styles.rightEdge]}
          />
          <View style={styles.verticalTextWrap}>
            <Text numberOfLines={1} style={styles.title}>
              {title}
            </Text>
            <Text numberOfLines={1} style={styles.author}>
              {author}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  spine: {
    minHeight: 132,
    borderRadius: 10,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }
  },
  coverImage: {
    flex: 1
  },
  coverImageShape: {
    borderRadius: 10
  },
  coverOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 15, 20, 0.46)",
    paddingVertical: 8,
    paddingHorizontal: 4,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden"
  },
  edgeGradient: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 14
  },
  leftEdge: {
    left: 0
  },
  rightEdge: {
    right: 0
  },
  topSheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 24
  },
  verticalTextWrap: {
    width: 122,
    transform: [{ rotate: "-90deg" }],
    alignItems: "flex-start",
    gap: 3
  },
  title: {
    color: "white",
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 0.2
  },
  author: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 10,
    letterSpacing: 0.2
  }
});
