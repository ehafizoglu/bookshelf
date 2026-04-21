import { StyleSheet, Text, View } from "react-native";
import { palette } from "../theme/palette";

type Props = {
  title: string;
  author: string;
  accent?: string;
};

export function BookSpine({ title, author, accent = palette.accent }: Props) {
  return (
    <View style={[styles.spine, { backgroundColor: accent }]}>
      <Text numberOfLines={3} style={styles.title}>
        {title}
      </Text>
      <Text numberOfLines={2} style={styles.author}>
        {author}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  spine: {
    width: 44,
    minHeight: 132,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }
  },
  title: {
    color: "white",
    fontWeight: "800",
    fontSize: 11
  },
  author: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 10
  }
});
