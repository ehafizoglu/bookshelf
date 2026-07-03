import { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { palette } from "../theme/palette";

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

export function ScreenShell({ title, subtitle, children }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingBottom: 120 + insets.bottom }]}
      scrollIndicatorInsets={{ bottom: 120 + insets.bottom }}
    >
      <LinearGradient
        colors={["#EEF3FF", "#DDE7FF", "#F5F8FF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </LinearGradient>
      <View style={styles.children}>{children}</View>
      {/* Spacer to guarantee interactive controls are above floating tab bar */}
      <View style={{ height: 160 + insets.bottom }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.canvas
  },
  content: {
    paddingBottom: 32
  },
  hero: {
    paddingHorizontal: 20,
    paddingTop: 72,
    paddingBottom: 30,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
    shadowColor: "#0A1F44",
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 }
  },
  title: {
    fontSize: 34,
    fontWeight: "800",
    color: palette.ink
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: palette.muted,
    maxWidth: 330
  },
  children: {
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 14
  }
});
